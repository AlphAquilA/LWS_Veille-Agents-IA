from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional, Literal
import uuid
import re


def match_keywords(text: str, keywords: List[str]) -> List[str]:
    """Match keywords against text with word-boundary check for short keywords."""
    text_lower = text.lower()
    matched = []
    for kw in keywords:
        kw_lower = kw.lower()
        if len(kw_lower) <= 3:
            if re.search(r'\b' + re.escape(kw_lower) + r'\b', text_lower):
                matched.append(kw)
        else:
            if kw_lower in text_lower:
                matched.append(kw)
    return matched


class NewsItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str = ""
    title_fr: str = ""
    url: str = ""
    source: str = ""
    author: str = ""
    published_at: str = ""
    excerpt: str = ""
    excerpt_fr: str = ""
    relevance_tag: str = ""
    relevance_level: str = "medium"
    keywords_matched: List[str] = []
    extra: Dict[str, Any] = {}


class SearchRequest(BaseModel):
    query: str = ""
    keywords: List[str] = []
    sources: List[str] = ["hackernews", "reddit", "arxiv", "github"]
    mode: str = "scraping"
    translate: bool = True
    max_results: int = Field(30, ge=1, le=100)


class AIAnalyzeRequest(BaseModel):
    item: NewsItem


class AIGlobalSummaryRequest(BaseModel):
    items: List[NewsItem]
    query: str = ""


class SettingsModel(BaseModel):
    api_keys: Dict[str, str] = Field(default_factory=lambda: {
        "perplexity": "", "youtube": "", "openai": "", "anthropic": ""
    })
    default_sources: List[str] = ["hackernews", "reddit", "arxiv", "github"]
    default_mode: str = "scraping"
    ai_provider: str = "anthropic"
    ai_model: str = "claude-haiku-4-5-20251001"


# ─── Modèles de validation pour les endpoints d'écriture ─────────────────────

class SettingsUpdate(SettingsModel):
    pass


class KeywordAdd(BaseModel):
    keyword: str = Field(..., min_length=1, max_length=100)


class SavedSearchCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    query: str = ""
    keywords: List[str] = []
    sources: List[str] = []
    mode: str = "scraping"


class FavoriteCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    url: str = Field(..., min_length=1, max_length=2000)
    source: str = ""
    excerpt: str = ""
    excerpt_fr: str = ""
    relevance_level: Literal["high", "medium", "low"] = "medium"
    note: str = ""


class FavoriteUpdate(BaseModel):
    note: str = Field("", max_length=1000)


class DigestConfigUpdate(BaseModel):
    enabled: bool = False
    email: str = Field("", pattern=r'^$|^[^@\s]+@[^@\s]+\.[^@\s]+$')
    hour: int = Field(7, ge=0, le=23)
    minute: int = Field(0, ge=0, le=59)
    sources: List[str] = ["hackernews", "reddit", "arxiv", "github", "web"]
    keywords: List[str] = []
    mode: str = "scraping"
    query: str = ""


class VeilleAutoConfig(BaseModel):
    enabled: bool = False
    hour: int = Field(8, ge=0, le=23)
    minute: int = Field(0, ge=0, le=59)
    sources: List[str] = ["hackernews", "reddit", "arxiv", "github", "web"]
    keywords: List[str] = []
    mode: str = "scraping"
    query: str = ""
    max_results: int = Field(50, ge=10, le=100)


# ─── Auth ─────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=8)


class UserLogin(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str
