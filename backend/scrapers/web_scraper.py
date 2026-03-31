import asyncio
import logging
import uuid
from datetime import datetime, timezone
from typing import List, Optional
from concurrent.futures import ThreadPoolExecutor
from models import NewsItem

logger = logging.getLogger(__name__)
executor = ThreadPoolExecutor(max_workers=5)

SOURCE_QUERIES = {
    "yesweprompt": ["site:yes-we-prompt.fr agents IA automatisation", "site:yes-we-prompt.fr LLM"],
    "anthropic": ["site:anthropic.com agents tools claude code"],
    "openai": ["site:openai.com agents tools functions"],
    "huggingface": ["site:huggingface.co agents pipeline RAG tutorial"],
    "producthunt": ["site:producthunt.com AI agent automation tool"],
    "twitter": ["AIAgents ClaudeCode LangGraph MCP site:twitter.com OR site:x.com", "#AIAgents #MCP"],
    "web": [
        "AI agents automation 2025 latest news Claude Code LangGraph",
        "multi-agent systems autonomous coding 2025",
        "MCP model context protocol agents news",
    ],
}


def _ddg_news_search(queries: List[str], max_per_query: int = 5) -> List[dict]:
    from duckduckgo_search import DDGS
    results = []
    seen_urls = set()
    with DDGS() as ddgs:
        for q in queries:
            try:
                news = ddgs.news(q, max_results=max_per_query)
                for item in news:
                    url = item.get("url", "")
                    if url and url not in seen_urls:
                        seen_urls.add(url)
                        results.append(item)
            except Exception as e:
                logger.warning(f"DDG news error for '{q}': {e}")
    return results


def _ddg_text_search(queries: List[str], max_per_query: int = 5) -> List[dict]:
    from duckduckgo_search import DDGS
    results = []
    seen_urls = set()
    with DDGS() as ddgs:
        for q in queries:
            try:
                items = ddgs.text(q, max_results=max_per_query)
                for item in items:
                    url = item.get("href", "")
                    if url and url not in seen_urls:
                        seen_urls.add(url)
                        results.append({
                            "title": item.get("title", ""),
                            "url": url,
                            "body": item.get("body", ""),
                            "date": "",
                            "source": item.get("source", ""),
                        })
            except Exception as e:
                logger.warning(f"DDG text error for '{q}': {e}")
    return results


async def fetch_web_search(query: str, keywords: List[str], sites: Optional[List[str]] = None) -> List[NewsItem]:
    results = []
    try:
        all_queries = []
        if sites:
            for site in sites:
                if site in SOURCE_QUERIES:
                    all_queries.extend(SOURCE_QUERIES[site])
            if not all_queries:
                all_queries = [f"{query} agents IA"]
        else:
            all_queries = SOURCE_QUERIES["web"].copy()
            if query:
                all_queries.insert(0, f"{query} AI agents")

        loop = asyncio.get_event_loop()
        raw = await loop.run_in_executor(executor, _ddg_news_search, all_queries, 5)

        for item in raw:
            title = item.get("title", "")
            url = item.get("url", "")
            body = item.get("body", "")
            date_str = item.get("date", "")
            source_name = item.get("source", "web")

            text_check = (title + " " + body).lower()
            matched = [k for k in keywords if k.lower() in text_check]

            # Determine source
            src = "web"
            if "twitter.com" in url or "x.com" in url:
                src = "twitter"
            elif "producthunt.com" in url:
                src = "producthunt"
            elif "yes-we-prompt.fr" in url or "yesweprompt" in url:
                src = "yesweprompt"
            elif "anthropic.com" in url:
                src = "anthropic"
            elif "openai.com" in url:
                src = "openai"
            elif "huggingface.co" in url:
                src = "huggingface"

            results.append(NewsItem(
                id=str(uuid.uuid4()),
                title=title,
                url=url,
                source=src,
                author=source_name,
                published_at=date_str,
                excerpt=body[:400],
                keywords_matched=matched,
                extra={}
            ))

        return results[:15]
    except Exception as e:
        logger.error(f"Web scraper error: {e}")
        return []
