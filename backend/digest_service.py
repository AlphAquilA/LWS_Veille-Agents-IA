import asyncio
import logging
import os
import resend
from datetime import datetime, timezone
from typing import List
from models import NewsItem

logger = logging.getLogger(__name__)

resend.api_key = os.environ.get("RESEND_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")

RELEVANCE_LABELS = {"high": "Élevée", "medium": "Moyenne", "low": "Faible"}
RELEVANCE_COLORS = {"high": "#059669", "medium": "#d97706", "low": "#6b7280"}

SOURCE_FR = {
    "hackernews": "Hacker News", "reddit": "Reddit", "arxiv": "arXiv",
    "github": "GitHub", "youtube": "YouTube", "web": "Web",
    "yesweprompt": "Yes We Prompt", "twitter": "Twitter/X",
    "anthropic": "Anthropic", "openai": "OpenAI",
    "huggingface": "HuggingFace", "producthunt": "Product Hunt",
    "perplexity": "Perplexity",
}


def _article_html(item: NewsItem, idx: int) -> str:
    title = item.title_fr or item.title or "Sans titre"
    excerpt = item.excerpt_fr or item.excerpt or ""
    if len(excerpt) > 200:
        excerpt = excerpt[:200] + "..."
    source_label = SOURCE_FR.get(item.source, item.source.capitalize())
    rel_level = item.relevance_level or "medium"
    rel_label = RELEVANCE_LABELS.get(rel_level, "")
    rel_color = RELEVANCE_COLORS.get(rel_level, "#6b7280")
    rel_tag = item.relevance_tag or ""

    bg = "#f9fafb" if idx % 2 == 0 else "#ffffff"

    date_str = ""
    if item.published_at:
        try:
            d = datetime.fromisoformat(item.published_at.replace("Z", "+00:00"))
            date_str = d.strftime("%d %b %Y")
        except Exception:
            date_str = item.published_at[:10]

    return f"""
    <tr>
      <td style="padding:16px 0;border-bottom:1px solid #f3f4f6;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding-bottom:6px;">
              <span style="background:#ede9fe;color:#7c3aed;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:700;text-transform:uppercase;">{source_label}</span>
              &nbsp;
              <span style="color:{rel_color};font-size:11px;font-weight:600;">{rel_label}</span>
              {f'<span style="color:#d1d5db;font-size:11px;"> · {date_str}</span>' if date_str else ""}
            </td>
          </tr>
          <tr>
            <td>
              <a href="{item.url}" style="color:#1e40af;font-size:14px;font-weight:600;text-decoration:none;line-height:1.4;">{title}</a>
            </td>
          </tr>
          {f'<tr><td style="padding-top:4px;"><p style="color:#7c3aed;font-size:12px;font-style:italic;margin:0;">{rel_tag}</p></td></tr>' if rel_tag else ""}
          {f'<tr><td style="padding-top:4px;"><p style="color:#6b7280;font-size:12px;margin:0;line-height:1.5;">{excerpt}</p></td></tr>' if excerpt else ""}
        </table>
      </td>
    </tr>"""


def build_digest_html(items: List[NewsItem], summary: str, query: str = "") -> str:
    now = datetime.now(timezone.utc)
    date_fr = now.strftime("%A %d %B %Y").capitalize()

    # High-relevance items first, then all
    high = [i for i in items if i.relevance_level == "high"]
    rest = [i for i in items if i.relevance_level != "high"]
    sorted_items = (high + rest)[:20]

    articles_rows = "".join(_article_html(item, idx) for idx, item in enumerate(sorted_items))
    
    sources_used = ", ".join(sorted(set(SOURCE_FR.get(i.source, i.source) for i in items[:10])))
    summary_html = summary.replace("\n", "<br>").replace("**", "").replace("*", "")
    count = len(items)

    return f"""<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Veille IA — {date_fr}</title></head>
<body style="margin:0;padding:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:24px 0;">
  <tr><td align="center">
  <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">

    <!-- HEADER -->
    <tr>
      <td style="background:linear-gradient(135deg,#4f46e5 0%,#7c3aed 100%);padding:28px 32px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td>
              <p style="color:#c7d2fe;font-size:11px;margin:0 0 4px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Digest automatique</p>
              <h1 style="color:#ffffff;margin:0 0 4px;font-size:22px;font-weight:700;">Veille IA Agents</h1>
              <p style="color:#e0e7ff;margin:0;font-size:13px;">{date_fr}</p>
            </td>
            <td align="right" style="vertical-align:top;">
              <span style="background:rgba(255,255,255,0.2);color:#ffffff;padding:6px 14px;border-radius:99px;font-size:13px;font-weight:600;">{count} articles</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- STATS BAR -->
    <tr>
      <td style="background:#f0f0ff;padding:12px 32px;border-bottom:1px solid #e0e7ff;">
        <p style="color:#6b7280;font-size:12px;margin:0;">
          Sources : <strong style="color:#4f46e5;">{sources_used}</strong>
          {'&nbsp;·&nbsp;Sujet : <strong style="color:#4f46e5;">' + query + '</strong>' if query else ''}
        </p>
      </td>
    </tr>

    <!-- AI SUMMARY -->
    <tr>
      <td style="padding:24px 32px;background:#fafafa;border-left:4px solid #4f46e5;">
        <p style="color:#4f46e5;font-size:12px;font-weight:700;margin:0 0 10px;text-transform:uppercase;letter-spacing:0.5px;">Résumé IA de la veille</p>
        <p style="color:#374151;font-size:13px;line-height:1.7;margin:0;">{summary_html}</p>
      </td>
    </tr>

    <!-- ARTICLES -->
    <tr>
      <td style="padding:24px 32px;">
        <p style="color:#111827;font-size:14px;font-weight:700;margin:0 0 16px;">
          Articles sélectionnés ({count})
        </p>
        <table width="100%" cellpadding="0" cellspacing="0">
          {articles_rows}
        </table>
      </td>
    </tr>

    <!-- FOOTER -->
    <tr>
      <td style="padding:16px 32px;background:#f9fafb;border-top:1px solid #e5e7eb;">
        <p style="color:#9ca3af;font-size:11px;margin:0;text-align:center;">
          Veille IA Agents — Digest quotidien automatique &nbsp;·&nbsp;
          <a href="https://agent-pulse-11.preview.emergentagent.com/settings" style="color:#6b7280;">Paramètres</a>
        </p>
      </td>
    </tr>

  </table>
  </td></tr>
</table>
</body>
</html>"""


async def send_digest_email(to_email: str, subject: str, html: str) -> dict:
    params = {
        "from": SENDER_EMAIL,
        "to": [to_email],
        "subject": subject,
        "html": html,
    }
    try:
        result = await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Digest sent to {to_email} — id: {result.get('id')}")
        return {"success": True, "email_id": result.get("id")}
    except Exception as e:
        logger.error(f"Resend error: {e}")
        return {"success": False, "error": str(e)}
