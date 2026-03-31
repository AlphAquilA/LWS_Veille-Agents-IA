import httpx
import asyncio
import logging
import uuid
from datetime import datetime, timezone, timedelta
from typing import List
from models import NewsItem, match_keywords

logger = logging.getLogger(__name__)

SUBREDDITS = ["LocalLLaMA", "ClaudeAI", "ChatGPTCoding", "singularity", "MachineLearning", "artificial"]
HEADERS = {"User-Agent": "VeilleIAAgents/1.0 (Research Tool)"}


async def fetch_subreddit(client: httpx.AsyncClient, sub: str, keywords: List[str]) -> List[NewsItem]:
    results = []
    try:
        cutoff = datetime.now(timezone.utc) - timedelta(hours=48)
        for sort in ["hot", "new"]:
            r = await client.get(
                f"https://www.reddit.com/r/{sub}/{sort}.json",
                params={"limit": 25},
                headers=HEADERS
            )
            if r.status_code != 200:
                continue
            data = r.json()
            posts = data.get("data", {}).get("children", [])
            for post in posts:
                p = post.get("data", {})
                created = datetime.fromtimestamp(p.get("created_utc", 0), tz=timezone.utc)
                if created < cutoff:
                    continue
                title = p.get("title", "")
                selftext = p.get("selftext", "")[:300]
                matched = match_keywords(title + " " + selftext, keywords)
                if not matched:
                    continue
                url = p.get("url", "")
                if not url or url.startswith("/r/"):
                    url = f"https://reddit.com{p.get('permalink', '')}"
                results.append(NewsItem(
                    id=str(uuid.uuid4()),
                    title=title,
                    url=url,
                    source="reddit",
                    author=p.get("author", ""),
                    published_at=created.isoformat(),
                    excerpt=selftext or p.get("url", ""),
                    keywords_matched=matched,
                    extra={"score": p.get("score", 0), "comments": p.get("num_comments", 0), "subreddit": sub}
                ))
    except Exception as e:
        logger.error(f"Reddit r/{sub} error: {e}")
    return results[:4]


async def fetch_reddit(keywords: List[str]) -> List[NewsItem]:
    try:
        async with httpx.AsyncClient(timeout=15, follow_redirects=True) as client:
            tasks = [fetch_subreddit(client, sub, keywords) for sub in SUBREDDITS]
            results_list = await asyncio.gather(*tasks, return_exceptions=True)
            all_results = []
            for r in results_list:
                if isinstance(r, list):
                    all_results.extend(r)
            # Deduplicate by URL
            seen = set()
            unique = []
            for item in all_results:
                if item.url not in seen:
                    seen.add(item.url)
                    unique.append(item)
            return unique[:15]
    except Exception as e:
        logger.error(f"Reddit scraper error: {e}")
        return []
