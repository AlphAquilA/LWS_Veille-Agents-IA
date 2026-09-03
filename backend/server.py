from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from contextlib import asynccontextmanager
import os
import logging
import uuid
import asyncio
from pathlib import Path
from typing import List, Dict, Any
from datetime import datetime, timezone

from models import (
    NewsItem, SearchRequest, AIAnalyzeRequest, AIGlobalSummaryRequest,
    SettingsUpdate, KeywordAdd, SavedSearchCreate,
    FavoriteCreate, FavoriteUpdate, DigestConfigUpdate, VeilleAutoConfig,
    UserCreate, UserLogin, Token,
)
from ai_service import translate_and_tag_items, analyze_article, generate_global_summary
from auth import hash_password, verify_password, create_access_token, get_current_user
from scrapers.hackernews import fetch_hackernews
from scrapers.reddit import fetch_reddit
from scrapers.arxiv import fetch_arxiv
from scrapers.github import fetch_github_trending
from scrapers.web_scraper import fetch_web_search
from scrapers.youtube import fetch_youtube
from digest_service import build_digest_html, send_digest_email

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

scheduler = AsyncIOScheduler(timezone="Europe/Paris")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    digest_config = await get_digest_config()
    reschedule_digest(digest_config.get("hour", 7), digest_config.get("minute", 0))
    veille_config = await get_veille_config()
    if veille_config.get("enabled"):
        reschedule_veille(veille_config.get("hour", 8), veille_config.get("minute", 0))
    if not scheduler.running:
        scheduler.start()
    logger.info("Scheduler started.")
    yield
    # Shutdown
    if scheduler.running:
        scheduler.shutdown(wait=False)
    client.close()


app = FastAPI(title="Veille IA Agents API", lifespan=lifespan)
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter

@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": "Trop de requêtes. Réessaie dans une minute."},
    )

auth_router = APIRouter(prefix="/api/auth", tags=["auth"])
api_router = APIRouter(prefix="/api", dependencies=[Depends(get_current_user)])

DEFAULT_KEYWORDS = [
    "agent", "agents", "agentic", "automation", "autonomous",
    "orchestration", "pipeline", "workflow", "Claude Code",
    "Cursor", "Devin", "CrewAI", "LangGraph", "AutoGen",
    "MCP", "multi-agent", "vibe coding", "coding agent",
    "AI engineer", "function calling", "computer use",
    "OpenHands", "SWE-agent", "Manus", "RAG", "LangSmith",
    "AutoGPT", "LangChain"
]


async def get_settings():
    doc = await db.settings.find_one({"_id": "user_settings"}, {"_id": 0})
    if not doc:
        return {
            "api_keys": {"perplexity": "", "youtube": "", "openai": "", "anthropic": ""},
            "default_sources": ["hackernews", "reddit", "arxiv", "github", "web"],
            "default_mode": "scraping",
            "ai_provider": "anthropic",
            "ai_model": "claude-haiku-4-5-20251001"
        }
    return doc


@auth_router.post("/register", response_model=Token)
async def register(body: UserCreate):
    existing = await db.users.find_one({"username": body.username})
    if existing:
        raise HTTPException(status_code=400, detail="Nom d'utilisateur déjà pris")
    count = await db.users.count_documents({})
    if count >= 1:
        raise HTTPException(status_code=403, detail="Inscription désactivée — un compte existe déjà")
    hashed = hash_password(body.password)
    await db.users.insert_one({"username": body.username, "password": hashed})
    token = create_access_token(body.username)
    return Token(access_token=token, username=body.username)


@auth_router.post("/login", response_model=Token)
async def login(body: UserLogin):
    user = await db.users.find_one({"username": body.username})
    if not user or not verify_password(body.password, user["password"]):
        raise HTTPException(status_code=401, detail="Identifiants incorrects")
    token = create_access_token(body.username)
    return Token(access_token=token, username=body.username)


@auth_router.get("/me")
async def me(username: str = Depends(get_current_user)):
    return {"username": username}


@api_router.get("/")
async def root():
    return {"message": "Veille IA Agents API v1.0"}


