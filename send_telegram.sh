#!/bin/bash
# Script d'envoi du digest Veille IA sur Telegram
# Usage: ./send_telegram.sh

BOT_TOKEN="8760529240:AAGbAcPEB4Cvk-t8vMGTKIjzgkXBwCm1GZs"
CHAT_ID="1188147900"
API_URL="https://api.telegram.org/bot${BOT_TOKEN}/sendMessage"

MESSAGE='🔍 *Veille IA — Lumenia Web Studio*
📅 19 avril 2026

*1. Claude Mythos Preview — Le modèle IA le plus puissant jamais créé*
🔗 [Anthropic Red Team](https://red.anthropic.com/2026/mythos-preview/) | Source : Anthropic
Annoncé le 8 avril, Claude Mythos (nom de code Capybara) pulvérise les benchmarks : SWE-bench 93.9%, USAMO 97.6%. Ses capacités en cybersécurité sont si avancées qu'\''Anthropic a limité sa diffusion via le consortium Project Glasswing.

*2. Claude Opus 4.7 — Nouveau standard pour le code et la vision*
🔗 [Ocade Fusion](https://www.ocadefusion.fr/blog/claude-opus-4-7-nouveautes-praticiens-n8n-avril-2026) | Source : Anthropic
Sorti le 16 avril, Opus 4.7 affiche SWE-bench Pro à 64.3%, une vision x3 améliorée, de nouveaux contrôles d'\''effort et budgets de tâches. Stack recommandée : Opus 4.7 + Claude Code + n8n + MCP.

*3. Claude Managed Agents — Bêta publique lancée*
🔗 [Apiyi Blog](https://help.apiyi.com/en/anthropic-claude-managed-agents-public-beta-launch-en.html) | Source : Anthropic
Lancé le 8 avril, ce service cloud permet de déployer des agents IA en production sans gérer l'\''infrastructure. Conteneurs isolés par agent, tarif : usage modèle + 0.08$/h.

*4. Claude Code v2.1.101 — Cadence record + Routines*
🔗 [Changelog](https://help.apiyi.com/en/claude-code-changelog-2026-april-updates-en.html) | Source : Anthropic
30+ versions en un mois. Nouvelles Routines : agents automatiques tournant chaque nuit sur l'\''infra cloud. Sécurité renforcée et intégration entreprise.

*5. OpenAI Codex se muscle face à Claude Code*
🔗 [Génération-NT](https://www.generation-nt.com/actualites/openai-codex-mise-jour-ia-developpement-claude-code-2074196) | Source : Génération-NT
OpenAI renforce Codex pour concurrencer Claude Code. La guerre des outils de coding IA s'\''intensifie : Codex mise sur GPT, Claude Code sur l'\''écosystème MCP.

*6. Comparatif Frameworks Agents 2026 : LangGraph vs CrewAI vs AutoGen*
🔗 [DasRoot](https://dasroot.net/posts/2026/04/llm-agent-frameworks-langchain-crewai-autogen-comparison/) | Source : DasRoot.net
LangGraph domine en entreprise (-40% latence vs AutoGen, IBM). CrewAI excelle en prototypage rapide. AutoGen brille sur le raisonnement mais coûte 5-6x plus. Tous supportent le protocole MCP.

*7. arXiv : From LLM Reasoning to Autonomous AI Agents*
🔗 [arXiv](https://arxiv.org/abs/2504.19678) | Source : arXiv
Revue complète des benchmarks évaluant les agents autonomes dans 11 domaines : ingénierie logicielle, recherche biomédicale, chimie, maths, finance. Cartographie l'\''état de l'\''art.

*8. Nate Herk teste Claude Managed Agents (YouTube)*
🔗 [YouTube](https://www.youtube.com/watch?v=27Y44JYXZJ8) | Source : Nate Herk
Test complet des Managed Agents : déploiement, coûts réels, cas d'\''usage. Démo d'\''un CEO agent qui délègue à des agents-ingénieurs via Claude Code + Paperclip.

*9. MCP adopté par OpenAI et Google*
🔗 [Meydeey](https://meydeey.com/guide/claude-code-nouveautes-2026) | Source : LE LABO IA
Le standard ouvert MCP d'\''Anthropic est désormais supporté par OpenAI et Google. Ecosystème unifié avec 600+ intégrations disponibles via LangGraph.

_Digest auto — Lumenia Web Studio_'

# Envoi via l'API Telegram
RESPONSE=$(curl -s -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -d "$(jq -n --arg chat_id "$CHAT_ID" --arg text "$MESSAGE" '{
    chat_id: $chat_id,
    parse_mode: "Markdown",
    disable_web_page_preview: true,
    text: $text
  }')")

echo "$RESPONSE" | jq .

if echo "$RESPONSE" | jq -e '.ok' > /dev/null 2>&1; then
  echo "✅ Digest envoyé avec succès sur Telegram!"
else
  echo "❌ Erreur lors de l'envoi. Réponse complète ci-dessus."
fi
