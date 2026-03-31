# Residual Fixes Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Corriger 3 points résiduels identifiés lors de la review finale : borne sur max_results, déduplication SettingsModel/SettingsUpdate, migration lifespan FastAPI.

**Architecture:** Deux fichiers touchés — `models.py` (points 1 et 2) et `server.py` (point 3). Aucune nouvelle dépendance. `asynccontextmanager` est dans la stdlib Python.

**Tech Stack:** FastAPI, Pydantic v2, Python 3.12

---

## Task 1 : Borner SearchRequest.max_results

**Fichiers :**
- Modify : `backend/models.py:44`

**Step 1 : Modifier la ligne 44 de models.py**

Avant :
```python
max_results: int = 30
```

Après :
```python
max_results: int = Field(30, ge=1, le=100)
```

**Step 2 : Vérifier la syntaxe**

```bash
cd "/media/lsdream/DATA/Developer/Projets/LWS-Veille IA Agents/LWS_Veille-IA-main/backend" && python3.12 -c "from models import SearchRequest; r = SearchRequest(); print(r.max_results)"
```
Expected : `30`

**Step 3 : Vérifier que la validation rejette les valeurs hors borne**

```bash
cd "/media/lsdream/DATA/Developer/Projets/LWS-Veille IA Agents/LWS_Veille-IA-main/backend" && python3.12 -c "
from models import SearchRequest
from pydantic import ValidationError
try:
    SearchRequest(max_results=99999)
    print('ERREUR: aurait dû rejeter')
except ValidationError as e:
    print('OK: valeur rejetée comme attendu')
"
```
Expected : `OK: valeur rejetée comme attendu`

---

## Task 2 : SettingsUpdate hérite de SettingsModel

**Fichiers :**
- Modify : `backend/models.py:68-75`

**Step 1 : Remplacer le corps de SettingsUpdate (lignes 68-75)**

Avant :
```python
class SettingsUpdate(BaseModel):
    api_keys: Dict[str, str] = Field(default_factory=lambda: {
        "perplexity": "", "youtube": "", "openai": "", "anthropic": ""
    })
    default_sources: List[str] = ["hackernews", "reddit", "arxiv", "github"]
    default_mode: str = "scraping"
    ai_provider: str = "anthropic"
    ai_model: str = "claude-4-sonnet-20250514"
```

Après :
```python
class SettingsUpdate(SettingsModel):
    pass
```

**Step 2 : Vérifier que SettingsUpdate a toujours les bons champs**

```bash
cd "/media/lsdream/DATA/Developer/Projets/LWS-Veille IA Agents/LWS_Veille-IA-main/backend" && python3.12 -c "
from models import SettingsUpdate
s = SettingsUpdate()
print(list(s.model_fields.keys()))
"
```
Expected : `['api_keys', 'default_sources', 'default_mode', 'ai_provider', 'ai_model']`

**Step 3 : Vérifier la syntaxe globale**

```bash
cd "/media/lsdream/DATA/Developer/Projets/LWS-Veille IA Agents/LWS_Veille-IA-main/backend" && python3.12 -m py_compile models.py && echo "OK"
```
Expected : `OK`

---

## Task 3 : Migration lifespan dans server.py

**Fichiers :**
- Modify : `backend/server.py`

**Step 1 : Lire les lignes 1-15 de server.py**

Pour vérifier si `asynccontextmanager` est déjà importé (il ne l'est probablement pas).

**Step 2 : Ajouter l'import asynccontextmanager**

Trouver la ligne `from contextlib import ...` ou ajouter après les imports stdlib :
```python
from contextlib import asynccontextmanager
```

**Step 3 : Lire les lignes ~33-45 (création de app)**

Pour voir exactement la ligne `app = FastAPI(...)`.

**Step 4 : Ajouter la fonction lifespan AVANT la ligne `app = FastAPI(...)`**

```python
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
```

**Step 5 : Modifier la ligne `app = FastAPI(...)`**

Avant :
```python
app = FastAPI(title="Veille IA Agents API")
```

Après :
```python
app = FastAPI(title="Veille IA Agents API", lifespan=lifespan)
```

**Step 6 : Supprimer les deux anciens handlers @app.on_event**

Supprimer entièrement ces deux fonctions (chercher `@app.on_event("startup")` et `@app.on_event("shutdown")`) :

```python
@app.on_event("startup")
async def startup_db_client():
    config = await get_digest_config()
    reschedule_digest(config.get("hour", 7), config.get("minute", 0))
    if not scheduler.running:
        scheduler.start()
    logger.info("Scheduler started.")


@app.on_event("shutdown")
async def shutdown_db_client():
    if scheduler.running:
        scheduler.shutdown(wait=False)
    client.close()
```

**Step 7 : Vérifier la syntaxe**

```bash
cd "/media/lsdream/DATA/Developer/Projets/LWS-Veille IA Agents/LWS_Veille-IA-main/backend" && python3.12 -m py_compile server.py && echo "Syntax OK"
```
Expected : `Syntax OK`

**Step 8 : Vérifier l'absence de warnings on_event**

```bash
cd "/media/lsdream/DATA/Developer/Projets/LWS-Veille IA Agents/LWS_Veille-IA-main/backend" && grep -n "on_event" server.py
```
Expected : aucune ligne retournée (grep vide = succès)