@api_router.post("/search")
@limiter.limit("5/minute")
async def search(request: Request, body: SearchRequest):
    settings = await get_settings()
    api_keys = settings.get("api_keys", {})
    ai_provider = settings.get("ai_provider", "anthropic")
    ai_model = settings.get("ai_model", "claude-haiku-4-5-20251001")

    keywords = body.keywords if body.keywords else DEFAULT_KEYWORDS
    if body.query:
        custom_kw = body.query.split()
        keywords = custom_kw + [k for k in keywords if k not in custom_kw]
    keywords_lower = [k.lower() for k in keywords[:20]]

    tasks = []
    sources = body.sources

    if body.mode in ["scraping", "both"]:
        if "hackernews" in sources:
            tasks.append(fetch_hackernews(keywords_lower))
        if "reddit" in sources:
            tasks.append(fetch_reddit(keywords_lower))
        if "arxiv" in sources:
            tasks.append(fetch_arxiv(keywords_lower))
        if "github" in sources:
            tasks.append(fetch_github_trending(keywords_lower))
        if "youtube" in sources:
            tasks.append(fetch_youtube(keywords_lower, api_keys.get("youtube", "")))

        web_sites = [s for s in sources if s in ["web", "yesweprompt", "anthropic", "openai", "huggingface", "producthunt", "twitter"]]
        if web_sites or "web" in sources:
            tasks.append(fetch_web_search(body.query, keywords_lower, web_sites or None))

    if body.mode in ["api", "both"]:
        if api_keys.get("perplexity"):
            from scrapers.perplexity import fetch_perplexity
            tasks.append(fetch_perplexity(body.query, keywords_lower, api_keys["perplexity"]))

    all_results = []
    if tasks:
        results_list = await asyncio.gather(*tasks, return_exceptions=True)
        for result in results_list:
            if isinstance(result, list):
                all_results.extend(result)
            elif isinstance(result, Exception):
                logger.warning(f"Scraper error: {result}")

    # Deduplicate
    seen_urls = set()
    unique_results = []
    for item in all_results:
        if item.url and item.url not in seen_urls:
            seen_urls.add(item.url)
            unique_results.append(item)

    # Sort by date (most recent first)
    unique_results.sort(key=lambda x: x.published_at or "", reverse=True)
    unique_results = unique_results[:body.max_results]

    # Translate and tag
    if body.translate and unique_results:
        emergent_key = os.environ.get("ANTHROPIC_API_KEY", "")
        user_key = api_keys.get(ai_provider, "")
        ai_key = user_key or emergent_key
        if ai_key:
            unique_results = await translate_and_tag_items(
                unique_results, keywords, ai_key, ai_provider, ai_model
            )

    # Save to history
    history_doc = {
        "id": str(uuid.uuid4()),
        "query": body.query,
        "keywords": keywords[:10],
        "sources": sources,
        "mode": body.mode,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "result_count": len(unique_results),
        "items": [item.model_dump() for item in unique_results]
    }
    await db.search_history.insert_one(history_doc)

    return {
        "results": [item.model_dump() for item in unique_results],
        "count": len(unique_results),
        "search_id": history_doc["id"]
    }


@api_router.post("/ai/analyze")
@limiter.limit("10/minute")
async def ai_analyze(request: Request, body: AIAnalyzeRequest):
    settings = await get_settings()
    api_keys = settings.get("api_keys", {})
    ai_provider = settings.get("ai_provider", "anthropic")
    ai_model = settings.get("ai_model", "claude-haiku-4-5-20251001")

    emergent_key = os.environ.get("ANTHROPIC_API_KEY", "")
    user_key = api_keys.get(ai_provider, "")
    ai_key = user_key or emergent_key

    if not ai_key:
        raise HTTPException(status_code=400, detail="Aucune clé IA disponible")

    analysis = await analyze_article(body.item, ai_key, ai_provider, ai_model)
    return {"analysis": analysis}


