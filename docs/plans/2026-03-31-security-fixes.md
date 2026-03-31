# Security Fixes Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Corriger 4 failles de sécurité identifiées lors de l'audit : XSS frontend, CORS wildcard, absence de rate limiting, et validation des inputs.

**Architecture:** Approche B — solutions standard éprouvées : `dompurify` côté frontend pour sanitiser le HTML injecté, CORS restreint par env var, `slowapi` pour le rate limiting par IP, modèles Pydantic stricts pour remplacer les `dict` nus.

**Tech Stack:** FastAPI + Pydantic (backend), React JS + DOMPurify (frontend), slowapi (rate limiting)

---

## Task 1 : XSS — Utilitaire sanitizeHtml (Frontend)

**Fichiers :**
- Create : `frontend/src/utils/sanitize.js`
- Modify : `frontend/package.json` (ajouter dompurify)

**Step 1 : Installer dompurify**

```bash
cd frontend && yarn add dompurify
```

Expected : dompurify apparaît dans `package.json` sous `dependencies`.

**Step 2 : Créer `frontend/src/utils/sanitize.js`**

```js
import DOMPurify from 'dompurify';

/**
 * Convertit le markdown minimal (** et \n) en HTML sûr.
 * DOMPurify neutralise toute balise ou attribut malveillant.
 */
export function sanitizeHtml(text) {
  if (!text) return '';
  const html = text
    .replace(/\n/g, '<br/>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  return DOMPurify.sanitize(html, { ALLOWED_TAGS: ['br', 'strong'], ALLOWED_ATTR: [] });
}
```

**Step 3 : Vérifier manuellement**

Ouvrir la console du navigateur et tester :
```js
import { sanitizeHtml } from './utils/sanitize';
sanitizeHtml('<script>alert("xss")</script>**gras**\nligne2');
// Attendu : "<strong>gras</strong><br>ligne2"  — le <script> est supprimé
```

**Step 4 : Commit**

```bash
git add frontend/src/utils/sanitize.js frontend/package.json frontend/yarn.lock
git commit -m "feat(security): add sanitizeHtml utility with DOMPurify"
```

---

## Task 2 : XSS — Utiliser sanitizeHtml dans NewsCard.jsx

**Fichiers :**
- Modify : `frontend/src/components/NewsCard.jsx:176`

**Step 1 : Ajouter l'import en haut du fichier**

Localiser la section des imports (ligne ~1-10) et ajouter :
```js
import { sanitizeHtml } from '../utils/sanitize';
```

**Step 2 : Remplacer le dangerouslySetInnerHTML à la ligne 176**

Avant :
```jsx
dangerouslySetInnerHTML={{ __html: analysis.replace(/\n/g, "<br/>").replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }}
```

Après :
```jsx
dangerouslySetInnerHTML={{ __html: sanitizeHtml(analysis) }}
```

**Step 3 : Vérifier visuellement**

Lancer `yarn start`, ouvrir le dashboard, analyser un article, vérifier que le rendu gras et les sauts de ligne fonctionnent toujours.

**Step 4 : Commit**

```bash
git add frontend/src/components/NewsCard.jsx
git commit -m "fix(security): sanitize AI analysis output in NewsCard"
```

---

## Task 3 : XSS — Utiliser sanitizeHtml dans Dashboard.jsx

**Fichiers :**
- Modify : `frontend/src/pages/Dashboard.jsx:719`

**Step 1 : Ajouter l'import en haut du fichier**

Localiser la section des imports et ajouter :
```js
import { sanitizeHtml } from '../utils/sanitize';
```

**Step 2 : Remplacer le dangerouslySetInnerHTML à la ligne 719**

Avant :
```jsx
dangerouslySetInnerHTML={{ __html: globalSummary.replace(/\n/g, "<br/>").replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }}
```

Après :
```jsx
dangerouslySetInnerHTML={{ __html: sanitizeHtml(globalSummary) }}
```

**Step 3 : Vérifier visuellement**

Lancer une recherche, générer un résumé global, vérifier que le rendu est correct.

**Step 4 : Commit**

```bash
git add frontend/src/pages/Dashboard.jsx
git commit -m "fix(security): sanitize global summary output in Dashboard"
```

---

## Task 4 : CORS — Restreindre les origines autorisées

**Fichiers :**
- Modify : `backend/server.py:465-471`

**Step 1 : Remplacer la config CORS (lignes 465-471)**

Avant :
```python
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
```

Après :
```python
_origins_raw = os.environ.get("CORS_ORIGINS", "http://localhost:3000")
ALLOWED_ORIGINS = [o.strip() for o in _origins_raw.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type", "Authorization"],
)
```

**Step 2 : Tester en dev**

```bash
cd backend && python -m uvicorn server:app --reload --port 8000
```

Expected : le serveur démarre sans erreur. `CORS_ORIGINS` non défini → fallback `localhost:3000`.

**Step 3 : Vérifier que le frontend fonctionne toujours**

```bash
cd frontend && yarn start
```

