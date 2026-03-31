import httpx
import feedparser
import asyncio
import logging
import uuid
from datetime import datetime, timezone
from typing import List
from models import NewsItem, match_keywords

logger = logging.getLogger(__name__)

ARXIV_API = "http://export.arxiv.org/api/query"

QUERIES = [
    "all:multi-agent+system+autonomous",
    "all:autonomous+coding+agent",
    "all:LLM+agent+orchestration",
    "all:RAG+agent+pipeline",
]


async def fetch_arxiv_query(client: httpx.AsyncClient, query: str, keywords: List[str]) -> List[NewsItem]:
    results = []
    try:
        params = {
            "search_query": query,
            "max_results": 8,
            "sortBy": "submittedDate",
            "sortOrder": "descending"
        }
        r = await client.get(ARXIV_API, params=params)
        feed = feedparser.parse(r.text)

        for entry in feed.entries:
            title = entry.get("title", "").replace("\n", " ").strip()
            abstract = entry.get("summary", "").replace("\n", " ")[:400]
            url = entry.get("link", "")
            published = entry.get("published", "")
            authors = ", ".join(a.get("name", "") for a in entry.get("authors", [])[:3])

            text_check = (title + " " + abstract).lower()
            matched = [k for k in keywords if k.lower() in text_check]
            if not matched:
                matched = ["research", "AI"]  # arXiv papers always relevant

            results.append(NewsItem(
                id=str(uuid.uuid4()),
                title=title,
                url=url,
                source="arxiv",
                author=authors,
                published_at=published,
                excerpt=abstract,
                keywords_matched=matched,
                extra={"categories": [t.get("term", "") for t in entry.get("tags", [])]}
            ))
    except Exception as e:
        logger.error(f"arXiv query error ({query}): {e}")
    return results


async def fetch_arxiv(keywords: List[str]) -> List[NewsItem]:
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            tasks = [fetch_arxiv_query(client, q, keywords) for q in QUERIES[:2]]
            results_list = await asyncio.gather(*tasks, return_exceptions=True)
            all_results = []
            seen = set()
            for r in results_list:
                if isinstance(r, list):
                    for item in r:
                        if item.url not in seen:
                            seen.add(item.url)
                            all_results.append(item)
            return all_results[:6]
    except Exception as e:
        logger.error(f"arXiv scraper error: {e}")
        return []