@api_router.post("/ai/summary")
@limiter.limit("5/minute")
async def ai_summary(request: Request, body: AIGlobalSummaryRequest):
    settings = await get_settings()
    api_keys = settings.get("api_keys", {})
    ai_provider = settings.get("ai_provider", "anthropic")
    ai_model = settings.get("ai_model", "claude-haiku-4-5-20251001")

    emergent_key = os.environ.get("ANTHROPIC_API_KEY", "")
    user_key = api_keys.get(ai_provider, "")
    ai_key = user_key or emergent_key

    if not ai_key:
        raise HTTPException(status_code=400, detail="Aucune clé IA disponible")

    summary = await generate_global_summary(body.items, body.query, ai_key, ai_provider, ai_model)
    return {"summary": summary}


@api_router.get("/settings")
async def get_settings_route():
    return await get_settings()


@api_router.put("/settings")
async def update_settings(settings: SettingsUpdate):
    await db.settings.replace_one(
        {"_id": "user_settings"},
        {"_id": "user_settings", **settings.model_dump()},
        upsert=True
    )
    return {"success": True}


@api_router.get("/history")
async def get_history():
    items = await db.search_history.find(
        {}, {"_id": 0, "items": 0}
    ).sort("timestamp", -1).limit(50).to_list(50)
    return items


