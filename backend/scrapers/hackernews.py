import httpx
import asyncio
import logging
import uuid
from datetime import datetime, timezone, timedelta
from typing import List
from models import NewsItem, match_keywords

logger = logging.getLogger(__name__)

HN_API = "https://hacker-news.firebaseio.com/v0"


async def fetch_hackernews(keywords: List[str]) -> List[NewsItem]:
    results = []
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            # Get top + new stories
            top_resp = await client.get(f"{HN_API}/topstories.json")
            new_resp = await client.get(f"{HN_API}/newstories.json")
            ids = list(set(top_resp.json()[:60] + new_resp.json()[:30]))

            cutoff = datetime.now(timezone.utc) - timedelta(hours=48)
            cutoff_ts = cutoff.timestamp()

            # Fetch items in parallel (batches of 20)
            async def fetch_item(item_id):
                try:
                    r = await client.get(f"{HN_API}/item/{item_id}.json")
                    return r.json()
                except Exception:
                    return None

            tasks = [fetch_item(i) for i in ids[:80]]
            items = await asyncio.gather(*tasks)

            for item in items:
                if not item or item.get("type") != "story":
                    continue
                if item.get("time", 0) < cutoff_ts:
                    continue
                if not item.get("url"):
                    continue

                title = item.get("title", "")
                matched = match_keywords(title, keywords)
                if not matched:
                    continue

                dt = datetime.fromtimestamp(item["time"], tz=timezone.utc)
                results.append(NewsItem(
                    id=str(uuid.uuid4()),
                    title=title,
                    url=item.get("url", f"https://news.ycombinator.com/item?id={item['id']}"),
                    source="hackernews",
                    author=item.get("by", ""),
                    published_at=dt.isoformat(),
                    excerpt=f"Score: {item.get('score', 0)} | Commentaires: {item.get('descendants', 0)}",
                    keywords_matched=matched,
                    extra={"score": item.get("score", 0), "comments": item.get("descendants", 0)}
                ))

        results.sort(key=lambda x: x.extra.get("score", 0), reverse=True)
        return results[:8]

    except Exception as e:
        logger.error(f"HackerNews scraper error: {e}")
        return []