Lancer une recherche depuis `http://localhost:3000` → doit fonctionner normalement.

**Step 4 : Commit**

```bash
git add backend/server.py
git commit -m "fix(security): restrict CORS to explicit origins whitelist"
```

---

## Task 5 : Rate Limiting — Installer slowapi

**Fichiers :**
- Modify : `backend/requirements.txt`

**Step 1 : Ajouter slowapi dans requirements.txt**

Ajouter à la fin du fichier :
```
slowapi==0.1.9
```

**Step 2 : Installer**

```bash
cd backend && pip install slowapi==0.1.9
```

Expected : `Successfully installed slowapi-0.1.9`

**Step 3 : Commit**

```bash
git add backend/requirements.txt
git commit -m "chore: add slowapi dependency for rate limiting"
```

---

## Task 6 : Rate Limiting — Configurer slowapi dans server.py

**Fichiers :**
- Modify : `backend/server.py`

**Step 1 : Ajouter les imports slowapi (après les imports existants ligne ~13)**

```python
from fastapi import Request
from fastapi.responses import JSONResponse
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
```

**Step 2 : Initialiser le limiter (après la ligne `scheduler = AsyncIOScheduler()` ~ligne 35)**

```python
limiter = Limiter(key_func=get_remote_address)
```

**Step 3 : Attacher le limiter à l'app et ajouter le handler 429 (après `app = FastAPI(...)` ~ligne 33)**

```python
app.state.limiter = limiter

@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": "Trop de requêtes. Réessaie dans une minute."},
    )
```

**Step 4 : Décorer les 4 routes concernées**

Chaque décorateur `@limiter.limit` doit être placé **sous** le décorateur `@api_router.xxx`, et le paramètre `request: Request` doit être ajouté en premier argument.

Route `/search` :
```python
@api_router.post("/search")
@limiter.limit("5/minute")
async def search(request: Request, body: SearchRequest):
    # Remplacer "request: SearchRequest" par "body: SearchRequest"
    # et utiliser "body" partout où "request" référençait le body
```

> ⚠️ Attention : slowapi a besoin de `request: Request` comme 1er paramètre. Le body Pydantic prend le nom `body`.

Route `/ai/analyze` — localiser le endpoint et ajouter :
```python
@api_router.post("/ai/analyze")
@limiter.limit("10/minute")
async def ai_analyze(request: Request, body: AIAnalyzeRequest):
```

Route `/ai/summary` — localiser le endpoint et ajouter :
```python
@api_router.post("/ai/summary")
@limiter.limit("5/minute")
async def ai_summary(request: Request, body: AIGlobalSummaryRequest):
```

Route `/digest/test` :
```python
@api_router.post("/digest/test")
@limiter.limit("3/hour")
async def test_digest(request: Request):
```

**Step 5 : Tester le démarrage**

```bash
cd backend && python -m uvicorn server:app --reload --port 8000
```

Expected : démarrage sans erreur.

**Step 6 : Tester le rate limit manuellement**

```bash
for i in {1..6}; do curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:8000/api/digest/test; done
```

Expected : 5 premières réponses `200` (ou `500` si pas de config email), la 4ème → `429`.

**Step 7 : Commit**

```bash
git add backend/server.py
git commit -m "feat(security): add rate limiting on search, AI and digest endpoints"
```

---

## Task 7 : Validation — Nouveaux modèles Pydantic dans models.py

**Fichiers :**
- Modify : `backend/models.py`

**Step 1 : Ajouter les imports nécessaires en haut de models.py**

Vérifier que `EmailStr` est importé (ajouter si absent) :
```python
from pydantic import BaseModel, Field, EmailStr
from typing import List, Dict, Optional
```

**Step 2 : Ajouter les 6 modèles à la fin de models.py**

```python
# ─── Modèles de validation pour les endpoints d'écriture ─────────────────────

class SettingsUpdate(BaseModel):
    api_keys: Dict[str, str] = Field(default_factory=lambda: {
        "perplexity": "", "youtube": "", "openai": "", "anthropic": ""
    })
    default_sources: List[str] = ["hackernews", "reddit", "arxiv", "github"]
    default_mode: str = "scraping"
    ai_provider: str = "anthropic"
    ai_model: str = "claude-4-sonnet-20250514"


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
    relevance_level: str = "medium"
    note: str = ""


class FavoriteUpdate(BaseModel):
    note: str = Field("", max_length=1000)


class DigestConfigUpdate(BaseModel):
    enabled: bool = False
    email: str = ""
    hour: int = Field(7, ge=0, le=23)
    minute: int = Field(0, ge=0, le=59)
    sources: List[str] = ["hackernews", "reddit", "arxiv", "github", "web"]
    keywords: List[str] = []
    mode: str = "scraping"
    query: str = ""
```

**Step 3 : Vérifier la syntaxe**

```bash
cd backend && python -c "from models import SettingsUpdate, KeywordAdd, SavedSearchCreate, FavoriteCreate, FavoriteUpdate, DigestConfigUpdate; print('OK')"
```

Expected : `OK`

**Step 4 : Commit**

