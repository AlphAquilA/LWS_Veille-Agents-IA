import httpx
import logging
import uuid
from datetime import datetime, timezone
from typing import List
from bs4 import BeautifulSoup
from models import NewsItem, match_keywords

logger = logging.getLogger(__name__)

AI_KEYWORDS = ["agent", "llm", "rag", "mcp", "langchain", "langgraph", "crewai", "autogen",
               "openai", "anthropic", "claude", "gpt", "cursor", "copilot", "ai", "ml",
               "vector", "embedding", "pipeline", "workflow", "autonomous", "multi-agent"]


async def fetch_github_trending(keywords: List[str]) -> List[NewsItem]:
    results = []
    try:
        async with httpx.AsyncClient(timeout=20, follow_redirects=True) as client:
            headers = {"Accept-Language": "en-US,en;q=0.9", "User-Agent": "Mozilla/5.0"}
            r = await client.get("https://github.com/trending?since=daily&spoken_language_code=en", headers=headers)
            soup = BeautifulSoup(r.text, "lxml")

            repos = soup.select("article.Box-row")
            for repo in repos:
                try:
                    name_el = repo.select_one("h2 a")
                    if not name_el:
                        continue
                    name = name_el.get_text(strip=True).replace("\n", "").replace(" ", "")
                    url = "https://github.com" + name_el.get("href", "")
                    desc_el = repo.select_one("p")
                    desc = desc_el.get_text(strip=True) if desc_el else ""
                    stars_el = repo.select_one("a[href$='/stargazers']")
                    stars_text = stars_el.get_text(strip=True).replace(",", "") if stars_el else "0"
                    try:
                        stars = int(stars_text.replace("k", "000").replace(".", ""))
                    except Exception:
                        stars = 0
                    lang_el = repo.select_one("[itemprop='programmingLanguage']")
                    lang = lang_el.get_text(strip=True) if lang_el else ""

                    # Filter: must match AI keywords
                    check_text = (name + " " + desc).lower()
                    ai_match = any(kw in check_text for kw in AI_KEYWORDS)
                    keyword_match = match_keywords(name + " " + desc, keywords)

                    if not ai_match and not keyword_match:
                        continue

                    results.append(NewsItem(
                        id=str(uuid.uuid4()),
                        title=name,
                        url=url,
                        source="github",
                        author="",
                        published_at=datetime.now(timezone.utc).isoformat(),
                        excerpt=desc,
                        keywords_matched=keyword_match or ["AI", "GitHub Trending"],
                        extra={"stars": stars, "language": lang}
                    ))
                except Exception:
                    continue

        results.sort(key=lambda x: x.extra.get("stars", 0), reverse=True)
        return results[:8]
    except Exception as e:
        logger.error(f"GitHub trending error: {e}")
        return []
