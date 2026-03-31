# Design — Corrections Sécurité (Approche B)
**Date** : 2026-03-31  
**Contexte** : App non déployée, préparation prod future  
**Périmètre** : XSS + CORS + Rate Limiting + Validation inputs

---

## 1. XSS — Frontend

**Problème** : `dangerouslySetInnerHTML` sans sanitisation dans 2 composants.  
**Fichiers** : `frontend/src/components/NewsCard.jsx:176`, `frontend/src/pages/Dashboard.jsx:719`

**Solution** :
- Installer `dompurify`
- Créer `frontend/src/utils/sanitize.js` avec une fonction `sanitizeHtml(text)`
- Les deux composants importent et utilisent `sanitizeHtml()` au lieu d'inliner la logique

```js
// frontend/src/utils/sanitize.js
import DOMPurify from 'dompurify';

export function sanitizeHtml(text) {
  const html = text
    .replace(/\n/g, '<br/>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  return DOMPurify.sanitize(html);
}
```

---

## 2. CORS — Backend

**Problème** : `allow_origins='*'` avec `allow_credentials=True` + `allow_methods=["*"]`.  
**Fichier** : `backend/server.py:465-471`

**Solution** :
- Lire `CORS_ORIGINS` depuis l'env, fallback `http://localhost:3000` en dev
- Restreindre les méthodes à `GET, POST, PUT, DELETE`
- Restreindre les headers à `Content-Type, Authorization`

```python
_origins_env = os.environ.get("CORS_ORIGINS", "http://localhost:3000")
ALLOWED_ORIGINS = [o.strip() for o in _origins_env.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type", "Authorization"],
)
```

---

## 3. Rate Limiting — Backend

**Problème** : Aucune limite sur les endpoints coûteux (scrapers, LLM, email).  
**Fichiers** : `backend/server.py`, `backend/requirements.txt`

**Solution** : Installer `slowapi`, limiter par IP.

| Endpoint | Limite |
|----------|--------|
| `POST /api/search` | 5/minute |
| `POST /api/ai/analyze` | 10/minute |
| `POST /api/ai/summary` | 5/minute |
| `POST /api/digest/test` | 3/hour |

```python
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter

@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request, exc):
    return JSONResponse(
        status_code=429,
        content={"detail": "Trop de requêtes, réessaie dans une minute."}
    )
```

---

## 4. Validation des inputs — Backend

**Problème** : 6 endpoints acceptent `dict` brut sans validation.  
**Fichiers** : `backend/models.py`, `backend/server.py`

**Modèles à créer dans `models.py`** :

| Endpoint | Modèle Pydantic |
|----------|----------------|
| `PUT /api/settings` | `SettingsUpdate` |
| `POST /api/keywords` | `KeywordAdd` |
| `POST /api/saved-searches` | `SavedSearchCreate` |
| `POST /api/favorites` | `FavoriteCreate` |
| `PUT /api/favorites/{id}` | `FavoriteUpdate` |
| `PUT /api/digest/config` | `DigestConfigUpdate` |

Exemple clé :
```python
class DigestConfigUpdate(BaseModel):
    hour: int = Field(7, ge=0, le=23)
    minute: int = Field(0, ge=0, le=59)
    email: EmailStr = ""
    enabled: bool = True
```

FastAPI valide automatiquement et renvoie `422` si les contraintes ne sont pas respectées.

---

## Fichiers modifiés

| Fichier | Changement |
|---------|------------|
| `frontend/src/utils/sanitize.js` | Nouveau — utilitaire DOMPurify |
| `frontend/src/components/NewsCard.jsx` | Utiliser `sanitizeHtml()` |
| `frontend/src/pages/Dashboard.jsx` | Utiliser `sanitizeHtml()` |
| `frontend/package.json` | Ajouter `dompurify` |
| `backend/server.py` | CORS + Rate limiting + types endpoints |
| `backend/models.py` | Nouveaux modèles Pydantic |
| `backend/requirements.txt` | Ajouter `slowapi` |
