import { useState, useEffect } from "react";
import { Settings as SettingsIcon, Eye, EyeOff, Save, CheckCircle, Key, Bot, Globe, Mail, Clock, Send, History, ToggleLeft, ToggleRight, FlaskConical, RefreshCw, Play } from "lucide-react";
import api from "../utils/api";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AI_PROVIDERS = [
  { id: "anthropic", name: "Anthropic (Claude)", models: ["claude-4-sonnet-20250514", "claude-sonnet-4-5-20250929", "claude-haiku-4-5-20251001"] },
  { id: "openai", name: "OpenAI (GPT)", models: ["gpt-5.2", "gpt-4.1", "gpt-4.1-mini"] },
  { id: "gemini", name: "Google (Gemini)", models: ["gemini-2.5-pro", "gemini-2.5-flash"] },
];

const ALL_SOURCES = [
  { id: "hackernews", name: "Hacker News" },
  { id: "reddit", name: "Reddit" },
  { id: "arxiv", name: "arXiv" },
  { id: "github", name: "GitHub Trending" },
  { id: "youtube", name: "YouTube" },
  { id: "web", name: "Web Search" },
  { id: "yesweprompt", name: "Yes We Prompt" },
  { id: "twitter", name: "Twitter/X" },
  { id: "anthropic", name: "Anthropic Blog" },
  { id: "openai", name: "OpenAI Blog" },
  { id: "huggingface", name: "HuggingFace" },
  { id: "producthunt", name: "Product Hunt" },
];

function PasswordInput({ value, onChange, placeholder, testId }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        data-testid={testId}
        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 pr-10 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/60 font-mono"
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
      >
        {show ? <EyeOff size={14} /> : <Eye size={14} />}
      </button>
    </div>
  );
}