```bash
git add backend/models.py
git commit -m "feat(security): add Pydantic validation models for write endpoints"
```

---

## Task 8 : Validation — Brancher les modèles dans server.py

**Fichiers :**
- Modify : `backend/server.py`

**Step 1 : Mettre à jour l'import depuis models**

Ligne 15, ajouter les nouveaux modèles :
```python
from models import (
    NewsItem, SearchRequest, AIAnalyzeRequest, AIGlobalSummaryRequest,
    SettingsUpdate, KeywordAdd, SavedSearchCreate,
    FavoriteCreate, FavoriteUpdate, DigestConfigUpdate,
)
```

**Step 2 : Mettre à jour `PUT /settings` (ligne ~197)**

Avant :
```python
async def update_settings(settings: dict):
    await db.settings.replace_one(
        {"_id": "user_settings"},
        {"_id": "user_settings", **settings},
        upsert=True
    )
```

Après :
```python
async def update_settings(settings: SettingsUpdate):
    await db.settings.replace_one(
        {"_id": "user_settings"},
        {"_id": "user_settings", **settings.model_dump()},
        upsert=True
    )
```

**Step 3 : Mettre à jour `POST /keywords` (ligne ~254)**

Avant :
```python
async def add_keyword(data: dict):
    kw = {"id": str(uuid.uuid4()), "keyword": data.get("keyword", "").strip(), ...}
    if not kw["keyword"]:
        raise HTTPException(status_code=400, detail="Mot-clé vide")
```

Après :
```python
async def add_keyword(data: KeywordAdd):
    kw = {"id": str(uuid.uuid4()), "keyword": data.keyword.strip(),
          "created_at": datetime.now(timezone.utc).isoformat()}
    if not kw["keyword"]:
        raise HTTPException(status_code=400, detail="Mot-clé vide")
```

**Step 4 : Mettre à jour `POST /saved-searches` (ligne ~275)**

Avant :
```python
async def save_search(data: dict):
    item = {"id": str(uuid.uuid4()), **data, ...}
```

Après :
```python
async def save_search(data: SavedSearchCreate):
    item = {"id": str(uuid.uuid4()), **data.model_dump(),
            "created_at": datetime.now(timezone.utc).isoformat()}
```

**Step 5 : Mettre à jour `POST /favorites` (ligne ~294)**

Avant :
```python
async def add_favorite(data: dict):
    item = {"id": str(uuid.uuid4()), **data, ...}
```

Après :
```python
async def add_favorite(data: FavoriteCreate):
    item = {"id": str(uuid.uuid4()), **data.model_dump(),
            "created_at": datetime.now(timezone.utc).isoformat()}
```

**Step 6 : Mettre à jour `PUT /favorites/{fav_id}` (ligne ~302)**

Avant :
```python
async def update_favorite(fav_id: str, data: dict):
    await db.favorites.update_one({"id": fav_id}, {"$set": {"note": data.get("note", "")}})
```

Après :
```python
async def update_favorite(fav_id: str, data: FavoriteUpdate):
    await db.favorites.update_one({"id": fav_id}, {"$set": {"note": data.note}})
```

**Step 7 : Mettre à jour `PUT /digest/config` (ligne ~425)**

Avant :
```python
async def update_digest_config(data: dict):
    await db.digest_config.replace_one(...)
    reschedule_digest(data.get("hour", 7), data.get("minute", 0))
```

Après :
```python
async def update_digest_config(data: DigestConfigUpdate):
    await db.digest_config.replace_one(
        {"_id": "digest_config"},
        {"_id": "digest_config", **data.model_dump()},
        upsert=True,
    )
    reschedule_digest(data.hour, data.minute)
```

**Step 8 : Tester le démarrage**

```bash
cd backend && python -m uvicorn server:app --reload --port 8000
```

Expected : démarrage sans erreur.

**Step 9 : Tester la validation (doit retourner 422)**

```bash
curl -s -X PUT http://localhost:8000/api/digest/config \
  -H "Content-Type: application/json" \
  -d '{"hour": 999, "minute": 0}' | python -m json.tool
```

Expected : `{"detail": [{"type": "less_than_equal", ...}]}` avec status 422.

**Step 10 : Commit**

```bash
git add backend/server.py
git commit -m "feat(security): replace dict params with typed Pydantic models on write endpoints"
```

---

## Vérification finale

**Step 1 : Lancer le backend**
```bash
cd backend && python -m uvicorn server:app --reload --port 8000
```

**Step 2 : Lancer le frontend**
```bash
cd frontend && yarn start
```

**Step 3 : Tests d'intégration existants**
```bash
cd backend && REACT_APP_BACKEND_URL=http://localhost:8000 pytest tests/ -v
```

**Step 4 : Test manuel des 4 corrections**
1. Analyser un article → vérifier rendu gras + pas de XSS
2. Résumé global → vérifier rendu correct
3. Modifier les settings → vérifier que `{"hour": 999}` retourne 422
4. Faire 6 recherches rapides → vérifier que la 6ème retourne 429