@api_router.get("/history/{search_id}")
async def get_history_detail(search_id: str):
    item = await db.search_history.find_one({"id": search_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Non trouvé")
    return item


@api_router.delete("/history/{search_id}")
async def delete_history(search_id: str):
    await db.search_history.delete_one({"id": search_id})
    return {"success": True}


@api_router.get("/sources")
async def get_sources():
    return {
        "sources": [
            {"id": "hackernews", "name": "Hacker News", "icon": "SquareTerminal", "color": "#ff6600", "category": "tech"},
            {"id": "reddit", "name": "Reddit", "icon": "MessageSquare", "color": "#ff4500", "category": "community"},
            {"id": "arxiv", "name": "arXiv", "icon": "FileText", "color": "#b31b1b", "category": "research"},
            {"id": "github", "name": "GitHub Trending", "icon": "Github", "color": "#ffffff", "category": "code"},
            {"id": "youtube", "name": "YouTube", "icon": "Youtube", "color": "#ff0000", "category": "video"},
            {"id": "web", "name": "Web Search", "icon": "Globe", "color": "#4285f4", "category": "web"},
            {"id": "yesweprompt", "name": "Yes We Prompt", "icon": "Globe", "color": "#a855f7", "category": "web"},
            {"id": "twitter", "name": "Twitter/X", "icon": "Twitter", "color": "#1da1f2", "category": "social"},
            {"id": "anthropic", "name": "Anthropic Blog", "icon": "Brain", "color": "#d97706", "category": "web"},
            {"id": "openai", "name": "OpenAI Blog", "icon": "Sparkles", "color": "#10b981", "category": "web"},
            {"id": "huggingface", "name": "HuggingFace", "icon": "Code", "color": "#fbbf24", "category": "research"},
            {"id": "producthunt", "name": "Product Hunt", "icon": "Rocket", "color": "#da552f", "category": "products"},
        ]
    }


# ─── Keywords ────────────────────────────────────────────────────
@api_router.get("/keywords")
async def get_keywords():
    return await db.custom_keywords.find({}, {"_id": 0}).to_list(200)

@api_router.post("/keywords")
async def add_keyword(data: KeywordAdd):
    kw = {"id": str(uuid.uuid4()), "keyword": data.keyword.strip(),
          "created_at": datetime.now(timezone.utc).isoformat()}
    await db.custom_keywords.insert_one(kw)
    kw.pop("_id", None)
    return kw

@api_router.delete("/keywords/{kw_id}")
async def delete_keyword(kw_id: str):
    await db.custom_keywords.delete_one({"id": kw_id})
    return {"success": True}


# ─── Saved Searches ───────────────────────────────────────────────
@api_router.get("/saved-searches")
async def get_saved_searches():
    return await db.saved_searches.find({}, {"_id": 0}).sort("created_at", -1).to_list(50)

@api_router.post("/saved-searches")
async def save_search(data: SavedSearchCreate):
    item = {"id": str(uuid.uuid4()), **data.model_dump(),
            "created_at": datetime.now(timezone.utc).isoformat()}
    await db.saved_searches.insert_one(item)
    item.pop("_id", None)
    return item

@api_router.delete("/saved-searches/{search_id}")
async def delete_saved_search(search_id: str):
    await db.saved_searches.delete_one({"id": search_id})
    return {"success": True}


# ─── Favorites ────────────────────────────────────────────────────
@api_router.get("/favorites")
async def get_favorites():
    return await db.favorites.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)

@api_router.post("/favorites")
async def add_favorite(data: FavoriteCreate):
    item = {"id": str(uuid.uuid4()), **data.model_dump(),
            "created_at": datetime.now(timezone.utc).isoformat()}
    await db.favorites.insert_one(item)
    item.pop("_id", None)
    return item

@api_router.put("/favorites/{fav_id}")
async def update_favorite(fav_id: str, data: FavoriteUpdate):
    await db.favorites.update_one({"id": fav_id}, {"$set": {"note": data.note}})
    return {"success": True}

@api_router.delete("/favorites/{fav_id}")
async def delete_favorite(fav_id: str):
    await db.favorites.delete_one({"id": fav_id})
    return {"success": True}


# ─── Digest Config ────────────────────────────────────────────────
DEFAULT_DIGEST_CONFIG = {
    "enabled": False,
    "email": os.environ.get("DIGEST_EMAIL", ""),
    "hour": 7,
    "minute": 0,
    "sources": ["hackernews", "reddit", "arxiv", "github", "web"],
    "keywords": DEFAULT_KEYWORDS,
    "mode": "scraping",
    "query": "",
}


async def get_digest_config() -> dict:
    doc = await db.digest_config.find_one({"_id": "digest_config"}, {"_id": 0})
    if not doc:
        return DEFAULT_DIGEST_CONFIG.copy()
    return {**DEFAULT_DIGEST_CONFIG, **doc}


def reschedule_digest(hour: int, minute: int = 0):
    if scheduler.get_job("daily_digest"):
        scheduler.remove_job("daily_digest")
    scheduler.add_job(
        run_daily_digest,
        CronTrigger(hour=hour, minute=minute, timezone="Europe/Paris"),
        id="daily_digest",
        replace_existing=True,
    )
    logger.info(f"Digest scheduled at {hour:02d}:{minute:02d} Europe/Paris")


async def run_daily_digest():
    """Core function executed by the scheduler (or on-demand test)."""
    config = await get_digest_config()
    if not config.get("enabled"):
        logger.info("Digest disabled — skipping.")
        return {"skipped": True}

    settings = await get_settings()
    api_keys = settings.get("api_keys", {})
    ai_provider = settings.get("ai_provider", "anthropic")
    ai_model = settings.get("ai_model", "claude-haiku-4-5-20251001")
    emergent_key = os.environ.get("ANTHROPIC_API_KEY", "")
    ai_key = api_keys.get(ai_provider, "") or emergent_key

    keywords = config.get("keywords") or DEFAULT_KEYWORDS
    sources = config.get("sources") or ["hackernews", "reddit", "arxiv", "github", "web"]
    mode = config.get("mode", "scraping")
    query = config.get("query", "")
    keywords_lower = [k.lower() for k in keywords[:20]]

    # Fetch from all sources
    tasks = []
    if "hackernews" in sources: tasks.append(fetch_hackernews(keywords_lower))
    if "reddit" in sources: tasks.append(fetch_reddit(keywords_lower))
    if "arxiv" in sources: tasks.append(fetch_arxiv(keywords_lower))
    if "github" in sources: tasks.append(fetch_github_trending(keywords_lower))
    if "youtube" in sources: tasks.append(fetch_youtube(keywords_lower, api_keys.get("youtube", "")))
    web_sites = [s for s in sources if s in ["web", "yesweprompt", "anthropic", "openai", "huggingface", "producthunt", "twitter"]]
    if web_sites: tasks.append(fetch_web_search(query, keywords_lower, web_sites))

    all_results = []
    if tasks:
        results_list = await asyncio.gather(*tasks, return_exceptions=True)
        for r in results_list:
            if isinstance(r, list): all_results.extend(r)

    # Deduplicate
    seen = set()
    unique = []
    for item in all_results:
        if item.url and item.url not in seen:
            seen.add(item.url)
            unique.append(item)

    unique.sort(key=lambda x: x.published_at or "", reverse=True)
    unique = unique[:30]

    # AI translate + tag
    if ai_key and unique:
        unique = await translate_and_tag_items(unique, keywords, ai_key, ai_provider, ai_model)

    # AI summary
    summary = ""
    if ai_key and unique:
        summary = await generate_global_summary(unique, query or "Veille IA Agents quotidienne", ai_key, ai_provider, ai_model)

    # Build & send email
    now = datetime.now(timezone.utc)
    date_fr = now.strftime("%d/%m/%Y")
    subject = f"Veille IA Agents — {date_fr} ({len(unique)} articles)"
    html = build_digest_html(unique, summary, query)
    result = await send_digest_email(config["email"], subject, html)

    # Save to history
    await db.digest_history.insert_one({
        "id": str(uuid.uuid4()),
        "sent_at": now.isoformat(),
        "email": config["email"],
        "article_count": len(unique),
        "success": result.get("success", False),
        "email_id": result.get("email_id", ""),
    })
    return result


@api_router.get("/digest/config")
async def get_digest_config_route():
    return await get_digest_config()


@api_router.put("/digest/config")
async def update_digest_config(data: DigestConfigUpdate):
    await db.digest_config.replace_one(
        {"_id": "digest_config"},
        {"_id": "digest_config", **data.model_dump()},
        upsert=True,
    )
    reschedule_digest(data.hour, data.minute)
    return {"success": True}


@api_router.post("/digest/test")
@limiter.limit("3/hour")
async def test_digest(request: Request):
    """Send a test digest immediately (ignores enabled flag)."""
    config = await get_digest_config()
    # Force enabled for test
    original_enabled = config.get("enabled")
    config["enabled"] = True
    await db.digest_config.replace_one(
        {"_id": "digest_config"},
        {"_id": "digest_config", **{k: v for k, v in config.items() if k != "_id"}},
        upsert=True,
    )
    result = await run_daily_digest()
    # Restore
    config["enabled"] = original_enabled
    await db.digest_config.replace_one(
        {"_id": "digest_config"},
        {"_id": "digest_config", **{k: v for k, v in config.items() if k != "_id"}},
        upsert=True,
    )
    return result


@api_router.get("/digest/history")
async def get_digest_history():
    return await db.digest_history.find({}, {"_id": 0}).sort("sent_at", -1).limit(30).to_list(30)


# ─── Veille Automatique ───────────────────────────────────────────

DEFAULT_VEILLE_CONFIG = {
    "enabled": False,
    "hour": 8,
    "minute": 0,
    "sources": ["hackernews", "reddit", "arxiv", "github", "web"],
    "keywords": DEFAULT_KEYWORDS,
    "mode": "scraping",
    "query": "",
    "max_results": 50,
}


async def get_veille_config() -> dict:
    doc = await db.veille_config.find_one({"_id": "veille_config"}, {"_id": 0})
    if not doc:
        return DEFAULT_VEILLE_CONFIG.copy()
    return {**DEFAULT_VEILLE_CONFIG, **doc}


def reschedule_veille(hour: int, minute: int = 0):
    if scheduler.get_job("daily_veille"):
        scheduler.remove_job("daily_veille")
    scheduler.add_job(
        run_daily_veille,
        CronTrigger(hour=hour, minute=minute, timezone="Europe/Paris"),
        id="daily_veille",
        replace_existing=True,
    )
    logger.info(f"Veille auto scheduled at {hour:02d}:{minute:02d} Europe/Paris")


async def run_daily_veille(force: bool = False):
    config = await get_veille_config()
    if not force and not config.get("enabled"):
        logger.info("Veille auto disabled — skipping.")
        return {"skipped": True}

    settings = await get_settings()
    api_keys = settings.get("api_keys", {})
    ai_provider = settings.get("ai_provider", "anthropic")
    ai_model = settings.get("ai_model", "claude-haiku-4-5-20251001")
    ai_key = api_keys.get(ai_provider, "") or os.environ.get("ANTHROPIC_API_KEY", "")

    keywords = config.get("keywords") or DEFAULT_KEYWORDS
    sources = config.get("sources") or ["hackernews", "reddit", "arxiv", "github", "web"]
    mode = config.get("mode", "scraping")
    query = config.get("query", "")
    max_results = config.get("max_results", 50)
    keywords_lower = [k.lower() for k in keywords[:20]]

    tasks = []
    if mode in ["scraping", "both"]:
        if "hackernews" in sources: tasks.append(fetch_hackernews(keywords_lower))
        if "reddit" in sources: tasks.append(fetch_reddit(keywords_lower))
        if "arxiv" in sources: tasks.append(fetch_arxiv(keywords_lower))
        if "github" in sources: tasks.append(fetch_github_trending(keywords_lower))
        if "youtube" in sources: tasks.append(fetch_youtube(keywords_lower, api_keys.get("youtube", "")))
        web_sites = [s for s in sources if s in ["web", "yesweprompt", "anthropic", "openai", "huggingface", "producthunt", "twitter"]]
        if web_sites: tasks.append(fetch_web_search(query, keywords_lower, web_sites))
    if mode in ["api", "both"]:
        if api_keys.get("perplexity"):
            from scrapers.perplexity import fetch_perplexity
            tasks.append(fetch_perplexity(query, keywords_lower, api_keys["perplexity"]))

    all_results = []
    if tasks:
        results_list = await asyncio.gather(*tasks, return_exceptions=True)
        for r in results_list:
            if isinstance(r, list): all_results.extend(r)
            elif isinstance(r, Exception): logger.warning(f"Veille auto scraper error: {r}")

    seen = set()
    unique = []
    for item in all_results:
        if item.url and item.url not in seen:
            seen.add(item.url)
            unique.append(item)

    unique.sort(key=lambda x: x.published_at or "", reverse=True)
    unique = unique[:max_results]

    if ai_key and unique:
        unique = await translate_and_tag_items(unique, keywords, ai_key, ai_provider, ai_model)

    now = datetime.now(timezone.utc)
    history_doc = {
        "id": str(uuid.uuid4()),
        "query": query,
        "keywords": keywords[:10],
        "sources": sources,
        "mode": mode,
        "timestamp": now.isoformat(),
        "result_count": len(unique),
        "items": [item.model_dump() for item in unique],
        "auto": True,
    }
    await db.search_history.insert_one(history_doc)
    logger.info(f"Veille auto completed: {len(unique)} articles saved.")
    return {"success": True, "count": len(unique), "search_id": history_doc["id"]}


@api_router.get("/veille/config")
async def get_veille_config_route():
    return await get_veille_config()


@api_router.put("/veille/config")
async def update_veille_config(data: VeilleAutoConfig):
    await db.veille_config.replace_one(
        {"_id": "veille_config"},
        {"_id": "veille_config", **data.model_dump()},
        upsert=True,
    )
    if data.enabled:
        reschedule_veille(data.hour, data.minute)
    elif scheduler.get_job("daily_veille"):
        scheduler.remove_job("daily_veille")
    return {"success": True}


@api_router.post("/veille/run")
@limiter.limit("3/hour")
async def run_veille_now(request: Request):
    return await run_daily_veille(force=True)


@api_router.get("/veille/latest")
async def get_veille_latest():
    doc = await db.search_history.find_one(
        {"auto": True},
        {"_id": 0},
        sort=[("timestamp", -1)],
    )
    if not doc:
        return {"found": False}
    return {"found": True, **doc}


_origins_raw = os.environ.get("CORS_ORIGINS", "http://localhost:3000")
ALLOWED_ORIGINS = [o.strip() for o in _origins_raw.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type", "Authorization"],
)
app.add_middleware(SlowAPIMiddleware)

app.include_router(auth_router)
app.include_router(api_router)


