import logging
import json
import re
import asyncio
from typing import List
from models import NewsItem
import anthropic

logger = logging.getLogger(__name__)

TRANSLATE_SYSTEM = """Tu es un expert en actualités IA et technologies. Pour chaque article fourni, tu dois :
1. Traduire le titre (title_fr) en français naturel et professionnel
2. Traduire ou générer un résumé (excerpt_fr) en 2-3 phrases en français
3. Générer un tag de pertinence (relevance_tag) en 1 courte phrase française expliquant pourquoi c'est pertinent pour les agents IA
4. Évaluer le niveau de pertinence : "high" (très pertinent pour les agents IA), "medium" (pertinent), "low" (peu pertinent)
Règles: conserver les noms propres, produits et termes techniques en anglais (ex: LangGraph, CrewAI, Claude Code, MCP...)
Retourne UNIQUEMENT un JSON valide avec le format donné, sans texte avant ou après."""

ANALYZE_SYSTEM = """Tu es un analyste expert en agents IA et technologies autonomes.
Analyse l'article fourni en français et fournis :
1. Un résumé détaillé (3-4 phrases)
2. Les points clés techniques (frameworks, outils, innovations)
3. L'impact potentiel sur l'écosystème des agents IA
4. Des liens avec d'autres technologies ou tendances actuelles
Sois concis, professionnel et technique. Réponds EN FRANÇAIS."""

SUMMARY_SYSTEM = """Tu es un expert en veille technologique IA.
Génère un résumé exécutif en français de toutes les actualités récupérées sur les agents IA.
Structure ton résumé avec :
- Les tendances principales
- Les technologies/frameworks en vedette
- Les points saillants à retenir
- Ce qu'il faut surveiller prochainement
Sois concis et percutant. Maximum 400 mots. Réponds EN FRANÇAIS."""


async def translate_and_tag_items(
    items: List[NewsItem],
    keywords: List[str],
    api_key: str,
    provider: str = "anthropic",
    model: str = "claude-haiku-4-5-20251001"
) -> List[NewsItem]:
    if not items or not api_key:
        return items

    batch = [
        {
            "id": item.id,
            "title": item.title,
            "excerpt": item.excerpt[:300] if item.excerpt else "",
            "source": item.source,
        }
        for item in items
    ]

    prompt = f"""Traite ces {len(batch)} articles de veille IA. Retourne un JSON array avec exactement ce format pour chaque article:
[{{"id": "...", "title_fr": "...", "excerpt_fr": "...", "relevance_tag": "...", "relevance_level": "high|medium|low"}}]

Articles:
{json.dumps(batch, ensure_ascii=False)}"""

    try:
        client = anthropic.AsyncAnthropic(api_key=api_key)
        message = await client.messages.create(
            model=model,
            max_tokens=4096,
            system=TRANSLATE_SYSTEM,
            messages=[{"role": "user", "content": prompt}],
        )
        response = message.content[0].text

        match = re.search(r'\[.*\]', response, re.DOTALL)
        if match:
            translations = json.loads(match.group())
            trans_map = {t["id"]: t for t in translations}
            for item in items:
                if item.id in trans_map:
                    t = trans_map[item.id]
                    item.title_fr = t.get("title_fr", item.title)
                    item.excerpt_fr = t.get("excerpt_fr", item.excerpt)
                    item.relevance_tag = t.get("relevance_tag", "")
                    item.relevance_level = t.get("relevance_level", "medium")

    except Exception as e:
        logger.error(f"Translation error: {e}")
        for item in items:
            if not item.title_fr:
                item.title_fr = item.title
            if not item.excerpt_fr:
                item.excerpt_fr = item.excerpt

    return items


async def analyze_article(
    item: NewsItem,
    api_key: str,
    provider: str = "anthropic",
    model: str = "claude-haiku-4-5-20251001"
) -> str:
    prompt = f"""Article à analyser :
Titre: {item.title_fr or item.title}
Source: {item.source}
URL: {item.url}
Contenu: {item.excerpt_fr or item.excerpt or "Pas de contenu disponible"}

Analyse cet article en détail en français."""

    try:
        client = anthropic.AsyncAnthropic(api_key=api_key)
        message = await client.messages.create(
            model=model,
            max_tokens=2048,
            system=ANALYZE_SYSTEM,
            messages=[{"role": "user", "content": prompt}],
        )
        return message.content[0].text
    except Exception as e:
        logger.error(f"Analyze error: {e}")
        return "Impossible d'analyser cet article pour le moment."


async def generate_global_summary(
    items: List[NewsItem],
    query: str,
    api_key: str,
    provider: str = "anthropic",
    model: str = "claude-haiku-4-5-20251001"
) -> str:
    if not items:
        return "Aucun article à résumer."

    articles = [
        {
            "titre": item.title_fr or item.title,
            "source": item.source,
            "pertinence": item.relevance_level,
            "extrait": (item.excerpt_fr or item.excerpt or "")[:200],
        }
        for item in items[:20]
    ]

    prompt = f"""Sujet de la veille: "{query or 'Agents IA et automatisation'}"

{len(items)} articles récupérés depuis : {', '.join(set(i.source for i in items[:10]))}

Articles :
{json.dumps(articles, ensure_ascii=False, indent=2)}

Génère le résumé exécutif de cette veille IA."""

    try:
        client = anthropic.AsyncAnthropic(api_key=api_key)
        message = await client.messages.create(
            model=model,
            max_tokens=2048,
            system=SUMMARY_SYSTEM,
            messages=[{"role": "user", "content": prompt}],
        )
        return message.content[0].text
    except Exception as e:
        logger.error(f"Summary error: {e}")
        return "Impossible de générer le résumé pour le moment."
