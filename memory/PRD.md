# Veille IA Agents — PRD (Lumenia Web Studio)

## Problem Statement
Application web de veille IA pour les professionnels francophones. Surveille l'écosystème des agents IA (Claude Code, LangGraph, AutoGen, MCP, etc.) en agrégeant des sources multiples, avec traduction IA et résumés en français.

## Branding
- **Agence**: Lumenia Web Studio
- **Produit**: Veille IA Agents
- **Tagline**: Intelligence artificielle & automatisation

## Architecture
- **Frontend**: React + Tailwind CSS + Lucide React
- **Backend**: FastAPI + MongoDB
- **AI**: Emergent universal LLM key (Claude claude-4-sonnet-20250514)
- **Email**: Resend API (digest quotidien)
- **Scheduler**: APScheduler (AsyncIOScheduler, Europe/Paris)

## User Personas
- Professionnels tech francophones surveillant l'écosystème IA
- Passionnés d'IA suivant LangGraph, CrewAI, Claude Code, AutoGen, MCP

## Core Requirements (Static)
1. Splash screen avec animation et bouton "Entrer dans l'application"
2. Champ de recherche avec keyword chips pour sujets agents IA
3. 12 toggles sources: HackerNews, Reddit, arXiv, GitHub, YouTube, Web, Yes We Prompt, Twitter/X, Anthropic, OpenAI, HuggingFace, Product Hunt
4. Sélecteur de mode: Scraping / API / Les deux
5. Traduction française des résultats via IA batch
6. Analyse IA par article + Résumé global IA
7. Paramètres: clés API Perplexity, YouTube, IA custom
8. Historique des recherches
9. Favoris avec notes
10. Digest email quotidien automatique (Resend)

## Palette de couleurs (Sprint 4)
- **Fond**: Eagle Eye background (image custom)
- **Overlay**: rgba(6,3,1,0.76) — léger pour laisser voir l'aigle
- **Accents**: Cyan pastel (cyan-300, cyan-400, cyan-700)
- **Texte**: Cool light tones (#daf0f5, #aad0dc, #6a9aaa)
- **Panels**: Semi-transparents (backdrop-blur)
- **Plus d'amber/orange**: Remplacé intégralement par cyan

## What's Been Implemented

### Sprint 1 (2025-03-28) — Core
- Architecture de base FastAPI + React + MongoDB
- 6 scrapers Python: arxiv, github, hackernews, reddit, web, youtube
- Dashboard avec recherche, sources, mots-clés
- Traduction et résumé IA (Emergent LLM key, Claude)
- Pages: Historique, Favoris, Paramètres

### Sprint 2 (2025-03-29) — UX Comfort
- Recherches sauvegardées
- Filtres avancés (source, pertinence, tri)
- Vue grille / liste
- Export CSV
- Pagination (12 articles/page)
- Mots-clés personnalisés
- Résumé global IA de la veille

### Sprint 3 (2025-03-29) — Digest Email
- APScheduler (AsyncIOScheduler) timezone Europe/Paris
- Digest planifié quotidien à 7h00
- digest_service.py: template HTML email
- Resend API intégré (sender: onboarding@resend.dev, recipient: sebgaudy@gmail.com)
- Routes: GET/PUT /api/digest/config, POST /api/digest/test, GET /api/digest/history
- Section "Digest Email Automatique" dans Paramètres

### Sprint 6 (2025-03-30) — Équilibre Palette Or & Cyan
- Alternance stratégique or (#d4a843) et cyan (#67e8f9) dans toute l'interface
- **Or** : icône page Paramètres, toggle digest actif, Hacker News + Product Hunt (sources "communautaires chaleureuses"), compteur résultats (TrendingUp), bouton "Résumé IA", chips mots-clés sélectionnés, bouton "Enregistrer note" (Favoris), icône Historique
- **Cyan** : navigation active, bouton principal "Lancer la veille", inputs focus, icônes sections techniques (Bot, Key, Globe, Mail), sources académiques/tech (arXiv, GitHub, Anthropic)
- Badges "pertinence élevée" en or (yellow-400)
- **Canvas particules tech** sur le Splash (cyan + or, 90 points interconnectés, animation requestAnimationFrame)
- **Dégradé de couleur** sur les titres "Veille IA Agents" : cyan (#67e8f9) → or (#d4a843) → blanc chaud (#fff5e0)
- **"Lumenia Web Studio"** en texte doré au-dessus du titre principal (Splash + Dashboard header)
- **Export PDF** (jsPDF) : rapport complet avec en-tête branded, recherche info, résumé IA, tous les articles (titre + source + date + pertinence + extrait + URL), pied de page paginé
- Bouton PDF doré dans la barre d'outils de résultats à côté du bouton CSV
- Badges "pertinence élevée" changés en or (yellow-400) pour cohérence palette
- Background Eagle Eye custom (webp) intégré
- Splash screen plein écran avec animations séquentielles
  - "Lumenia Web Studio" agency name
  - Icône Eye (lucide)
  - "Veille IA Agents" animated title
  - Bouton "Entrer dans l'application"
- Remplacement COMPLET amber/orange → cyan pastel
- Sidebar: branding "Lumenia Web Studio" + "Veille IA Agents"
- Dashboard header: "Lumenia Web Studio" + titre principal
- Transparence panels augmentée (eagle visible en fond)
- Palette de couleurs cool cyan (scrollbar, borders, texte)
- Suppression de tous les bg-amber, text-amber, text-orange

## Backend Routes
- POST /api/search - Recherche principale
- POST /api/ai/analyze - Analyse IA article
- POST /api/ai/summary - Résumé global IA
- GET/PUT /api/settings - Paramètres utilisateur
- GET /api/history - Historique
- GET /api/history/{id} - Détail historique
- DELETE /api/history/{id} - Supprimer historique
- GET /api/sources - Sources disponibles
- GET/PUT /api/digest/config - Configuration digest
- POST /api/digest/test - Test envoi email
- GET /api/digest/history - Historique des envois

## P0 — Done (Sprint 1-4)
- [x] Toutes les fonctionnalités Sprint 1, 2, 3, 4
- [x] Splash screen + Branding Lumenia Web Studio
- [x] Palette pastel cyan, sans amber/orange
- [x] Transparence panneaux

## P1 — Next Sprint (Backlog)
- [ ] "Plus de résultats & meilleures sources"
  - Améliorer scrapers Reddit, Twitter/X, YouTube, Perplexity
  - Intégration complète clés API Perplexity/YouTube dans Settings
  - Meilleure déduplication cross-sources
- [ ] Scraper Perplexity avec citations comme news items
- [ ] Twitter/X: meilleur scraping profils publics

## P2 — Future
- [ ] App desktop installable (Electron, Linux Mint)
- [ ] WebSocket updates temps réel pendant recherche
- [ ] Recherche full-text dans l'historique
- [ ] Export PDF en plus du CSV
- [ ] Support sources RSS personnalisées
- [ ] Multi-langue (option interface en anglais)
