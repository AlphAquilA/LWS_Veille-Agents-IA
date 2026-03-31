import httpx
import asyncio
import logging
import uuid
from datetime import datetime, timezone
from typing import List, Optional
from concurrent.futures import ThreadPoolExecutor
from models import NewsItem

logger = logging.getLogger(__name__)
executor = ThreadPoolExecutor(max_workers=2)

YT_CHANNELS_KEYWORDS = [
    "AI agents automation tutorial", "Claude Code demo 2025",
    "LangGraph multi-agent 2025", "CrewAI AutoGen tutorial 2025",
    "MCP model context protocol 2025", "vibe coding AI agent",
    "autonomous AI coding agent 2025",
]

YT_API_URL = "https://www.googleapis.com/youtube/v3/search"


async def fetch_youtube_api(api_key: str, keywords: List[str]) -> List[NewsItem]:
    results = []
    query = " OR ".join(keywords[:5]) if keywords else "AI agents automation"
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            r = await client.get(YT_API_URL, params={
                "part": "snippet",
                "q": query,
                "type": "video",
                "order": "date",
                "maxResults": 10,
                "publishedAfter": "2024-01-01T00:00:00Z",
                "key": api_key,
                "relevanceLanguage": "en",
            })
            data = r.json()
            for item in data.get("items", []):
                s = item.get("snippet", {})
                vid_id = item.get("id", {}).get("videoId", "")
                if not vid_id:
                    continue
                title = s.get("title", "")
                desc = s.get("description", "")[:300]
                published = s.get("publishedAt", "")
                channel = s.get("channelTitle", "")
                url = f"https://www.youtube.com/watch?v={vid_id}"

                text_check = (title + " " + desc).lower()
                matched = [k for k in keywords if k.lower() in text_check]

                results.append(NewsItem(
                    id=str(uuid.uuid4()),
                    title=title,
                    url=url,
                    source="youtube",
                    author=channel,
                    published_at=published,
                    excerpt=desc,
                    keywords_matched=matched or ["YouTube", "AI"],
                    extra={"channel": channel, "video_id": vid_id}
                ))
    except Exception as e:
        logger.error(f"YouTube API error: {e}")
    return results[:8]


def _ddg_youtube_search(keywords: List[str]) -> List[dict]:
    from duckduckgo_search import DDGS
    results = []
    queries = YT_CHANNELS_KEYWORDS[:3]
    if keywords:
        queries.insert(0, f"site:youtube.com {' '.join(keywords[:3])} 2025")
    seen = set()
    with DDGS() as ddgs:
        for q in queries:
            try:
                items = ddgs.text(q, max_results=4)
                for item in items:
                    url = item.get("href", "")
                    if "youtube.com/watch" in url and url not in seen:
                        seen.add(url)
                        results.append({
                            "title": item.get("title", ""),
                            "url": url,
                            "body": item.get("body", "")[:300],
                        })
            except Exception as e:
                logger.warning(f"DDG YouTube error: {e}")
    return results[:8]


async def fetch_youtube(keywords: List[str], api_key: Optional[str] = None) -> List[NewsItem]:
    if api_key:
        return await fetch_youtube_api(api_key, keywords)

    # Fallback: DDG search for YouTube
    try:
        loop = asyncio.get_event_loop()
        raw = await loop.run_in_executor(executor, _ddg_youtube_search, keywords)
        results = []
        for item in raw:
            title = item.get("title", "")
            url = item.get("url", "")
            body = item.get("body", "")
            text_check = (title + " " + body).lower()
            matched = [k for k in keywords if k.lower() in text_check]
            results.append(NewsItem(
                id=str(uuid.uuid4()),
                title=title,
                url=url,
                source="youtube",
                author="YouTube",
                published_at="",
                excerpt=body,
                keywords_matched=matched or ["YouTube", "AI"],
                extra={}
            ))
        return results
    except Exception as e:
        logger.error(f"YouTube DDG fallback error: {e}")
        return []
