# Design — Corrections Résiduelles
**Date :** 2026-03-31  
**Périmètre :** 3 points résiduels identifiés lors de la review finale du plan de sécurité

---

## 1. SearchRequest.max_results sans borne

**Fichier :** `backend/models.py:44`

**Problème :** `max_results: int = 30` accepte n'importe quel entier (y compris 100 000), ce qui peut surcharger les scrapers et le LLM.

**Fix :**
```python
max_results: int = Field(30, ge=1, le=100)
```

---

## 2. SettingsModel duplique SettingsUpdate

**Fichier :** `backend/models.py:56-75`

**Problème :** `SettingsModel` et `SettingsUpdate` ont exactement les mêmes champs. Risque de divergence silencieuse.

**Fix :** Faire hériter `SettingsUpdate` de `SettingsModel` et vider son corps.

```python
class SettingsModel(BaseModel):
    api_keys: Dict[str, str] = Field(default_factory=lambda: {
        "perplexity": "", "youtube": "", "openai": "", "anthropic": ""
    })
    default_sources: List[str] = ["hackernews", "reddit", "arxiv", "github"]
    default_mode: str = "scraping"
    ai_provider: str = "anthropic"
    ai_model: str = "claude-4-sonnet-20250514"


class SettingsUpdate(SettingsModel):
    pass
```

---

## 3. Migration @app.on_event → lifespan

**Fichier :** `backend/server.py:499-512`

**Problème :** `@app.on_event("startup")` et `@app.on_event("shutdown")` sont dépréciés depuis FastAPI 0.93.

**Fix :** Regrouper startup et shutdown dans un `asynccontextmanager lifespan` passé à `FastAPI(lifespan=lifespan)`.

```python
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    config = await get_digest_config()
    reschedule_digest(config.get("hour", 7), config.get("minute", 0))
    if not scheduler.running:
        scheduler.start()
    logger.info("Scheduler started.")
    yield
    # Shutdown
    if scheduler.running:
        scheduler.shutdown(wait=False)
    client.close()

app = FastAPI(title="Veille IA Agents API", lifespan=lifespan)
```

Supprimer les deux fonctions `startup_db_client` et `shutdown_db_client` avec leurs décorateurs.

---

## Fichiers modifiés

| Fichier | Changement |
|---------|------------|
| `backend/models.py` | `max_results` borné + `SettingsUpdate` hérite de `SettingsModel` |
| `backend/server.py` | Migration `lifespan` + suppression `@app.on_event` |
