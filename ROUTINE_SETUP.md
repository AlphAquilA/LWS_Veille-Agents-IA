# Claude Code Routine — Veille IA Quotidienne

## Configuration (claude.ai/code/routines)

### 1. Créer la routine
- Rendez-vous sur https://claude.ai/code/routines
- Cliquez sur **New routine**
- Nom : `Veille IA Lumenia — Daily Digest`

### 2. Schedule
- **Trigger** : Schedule
- **Frequency** : Daily
- **Time** : 08:00 (heure locale)

### 3. Repository
- Rattacher le repo : `AlphAquilA/LWS_Veille-Agents-IA`

### 4. Environment Variables (cloud environment)
Créer un nouvel environnement avec ces secrets :

| Variable | Valeur |
|----------|--------|
| `TELEGRAM_BOT_TOKEN` | `8760529240:AAGbAcPEB4Cvk-t8vMGTKIjzgkXBwCm1GZs` |
| `TELEGRAM_CHAT_ID` | `1188147900` |

### 5. Prompt de la routine

Copier-coller le contenu de [`prompts/daily-veille.md`](./prompts/daily-veille.md) dans le champ « Prompt ».

### 6. Connectors / Permissions
- ✅ WebFetch / WebSearch activés
- ✅ Bash (pour curl vers Telegram)
- ✅ Git (lecture du repo pour contexte historique)
- ✅ Accès réseau : allowlist `api.telegram.org`

### 7. Tester
- Cliquer **Run now** pour vérifier que le digest arrive bien sur Telegram
- Vérifier ensuite que le scheduling est actif

---

## Limites du plan

| Plan | Runs/jour |
|------|-----------|
| Pro | 5 |
| Max | 15 |
| Team / Enterprise | 25 |

Un digest quotidien consomme **1 run/jour**, largement dans le quota Pro.

---

## Monitoring

- Logs disponibles sur claude.ai/code/routines → [ta routine] → **Runs**
- Historique des digests committé sur la branche `digests/YYYY-MM-DD` par la routine
- Alerte en cas d'échec : activer notifications email dans les settings du routine
