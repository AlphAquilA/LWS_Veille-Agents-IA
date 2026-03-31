import httpx
import logging
import uuid
from datetime import datetime, timezone
from typing import List
from models import NewsItem

logger = logging.getLogger(__name__)

PERPLEXITY_API_URL = "https://api.perplexity.ai/chat/completions"


async def fetch_perplexity(query: str, keywords: List[str], api_key: str) -> List[NewsItem]:
    if not api_key:
        return []

    results = []
    search_query = query if query else f"Latest news about {' '.join(keywords[:5])} AI agents"

    system_prompt = """You are a news aggregator expert in AI agents. 
    Return ONLY a JSON array of news items found from your web search. 
    Each item must have: title, url, source, excerpt, published_at (ISO date if known).
    Focus on: AI agents, automation, Claude Code, LangGraph, CrewAI, AutoGen, MCP, RAG, multi-agent systems.
    Return 8-10 most relevant recent items. NO other text, ONLY valid JSON array."""

    user_message = f"Find the latest news (last 48 hours) about: {search_query}. Return as JSON array."

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.post(
                PERPLEXITY_API_URL,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "sonar",
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_message}
                    ],
                    "max_tokens": 2000,
                }
            )
            data = r.json()
            content = data.get("choices", [{}])[0].get("message", {}).get("content", "")

            # Try to parse JSON from response
            import json
            import re
            # Extract JSON array from response
            match = re.search(r'\[.*\]', content, re.DOTALL)
            if match:
                items = json.loads(match.group())
                for item in items:
                    url = item.get("url", "")
                    if not url:
                        continue
                    title = item.get("title", "")
                    excerpt = item.get("excerpt", item.get("description", ""))
                    text_check = (title + " " + excerpt).lower()
                    matched = [k for k in keywords if k.lower() in text_check]
                    results.append(NewsItem(
                        id=str(uuid.uuid4()),
                        title=title,
                        url=url,
                        source=item.get("source", "perplexity"),
                        author="",
                        published_at=item.get("published_at", datetime.now(timezone.utc).isoformat()),
                        excerpt=excerpt[:400],
                        keywords_matched=matched or ["Perplexity"],
                        extra={"perplexity_search": True}
                    ))

            # Also add citations from the response
            citations = data.get("citations", [])
            for url in citations[:5]:
                if url and not any(i.url == url for i in results):
                    results.append(NewsItem(
                        id=str(uuid.uuid4()),
                        title=url,
                        url=url,
                        source="perplexity",
                        published_at=datetime.now(timezone.utc).isoformat(),
                        excerpt="Source Perplexity",
                        keywords_matched=keywords[:3],
                        extra={"citation": True}
                    ))

    except Exception as e:
        logger.error(f"Perplexity API error: {e}")

    return results[:10]