export default function Settings() {
  const [settings, setSettings] = useState({
    api_keys: { perplexity: "", youtube: "", openai: "", anthropic: "", gemini: "" },
    default_sources: ["hackernews", "reddit", "arxiv", "github", "web"],
    default_mode: "scraping",
    ai_provider: "anthropic",
    ai_model: "claude-4-sonnet-20250514",
  });
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  // Digest state
  const [digest, setDigest] = useState({
    enabled: false,
    email: "",
    hour: 7,
    minute: 0,
    sources: ["hackernews", "reddit", "arxiv", "github", "web"],
    mode: "scraping",
    query: "",
  });
  const [digestSaved, setDigestSaved] = useState(false);
  const [testingSend, setTestingSend] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [digestHistory, setDigestHistory] = useState([]);

  // Veille auto state
  const [veille, setVeille] = useState({
    enabled: false,
    hour: 8,
    minute: 0,
    sources: ["hackernews", "reddit", "arxiv", "github", "web"],
    mode: "scraping",
    query: "",
    max_results: 50,
  });
  const [veilleSaved, setVeilleSaved] = useState(false);
  const [runningVeille, setRunningVeille] = useState(false);
  const [runResult, setRunResult] = useState(null);

  useEffect(() => {
    api.get(`${API}/settings`).then(res => {
      setSettings(prev => ({
        ...prev,
        ...res.data,
        api_keys: { ...prev.api_keys, ...res.data.api_keys },
      }));
    }).catch(() => {}).finally(() => setLoading(false));

    api.get(`${API}/digest/config`).then(res => {
      setDigest(prev => ({ ...prev, ...res.data }));
    }).catch(() => {});

    api.get(`${API}/digest/history`).then(res => {
      setDigestHistory(res.data || []);
    }).catch(() => {});

    api.get(`${API}/veille/config`).then(res => {
      setVeille(prev => ({ ...prev, ...res.data }));
    }).catch(() => {});
  }, []);

  const updateKey = (key, value) => {
    setSettings(prev => ({
      ...prev,
      api_keys: { ...prev.api_keys, [key]: value }
    }));
  };

  const toggleSource = (sourceId) => {
    setSettings(prev => {
      const sources = prev.default_sources.includes(sourceId)
        ? prev.default_sources.filter(s => s !== sourceId)
        : [...prev.default_sources, sourceId];
      return { ...prev, default_sources: sources };
    });
  };

  const toggleDigestSource = (sourceId) => {
    setDigest(prev => {
      const sources = prev.sources.includes(sourceId)
        ? prev.sources.filter(s => s !== sourceId)
        : [...prev.sources, sourceId];
      return { ...prev, sources };
    });
  };

  const toggleVeilleSource = (sourceId) => {
    setVeille(prev => {
      const sources = prev.sources.includes(sourceId)
        ? prev.sources.filter(s => s !== sourceId)
        : [...prev.sources, sourceId];
      return { ...prev, sources };
    });
  };

  const handleSaveVeille = async () => {
    try {
      await api.put(`${API}/veille/config`, veille);
      setVeilleSaved(true);
      setTimeout(() => setVeilleSaved(false), 3000);
    } catch (e) { console.error("Veille save error:", e); }
  };

  const handleRunVeille = async () => {
    setRunningVeille(true);
    setRunResult(null);
    try {
      const res = await api.post(`${API}/veille/run`);
      setRunResult(res.data.success
        ? { ok: true, msg: `Veille terminée — ${res.data.count} articles collectés` }
        : { ok: false, msg: "Erreur lors de la veille" }
      );
    } catch (e) {
      setRunResult({ ok: false, msg: "Erreur lors du lancement" });
    } finally {
      setRunningVeille(false);
    }
  };

  const handleSave = async () => {
    try {
      await api.put(`${API}/settings`, settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      console.error("Save error:", e);
    }
  };

  const handleSaveDigest = async () => {
    try {
      await api.put(`${API}/digest/config`, digest);
      setDigestSaved(true);
      setTimeout(() => setDigestSaved(false), 3000);
    } catch (e) {
      console.error("Digest save error:", e);
    }
  };

  const handleTestDigest = async () => {
    setTestingSend(true);
    setTestResult(null);
    // Save config first
    await api.put(`${API}/digest/config`, { ...digest, enabled: true });
    try {
      const res = await api.post(`${API}/digest/test`);
      setTestResult(res.data.success
        ? { ok: true, msg: `Email envoyé avec succès à ${digest.email} !` }
        : { ok: false, msg: res.data.error || "Échec de l'envoi" }
      );
      // Refresh history
      const hist = await api.get(`${API}/digest/history`);
      setDigestHistory(hist.data || []);
    } catch (e) {
      setTestResult({ ok: false, msg: "Erreur lors de l'envoi du test" });
    } finally {
      setTestingSend(false);
    }
  };

  if (loading) return (
    <div className="p-8 flex items-center justify-center min-h-[400px]">
      <div className="text-zinc-500 text-sm">Chargement...</div>
    </div>
  );

  const selectedProvider = AI_PROVIDERS.find(p => p.id === settings.ai_provider);

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-50 mb-1 flex items-center gap-3">
          <SettingsIcon size={28} className="text-yellow-400" />
          Paramètres
        </h1>
        <p className="text-sm text-zinc-500">Configurez vos clés API et préférences</p>
      </div>

      <div className="space-y-6">
        {/* IA Section */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 mb-1">
            <Bot size={16} className="text-cyan-300" />
            <h2 className="text-base font-semibold text-zinc-100">Intelligence Artificielle</h2>
          </div>

          {/* Universal key info */}
          <div className="bg-cyan-950/20 border border-cyan-500/20 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <CheckCircle size={14} className="text-cyan-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-medium text-cyan-300">Clé universelle active</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Une clé IA universelle est déjà configurée. Vous pouvez utiliser vos propres clés ci-dessous pour remplacer la clé par défaut.
                </p>
              </div>
            </div>
          </div>

          {/* Provider selection */}
          <div>
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2 block">
              Fournisseur IA
            </label>
            <div className="grid grid-cols-3 gap-2">
              {AI_PROVIDERS.map(p => (
                <button
                  key={p.id}
                  onClick={() => setSettings(prev => ({ ...prev, ai_provider: p.id, ai_model: p.models[0] }))}
                  data-testid={`ai-provider-${p.id}`}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all ${
                    settings.ai_provider === p.id
                      ? "bg-cyan-600/20 border-cyan-500/40 text-cyan-200"
                      : "border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Model selection */}
          {selectedProvider && (
            <div>
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2 block">
                Modèle
              </label>
              <select
                value={settings.ai_model}
                onChange={(e) => setSettings(prev => ({ ...prev, ai_model: e.target.value }))}
                data-testid="ai-model-select"
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-cyan-500/60"
              >
                {selectedProvider.models.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          )}

          {/* Provider-specific key */}
          <div>
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2 block">
              Clé {selectedProvider?.name || "IA"} (optionnelle)
            </label>
            <PasswordInput
              value={settings.api_keys[settings.ai_provider] || ""}
              onChange={(e) => updateKey(settings.ai_provider, e.target.value)}
              placeholder="sk-... (laissez vide pour utiliser la clé universelle)"
              testId="ai-key-input"
            />
          </div>
        </div>

        {/* API Keys */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Key size={16} className="text-cyan-300" />
            <h2 className="text-base font-semibold text-zinc-100">Clés API</h2>
          </div>

          <div>
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2 block">
              Perplexity API (mode API)
            </label>
            <PasswordInput
              value={settings.api_keys.perplexity || ""}
              onChange={(e) => updateKey("perplexity", e.target.value)}
              placeholder="pplx-..."
              testId="perplexity-key-input"
            />
            <p className="text-xs text-zinc-600 mt-1">Requis pour le mode "API". Abonnement Perplexity → API Keys</p>
          </div>

          <div>
            <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2 block">
              YouTube Data API v3
            </label>
            <PasswordInput
              value={settings.api_keys.youtube || ""}
              onChange={(e) => updateKey("youtube", e.target.value)}
              placeholder="AIza..."
              testId="youtube-key-input"
            />
            <p className="text-xs text-zinc-600 mt-1">Google Cloud Console → APIs → YouTube Data API v3 (gratuit)</p>
          </div>
        </div>

        {/* Default Sources */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Globe size={16} className="text-cyan-300" />
            <h2 className="text-base font-semibold text-zinc-100">Sources par défaut</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_SOURCES.map(({ id, name }) => (
              <button
                key={id}
                onClick={() => toggleSource(id)}
                data-testid={`default-source-${id}`}
                className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-all ${
                  settings.default_sources.includes(id)
                    ? "bg-cyan-600/20 border-cyan-500/30 text-cyan-200"
                    : "border-zinc-700 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {/* Default Mode */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-zinc-100">Mode par défaut</h2>
          <div className="flex gap-2">
            {["scraping", "api", "both"].map(m => (
              <button
                key={m}
                onClick={() => setSettings(prev => ({ ...prev, default_mode: m }))}
                data-testid={`default-mode-${m}`}
                className={`px-4 py-2 text-xs font-medium rounded-lg border transition-all ${
                  settings.default_mode === m
                    ? "bg-cyan-600/20 border-cyan-500/30 text-cyan-200"
                    : "border-zinc-700 text-zinc-500 hover:border-zinc-600"
                }`}
              >
                {m === "scraping" ? "Scraping" : m === "api" ? "API" : "Les deux"}
              </button>
            ))}
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          data-testid="save-settings-button"
          className="w-full bg-cyan-700 hover:bg-cyan-600 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 text-sm"
        >
          {saved ? (<><CheckCircle size={16} />Paramètres sauvegardés !</>) : (<><Save size={16} />Sauvegarder les paramètres</>)}
        </button>

        {/* ─── DIGEST EMAIL SECTION ─── */}
        <div className="border-t border-zinc-800 pt-6">
          <div className="flex items-center gap-2 mb-6">
            <Mail size={20} className="text-cyan-300" />
            <h2 className="text-xl font-bold text-zinc-50">Digest Email Automatique</h2>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-5">
            {/* Enable toggle */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-zinc-100">Activer le digest quotidien</p>
                <p className="text-xs text-zinc-500 mt-0.5">Envoie automatiquement un résumé IA par email chaque jour</p>
              </div>
              <button
                onClick={() => setDigest(prev => ({ ...prev, enabled: !prev.enabled }))}
                data-testid="digest-toggle"
                className="transition-colors"
              >
                {digest.enabled
                  ? <ToggleRight size={32} className="text-yellow-400" />
                  : <ToggleLeft size={32} className="text-zinc-600" />}
              </button>
            </div>

            {/* Email */}
            <div>
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2 block">Email destinataire</label>
              <input
                type="email"
                value={digest.email}
                onChange={e => setDigest(prev => ({ ...prev, email: e.target.value }))}
                data-testid="digest-email-input"
                placeholder="ton@email.com"
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/60"
              />
            </div>

            {/* Schedule */}
            <div>
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2 block flex items-center gap-2">
                <Clock size={12} /> Heure d'envoi (fuseau Europe/Paris)
              </label>
              <div className="flex items-center gap-3">
                <select
                  value={digest.hour}
                  onChange={e => setDigest(prev => ({ ...prev, hour: parseInt(e.target.value) }))}
                  data-testid="digest-hour"
                  className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-cyan-500/60"
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <option key={i} value={i}>{String(i).padStart(2, "0")}h</option>
                  ))}
                </select>
                <span className="text-zinc-600 text-sm">:</span>
                <select
                  value={digest.minute}
                  onChange={e => setDigest(prev => ({ ...prev, minute: parseInt(e.target.value) }))}
                  data-testid="digest-minute"
                  className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-cyan-500/60"
                >
                  {[0, 15, 30, 45].map(m => (
                    <option key={m} value={m}>{String(m).padStart(2, "0")}min</option>
                  ))}
                </select>
                <span className="text-xs text-zinc-500">Tous les jours</span>
              </div>
            </div>

            {/* Digest query */}
            <div>
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2 block">Sujet de veille (optionnel)</label>
              <input
                type="text"
                value={digest.query}
                onChange={e => setDigest(prev => ({ ...prev, query: e.target.value }))}
                data-testid="digest-query"
                placeholder="Ex: Claude Code, MCP agents..."
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/60"
              />
            </div>

            {/* Digest sources */}
            <div>
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2 block">Sources du digest</label>
              <div className="flex flex-wrap gap-2">
                {ALL_SOURCES.map(({ id, name }) => (
                  <button key={id} onClick={() => toggleDigestSource(id)}
                    data-testid={`digest-source-${id}`}
                    className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-all ${
                      digest.sources.includes(id)
                        ? "bg-cyan-600/20 border-cyan-500/30 text-cyan-200"
                        : "border-zinc-700 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300"
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            {/* Test result */}
            {testResult && (
              <div className={`p-3 rounded-lg text-sm flex items-center gap-2 ${testResult.ok ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "bg-red-500/10 border border-red-500/20 text-red-400"}`}>
                <CheckCircle size={14} />
                {testResult.msg}
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3">
              <button onClick={handleSaveDigest} data-testid="save-digest-button"
                className="flex-1 bg-cyan-700 hover:bg-cyan-600 text-white font-semibold py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 text-sm">
                {digestSaved ? (<><CheckCircle size={15} />Sauvegardé !</>) : (<><Save size={15} />Sauvegarder</>)}
              </button>
              <button onClick={handleTestDigest} disabled={testingSend || !digest.email}
                data-testid="test-digest-button"
                className="flex items-center gap-2 px-4 py-2.5 bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-xl hover:border-zinc-600 transition-all text-sm disabled:opacity-50">
                {testingSend ? <><FlaskConical size={15} className="animate-spin" />Envoi...</> : <><Send size={15} />Tester maintenant</>}
              </button>
            </div>
          </div>

          {/* Digest history */}
          {digestHistory.length > 0 && (
            <div className="mt-4 bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <History size={14} className="text-zinc-400" />
                <p className="text-xs font-mono uppercase tracking-wider text-zinc-500">Historique des envois</p>
              </div>
              <div className="space-y-2">
                {digestHistory.slice(0, 5).map(h => (
                  <div key={h.id} className="flex items-center justify-between text-xs text-zinc-500">
                    <span>{new Date(h.sent_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                    <span>{h.article_count} articles</span>
                    <span className={h.success ? "text-emerald-400" : "text-red-400"}>{h.success ? "Envoyé" : "Échec"}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ─── VEILLE AUTOMATIQUE SECTION ─── */}
        <div className="border-t border-zinc-800 pt-6">
          <div className="flex items-center gap-2 mb-6">
            <RefreshCw size={20} className="text-cyan-300" />
            <h2 className="text-xl font-bold text-zinc-50">Veille Automatique</h2>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-5">
            {/* Enable toggle */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-zinc-100">Activer la veille quotidienne</p>
                <p className="text-xs text-zinc-500 mt-0.5">Scraping automatique chaque jour, résultats disponibles dans le dashboard</p>
              </div>
              <button
                onClick={() => setVeille(prev => ({ ...prev, enabled: !prev.enabled }))}
                className="transition-colors"
              >
                {veille.enabled
                  ? <ToggleRight size={32} className="text-yellow-400" />
                  : <ToggleLeft size={32} className="text-zinc-600" />}
              </button>
            </div>

            {/* Schedule */}
            <div>
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2 block">
                Heure de lancement (fuseau Europe/Paris)
              </label>
              <div className="flex items-center gap-3">
                <select
                  value={veille.hour}
                  onChange={e => setVeille(prev => ({ ...prev, hour: parseInt(e.target.value) }))}
                  className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-cyan-500/60"
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <option key={i} value={i}>{String(i).padStart(2, "0")}h</option>
                  ))}
                </select>
                <span className="text-zinc-600 text-sm">:</span>
                <select
                  value={veille.minute}
                  onChange={e => setVeille(prev => ({ ...prev, minute: parseInt(e.target.value) }))}
                  className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-cyan-500/60"
                >
                  {[0, 15, 30, 45].map(m => (
                    <option key={m} value={m}>{String(m).padStart(2, "0")}min</option>
                  ))}
                </select>
                <span className="text-xs text-zinc-500">Tous les jours</span>
              </div>
            </div>

            {/* Max results */}
            <div>
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2 block">
                Nombre max d'articles
              </label>
              <select
                value={veille.max_results}
                onChange={e => setVeille(prev => ({ ...prev, max_results: parseInt(e.target.value) }))}
                className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-cyan-500/60"
              >
                {[20, 30, 50, 75, 100].map(n => (
                  <option key={n} value={n}>{n} articles</option>
                ))}
              </select>
            </div>

            {/* Sources */}
            <div>
              <label className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2 block">Sources</label>
              <div className="flex flex-wrap gap-2">
                {ALL_SOURCES.map(({ id, name }) => (
                  <button key={id} onClick={() => toggleVeilleSource(id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-all ${
                      veille.sources.includes(id)
                        ? "bg-cyan-600/20 border-cyan-500/30 text-cyan-200"
                        : "border-zinc-700 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300"
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            {/* Run result feedback */}
            {runResult && (
              <div className={`p-3 rounded-lg text-sm flex items-center gap-2 ${runResult.ok ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "bg-red-500/10 border border-red-500/20 text-red-400"}`}>
                <CheckCircle size={14} />
                {runResult.msg}
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3">
              <button onClick={handleSaveVeille}
                className="flex-1 bg-cyan-700 hover:bg-cyan-600 text-white font-semibold py-2.5 px-4 rounded-xl transition-all flex items-center justify-center gap-2 text-sm">
                {veilleSaved ? (<><CheckCircle size={15} />Sauvegardé !</>) : (<><Save size={15} />Sauvegarder</>)}
              </button>
              <button onClick={handleRunVeille} disabled={runningVeille}
                className="flex items-center gap-2 px-4 py-2.5 bg-zinc-800 border border-zinc-700 text-zinc-200 rounded-xl hover:border-zinc-600 transition-all text-sm disabled:opacity-50">
                {runningVeille
                  ? <><RefreshCw size={15} className="animate-spin" />En cours...</>
                  : <><Play size={15} />Lancer maintenant</>}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
