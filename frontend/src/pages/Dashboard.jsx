import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Search, Sparkles, RefreshCw, X, Filter, TrendingUp, Zap,
  SquareTerminal, MessageSquare, FileText, Github, Youtube,
  Globe, Twitter, Rocket, Brain, Code, Plus, BookmarkCheck,
  List, LayoutGrid, ChevronDown, Download, Heart, Save,
  Bookmark, Trash2, ArrowUpDown, FileDown
} from "lucide-react";
import api from "../utils/api";
import jsPDF from "jspdf";
import NewsCard from "../components/NewsCard";
import { sanitizeHtml } from '../utils/sanitize';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
const ITEMS_PER_PAGE = 12;

const ALL_SOURCES = [
  { id: "hackernews", name: "Hacker News", icon: SquareTerminal, color: "text-yellow-400" },
  { id: "reddit", name: "Reddit", icon: MessageSquare, color: "text-red-400" },
  { id: "arxiv", name: "arXiv", icon: FileText, color: "text-rose-400" },
  { id: "github", name: "GitHub", icon: Github, color: "text-zinc-300" },
  { id: "youtube", name: "YouTube", icon: Youtube, color: "text-red-500" },
  { id: "web", name: "Web", icon: Globe, color: "text-blue-400" },
  { id: "yesweprompt", name: "Yes We Prompt", icon: Globe, color: "text-purple-400" },
  { id: "twitter", name: "Twitter/X", icon: Twitter, color: "text-sky-400" },
  { id: "anthropic", name: "Anthropic", icon: Brain, color: "text-cyan-300" },
  { id: "openai", name: "OpenAI", icon: Sparkles, color: "text-emerald-400" },
  { id: "huggingface", name: "HuggingFace", icon: Code, color: "text-yellow-400" },
  { id: "producthunt", name: "Product Hunt", icon: Rocket, color: "text-yellow-400" },
];

const DEFAULT_KEYWORDS = [
  "AI Agents", "Claude Code", "LangGraph", "MCP", "AutoGen",
  "CrewAI", "Multi-agent", "RAG", "Vibe coding", "Autonomous",
];

const MODES = [
  { id: "scraping", label: "Scraping" },
  { id: "api", label: "API" },
  { id: "both", label: "Les deux" },
];

const RELEVANCE_LABELS = { high: "Élevée", medium: "Moyenne", low: "Faible" };
const SOURCE_CONFIG = {
  hackernews: { color: "text-yellow-400", label: "Hacker News" },
  reddit: { color: "text-red-400", label: "Reddit" },
  arxiv: { color: "text-rose-400", label: "arXiv" },
  github: { color: "text-zinc-300", label: "GitHub" },
  youtube: { color: "text-red-500", label: "YouTube" },
  web: { color: "text-blue-400", label: "Web" },
  yesweprompt: { color: "text-purple-400", label: "Yes We Prompt" },
  twitter: { color: "text-sky-400", label: "Twitter/X" },
  anthropic: { color: "text-cyan-300", label: "Anthropic" },
  openai: { color: "text-emerald-400", label: "OpenAI" },
  huggingface: { color: "text-yellow-400", label: "HuggingFace" },
  producthunt: { color: "text-yellow-400", label: "Product Hunt" },
};

function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch { return ""; }
}

function SkeletonCard() {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-3">
      <div className="skeleton-shimmer h-3 w-24 rounded-full" />
      <div className="skeleton-shimmer h-5 w-full rounded" />
      <div className="skeleton-shimmer h-5 w-4/5 rounded" />
      <div className="skeleton-shimmer h-4 w-full rounded" />
      <div className="skeleton-shimmer h-4 w-3/4 rounded" />
      <div className="flex gap-2 mt-2">
        <div className="skeleton-shimmer h-5 w-16 rounded-full" />
        <div className="skeleton-shimmer h-5 w-16 rounded-full" />
      </div>
    </div>
  );
}

function NewsListItem({ item, isFavorite, onToggleFavorite }) {
  const src = SOURCE_CONFIG[item.source] || SOURCE_CONFIG.web;
  const title = item.title_fr || item.title;
  const REL_STYLES = {
    high: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    medium: "bg-cyan-500/10 text-cyan-300 border-cyan-500/20",
    low: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
  };
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-5 py-3.5 hover:border-zinc-700 transition-all flex items-center gap-4 group">
      <span className={`text-xs font-mono w-20 flex-shrink-0 ${src.color}`}>{src.label}</span>
      <div className="flex-1 min-w-0">
        <a href={item.url} target="_blank" rel="noopener noreferrer">
          <h3 className="text-sm font-medium text-zinc-100 group-hover:text-cyan-300 transition-colors line-clamp-1">{title}</h3>
        </a>
        {item.relevance_tag && <p className="text-xs text-zinc-600 mt-0.5 line-clamp-1">{item.relevance_tag}</p>}
      </div>
      <span className="text-xs text-zinc-600 font-mono flex-shrink-0 hidden lg:block">{formatDate(item.published_at)}</span>
      {item.relevance_level && (
        <span className={`text-xs px-2 py-0.5 rounded-full border flex-shrink-0 ${REL_STYLES[item.relevance_level] || ""}`}>
          {RELEVANCE_LABELS[item.relevance_level]}
        </span>
      )}
      <button
        onClick={() => onToggleFavorite(item)}
        data-testid={`list-favorite-${item.id}`}
        className={`flex-shrink-0 transition-colors ${isFavorite ? "text-rose-400" : "text-zinc-600 hover:text-rose-400"}`}
      >
        <Heart size={14} fill={isFavorite ? "currentColor" : "none"} />
      </button>
    </div>
  );
}

function Pagination({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 mt-8">
      <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1}
        className="px-4 py-2 text-xs bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-300 disabled:opacity-40 hover:bg-zinc-700 transition-colors">
        ← Précédent
      </button>
      <span className="text-xs text-zinc-500 font-mono">Page {currentPage} / {totalPages}</span>
      <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages}
        className="px-4 py-2 text-xs bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-300 disabled:opacity-40 hover:bg-zinc-700 transition-colors">
        Suivant →
      </button>
    </div>
  );
}

export default function Dashboard() {
  // Search config
  const [query, setQuery] = useState("");
  const [customKeywords, setCustomKeywords] = useState([]);
  const [selectedKeywords, setSelectedKeywords] = useState(DEFAULT_KEYWORDS.slice(0, 5));
  const [newKeyword, setNewKeyword] = useState("");
  const [showKeywordInput, setShowKeywordInput] = useState(false);
  const [selectedSources, setSelectedSources] = useState(["hackernews", "reddit", "arxiv", "github", "web"]);
  const [mode, setMode] = useState("scraping");

  // Saved searches
  const [savedSearches, setSavedSearches] = useState([]);
  const [showSavedPanel, setShowSavedPanel] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveSearchName, setSaveSearchName] = useState("");

  // Results
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [resultCount, setResultCount] = useState(null);

  // Filters
  const [sourceFilter, setSourceFilter] = useState("all");
  const [relevanceFilter, setRelevanceFilter] = useState("high");
  const [sortBy, setSortBy] = useState("date");
  const [viewMode, setViewMode] = useState("grid");
  const [currentPage, setCurrentPage] = useState(1);

  // AI
  const [globalSummary, setGlobalSummary] = useState("");
  const [isSummarizing, setIsSummarizing] = useState(false);

  // Favorites
  const [favoriteIds, setFavoriteIds] = useState(new Set());

  // Veille auto banner
  const [lastVeille, setLastVeille] = useState(null);

  // Load initial data
  useEffect(() => {
    api.get(`${API}/settings`).then(res => {
      if (res.data.default_sources) setSelectedSources(res.data.default_sources);
      if (res.data.default_mode) setMode(res.data.default_mode);
    }).catch(() => {});
    api.get(`${API}/keywords`).then(res => setCustomKeywords(res.data || [])).catch(() => {});
    api.get(`${API}/saved-searches`).then(res => setSavedSearches(res.data || [])).catch(() => {});
    api.get(`${API}/favorites`).then(res => {
      setFavoriteIds(new Set((res.data || []).map(f => f.item_id)));
    }).catch(() => {});
    api.get(`${API}/veille/latest`).then(res => {
      if (res.data.found) setLastVeille(res.data);
    }).catch(() => {});
  }, []);

  // ─── Keywords ─────────────────────────────────────────────────
  const toggleKeyword = (kw) => {
    setSelectedKeywords(prev => prev.includes(kw) ? prev.filter(k => k !== kw) : [...prev, kw]);
  };

  const addCustomKeyword = async () => {
    const kw = newKeyword.trim();
    if (!kw) return;
    try {
      const res = await api.post(`${API}/keywords`, { keyword: kw });
      setCustomKeywords(prev => [...prev, res.data]);
      setSelectedKeywords(prev => [...prev, kw]);
      setNewKeyword("");
      setShowKeywordInput(false);
    } catch (e) { console.error(e); }
  };

  const removeCustomKeyword = async (id, keyword) => {
    try {
      await api.delete(`${API}/keywords/${id}`);
      setCustomKeywords(prev => prev.filter(k => k.id !== id));
      setSelectedKeywords(prev => prev.filter(k => k !== keyword));
    } catch (e) { console.error(e); }
  };

  // ─── Saved Searches ───────────────────────────────────────────
  const handleSaveSearch = async () => {
    if (!saveSearchName.trim()) return;
    try {
      const res = await api.post(`${API}/saved-searches`, {
        name: saveSearchName.trim(), query, keywords: selectedKeywords,
        sources: selectedSources, mode,
      });
      setSavedSearches(prev => [res.data, ...prev]);
      setShowSaveModal(false);
      setSaveSearchName("");
    } catch (e) { console.error(e); }
  };

  const loadSavedSearch = (s) => {
    setQuery(s.query || "");
    if (s.keywords?.length) setSelectedKeywords(s.keywords);
    if (s.sources?.length) setSelectedSources(s.sources);
    if (s.mode) setMode(s.mode);
    setShowSavedPanel(false);
  };

  const deleteSavedSearch = async (id, e) => {
    e.stopPropagation();
    await api.delete(`${API}/saved-searches/${id}`);
    setSavedSearches(prev => prev.filter(s => s.id !== id));
  };

  // ─── Search ───────────────────────────────────────────────────
  const handleSearch = async () => {
    if (!selectedSources.length) return;
    setIsLoading(true);
    setResults([]);
    setGlobalSummary("");
    setResultCount(null);
    setSourceFilter("all");
    setRelevanceFilter("high");
    setCurrentPage(1);
    try {
      const res = await api.post(`${API}/search`, {
        query, keywords: selectedKeywords, sources: selectedSources,
        mode, translate: true, max_results: 60,
      });
      setResults(res.data.results || []);
      setResultCount(res.data.count);
    } catch (e) { console.error(e); }
    finally { setIsLoading(false); }
  };

  const handleGlobalSummary = async () => {
    if (!results.length) return;
    setIsSummarizing(true);
    try {
      const res = await api.post(`${API}/ai/summary`, {
        items: results, query: query || selectedKeywords.join(", "),
      });
      setGlobalSummary(res.data.summary);
    } catch (e) { setGlobalSummary("Erreur lors de la génération du résumé."); }
    finally { setIsSummarizing(false); }
  };

  // ─── Veille auto ──────────────────────────────────────────────
  const loadVeille = () => {
    if (!lastVeille?.items) return;
    setResults(lastVeille.items);
    setResultCount(lastVeille.result_count);
    setGlobalSummary("");
    setSourceFilter("all");
    setRelevanceFilter("high");
    setCurrentPage(1);
    setLastVeille(prev => ({ ...prev, loaded: true }));
  };

  // ─── Favorites ────────────────────────────────────────────────
  const toggleFavorite = useCallback(async (item) => {
    const alreadyFav = favoriteIds.has(item.id);
    if (alreadyFav) {
      // Find and delete
      try {
        const res = await api.get(`${API}/favorites`);
        const fav = (res.data || []).find(f => f.item_id === item.id);
        if (fav) {
          await api.delete(`${API}/favorites/${fav.id}`);
          setFavoriteIds(prev => { const next = new Set(prev); next.delete(item.id); return next; });
        }
      } catch (e) { console.error(e); }
    } else {
      try {
        await api.post(`${API}/favorites`, { item_id: item.id, item, note: "" });
        setFavoriteIds(prev => new Set([...prev, item.id]));
      } catch (e) { console.error(e); }
    }
  }, [favoriteIds]);

  // ─── Export CSV ───────────────────────────────────────────────
  const handleExport = () => {
    const headers = ["Titre", "Source", "Date", "URL", "Pertinence", "Tag", "Extrait"];
    const rows = filteredResults.map(item => [
      item.title_fr || item.title,
      item.source,
      item.published_at,
      item.url,
      item.relevance_level,
      item.relevance_tag,
      (item.excerpt_fr || item.excerpt || "").replace(/\n/g, " "),
    ]);
    const csv = [headers, ...rows]
      .map(r => r.map(v => `"${String(v || "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `veille-ia-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ─── Export PDF ───────────────────────────────────────────────
  const handleExportMarkdown = () => {
    const date = new Date().toISOString().slice(0, 10);
    const query = selectedKeywords.slice(0, 3).join(", ") || "Veille IA Agents";
    const lines = [
      `# Veille IA Agents — ${date}`,
      `> **Sujet :** ${query}  `,
      `> **Articles :** ${filteredResults.length} (filtre actif)`,
      "",
    ];
    filteredResults.forEach(item => {
      const title = item.title_fr || item.title;
      const excerpt = item.excerpt_fr || item.excerpt;
      const source = SOURCE_CONFIG[item.source]?.label || item.source;
      const rel = { high: "🔴 Élevée", medium: "🟡 Moyenne", low: "⚪ Faible" }[item.relevance_level] || "";
      lines.push(`## ${title}`);
      lines.push(`- **Source :** ${source}${item.published_at ? `  ·  ${formatDate(item.published_at)}` : ""}`);
      if (rel) lines.push(`- **Pertinence :** ${rel}`);
      lines.push(`- **Lien :** ${item.url}`);
      if (excerpt) lines.push(``, `> ${excerpt.replace(/\n/g, " ")}`);
      lines.push("", "---", "");
    });
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `veille-ia-${date}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF("p", "mm", "a4");
    const W = 210;
    const M = 15;
    const CW = W - 2 * M;
    const REL = { high: "Élevée", medium: "Moyenne", low: "Faible" };
    let y = 0;

    // ── En-tête ──
    doc.setFillColor(4, 14, 22);
    doc.rect(0, 0, W, 38, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(212, 168, 67);
    doc.text("LUMENIA WEB STUDIO", M, 11);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(19);
    doc.setTextColor(240, 248, 252);
    doc.text("Veille IA Agents", M, 25);
    const dateStr = new Date().toLocaleDateString("fr-FR", {
      weekday: "long", year: "numeric", month: "long", day: "numeric",
    });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(130, 185, 210);
    doc.text(dateStr, W - M, 25, { align: "right" });
    y = 47;

    // ── Bande info recherche ──
    doc.setFillColor(6, 22, 32);
    doc.rect(M, y - 4, CW, 14, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(103, 232, 249);
    const qText = (query || selectedKeywords.slice(0, 5).join(", ") || "Veille générale agents IA").slice(0, 70);
    doc.text(`Recherche : ${qText}`, M + 3, y + 3);
    doc.text(`${filteredResults.length} articles`, W - M - 3, y + 3, { align: "right" });
    y += 20;

    // ── Résumé IA ──
    if (globalSummary) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(212, 168, 67);
      doc.text("Résumé IA global", M, y);
      y += 6;
      const clean = globalSummary.replace(/\*\*(.*?)\*\*/g, "$1").replace(/<[^>]+>/g, "").slice(0, 1400);
      const lines = doc.splitTextToSize(clean, CW);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.setTextColor(180, 220, 232);
      const block = lines.slice(0, 18);
      doc.text(block, M, y);
      y += block.length * 4.5 + 5;
      doc.setDrawColor(34, 155, 180);
      doc.setLineWidth(0.25);
      doc.line(M, y, W - M, y);
      y += 8;
    }

    // ── Titre section articles ──
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(103, 232, 249);
    doc.text(`Articles (${filteredResults.length})`, M, y);
    y += 8;

    // ── Articles ──
    filteredResults.forEach((item, idx) => {
      const titleLines = doc.splitTextToSize(
        `${idx + 1}. ${item.title_fr || item.title || "Sans titre"}`,
        CW
      );
      const excerpt = (item.excerpt_fr || item.excerpt || "").slice(0, 360);
      const excerptLines = excerpt ? doc.splitTextToSize(excerpt, CW - 6) : [];
      const excerptSlice = excerptLines.slice(0, 4);
      const blockH = titleLines.length * 4.8 + excerptSlice.length * 4.2 + 18;

      if (y + blockH > 275) {
        doc.addPage();
        y = 20;
      }

      // Titre article
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(215, 238, 248);
      doc.text(titleLines, M, y);
      y += titleLines.length * 4.8;

      // Métadonnées
      const src = SOURCE_CONFIG[item.source]?.label || item.source;
      const date = item.published_at
        ? new Date(item.published_at).toLocaleDateString("fr-FR")
        : "";
      const rel = REL[item.relevance_level] || "";
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(item.relevance_level === "high" ? 212 : 103, item.relevance_level === "high" ? 168 : 200, item.relevance_level === "high" ? 67 : 220);
      doc.text([src, date, rel].filter(Boolean).join("  ·  "), M + 3, y);
      y += 5;

      // Extrait
      if (excerptSlice.length > 0) {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(8.5);
        doc.setTextColor(155, 195, 212);
        doc.text(excerptSlice, M + 3, y);
        y += excerptSlice.length * 4.2 + 2;
      }

      // URL
      if (item.url) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(34, 168, 200);
        doc.text(item.url.slice(0, 90), M + 3, y);
        y += 4.5;
      }

      // Séparateur
      doc.setDrawColor(18, 55, 75);
      doc.setLineWidth(0.18);
      doc.line(M, y + 1.5, W - M, y + 1.5);
      y += 7;
    });

    // ── Pied de page ──
    const total = doc.internal.getNumberOfPages();
    for (let p = 1; p <= total; p++) {
      doc.setPage(p);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(70, 110, 130);
      doc.text("Lumenia Web Studio — Veille IA Agents", M, 292);
      doc.text(`Page ${p} / ${total}`, W - M, 292, { align: "right" });
    }

    doc.save(`veille-ia-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  // ─── Filters & Sort ───────────────────────────────────────────
  const filteredResults = useMemo(() => {
    let filtered = results
      .filter(r => sourceFilter === "all" || r.source === sourceFilter)
      .filter(r => relevanceFilter === "all" || r.relevance_level === relevanceFilter);
    if (sortBy === "date") filtered.sort((a, b) => (b.published_at || "").localeCompare(a.published_at || ""));
    else if (sortBy === "relevance") {
      const ord = { high: 3, medium: 2, low: 1 };
      filtered.sort((a, b) => (ord[b.relevance_level] || 0) - (ord[a.relevance_level] || 0));
    } else if (sortBy === "source") filtered.sort((a, b) => a.source.localeCompare(b.source));
    return filtered;
  }, [results, sourceFilter, relevanceFilter, sortBy]);

  const totalPages = Math.ceil(filteredResults.length / ITEMS_PER_PAGE);
  const paginatedResults = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredResults.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredResults, currentPage]);

  const sourceCounts = useMemo(() => results.reduce((acc, r) => {
    acc[r.source] = (acc[r.source] || 0) + 1; return acc;
  }, {}), [results]);

  const stats = useMemo(() => {
    if (!results.length) return null;
    const high = results.filter(r => r.relevance_level === "high").length;
    const medium = results.filter(r => r.relevance_level === "medium").length;
    const low = results.filter(r => r.relevance_level === "low").length;
    const topSource = Object.entries(sourceCounts).sort((a, b) => b[1] - a[1])[0];
    return { total: results.length, high, medium, low, topSource };
  }, [results, sourceCounts]);

  const allKeywords = [...DEFAULT_KEYWORDS, ...customKeywords.map(k => k.keyword)];

  return (
    <div className="p-8 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <p className="text-xs font-mono tracking-[0.2em] uppercase mb-1" style={{ color: "rgba(212, 168, 67, 0.55)" }}>Lumenia Web Studio</p>
          <h1 className="text-3xl font-bold tracking-tight mb-1 gradient-title">Veille IA Agents</h1>
          <p className="text-sm text-zinc-500">Récupérez les dernières actualités sur les agents IA et l'automatisation</p>
        </div>
        {savedSearches.length > 0 && (
          <button onClick={() => setShowSavedPanel(!showSavedPanel)}
            data-testid="show-saved-searches"
            className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-400 bg-zinc-900 border border-zinc-800 rounded-lg hover:border-zinc-700 hover:text-zinc-200 transition-all">
            <Bookmark size={13} /> {savedSearches.length} sauvegarde{savedSearches.length > 1 ? "s" : ""}
            <ChevronDown size={12} className={`transition-transform ${showSavedPanel ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>

      {/* Veille Auto Banner */}
      {lastVeille && !lastVeille.loaded && (
        <div className="mb-4 flex items-center justify-between bg-yellow-500/5 border border-yellow-500/20 rounded-xl px-4 py-3">
          <div className="flex items-center gap-3">
            <RefreshCw size={14} className="text-yellow-400 flex-shrink-0" />
            <div>
              <span className="text-xs font-semibold text-yellow-300">Veille automatique disponible</span>
              <span className="text-xs text-zinc-500 ml-2">
                {formatDate(lastVeille.timestamp)} · {lastVeille.result_count} articles
                {lastVeille.items?.filter(i => i.relevance_level === "high").length > 0 && (
                  <span className="ml-1 text-yellow-400 font-medium">
                    · {lastVeille.items.filter(i => i.relevance_level === "high").length} high
                  </span>
                )}
              </span>
            </div>
          </div>
          <button
            onClick={loadVeille}
            className="text-xs font-semibold text-yellow-300 bg-yellow-500/10 border border-yellow-500/20 px-3 py-1.5 rounded-lg hover:bg-yellow-500/20 transition-all"
          >
            Charger →
          </button>
        </div>
      )}

      {/* Stats Bar */}
      {stats && (
        <div className="mb-4 flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs">
            <TrendingUp size={13} className="text-zinc-400" />
            <span className="text-zinc-300 font-semibold">{stats.total}</span>
            <span className="text-zinc-600">articles</span>
          </div>
          <div
            onClick={() => { setRelevanceFilter("high"); setCurrentPage(1); }}
            className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs cursor-pointer hover:border-yellow-500/40 transition-all group"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 flex-shrink-0" />
            <span className="text-yellow-300 font-semibold group-hover:text-yellow-200">{stats.high}</span>
            <span className="text-zinc-600">high</span>
          </div>
          <div
            onClick={() => { setRelevanceFilter("medium"); setCurrentPage(1); }}
            className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs cursor-pointer hover:border-cyan-500/40 transition-all group"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 flex-shrink-0" />
            <span className="text-cyan-300 font-semibold group-hover:text-cyan-200">{stats.medium}</span>
            <span className="text-zinc-600">medium</span>
          </div>
          <div
            onClick={() => { setRelevanceFilter("low"); setCurrentPage(1); }}
            className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs cursor-pointer hover:border-zinc-500/40 transition-all group"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 flex-shrink-0" />
            <span className="text-zinc-400 font-semibold group-hover:text-zinc-300">{stats.low}</span>
            <span className="text-zinc-600">low</span>
          </div>
          {stats.topSource && (
            <div
              onClick={() => { setSourceFilter(stats.topSource[0]); setCurrentPage(1); }}
              className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs cursor-pointer hover:border-zinc-600 transition-all ml-auto"
            >
              <Zap size={12} className="text-zinc-500" />
              <span className="text-zinc-500">Top source :</span>
              <span className="text-zinc-300 font-semibold capitalize">{SOURCE_CONFIG[stats.topSource[0]]?.label || stats.topSource[0]}</span>
              <span className="text-zinc-600">({stats.topSource[1]})</span>
            </div>
          )}
        </div>
      )}

      {/* Saved Searches Panel */}
      {showSavedPanel && (
        <div className="mb-4 bg-zinc-900 border border-zinc-800 rounded-xl p-4" data-testid="saved-searches-panel">
          <p className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-3">Recherches sauvegardées</p>
          <div className="flex flex-wrap gap-2">
            {savedSearches.map(s => (
              <button key={s.id} onClick={() => loadSavedSearch(s)}
                data-testid={`load-saved-search-${s.id}`}
                className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs rounded-lg hover:border-cyan-500/40 hover:text-cyan-200 transition-all">
                <BookmarkCheck size={12} className="text-cyan-300" />
                {s.name}
                <span onClick={(e) => deleteSavedSearch(s.id, e)} className="text-zinc-600 hover:text-red-400 transition-colors ml-1">
                  <X size={11} />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search Section */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mb-6 space-y-5">
        {/* Search input */}
        <div className="relative">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input data-testid="search-input" type="text" value={query}
            onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && handleSearch()}
            placeholder="Rechercher des agents IA, frameworks, outils..."
            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl pl-11 pr-4 py-3 text-sm text-zinc-50 placeholder:text-zinc-500 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/25 transition-all" />
        </div>

        {/* Keywords */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-mono uppercase tracking-wider text-zinc-500">Mots-clés actifs</p>
            <button onClick={() => setShowKeywordInput(!showKeywordInput)} data-testid="add-keyword-btn"
              className="flex items-center gap-1 text-xs text-cyan-300 hover:text-cyan-200 transition-colors">
              <Plus size={12} /> Ajouter
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {DEFAULT_KEYWORDS.map(kw => (
              <button key={kw} onClick={() => toggleKeyword(kw)} data-testid={`keyword-chip-${kw.replace(/\s/g, "-")}`}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-200 ${
                  selectedKeywords.includes(kw) ? "border-yellow-500/35 text-yellow-300" : "bg-transparent border-zinc-700 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300"}`}
                  style={selectedKeywords.includes(kw) ? { background: "rgba(212,168,67,0.12)" } : {}}>
                {kw}
              </button>
            ))}
            {customKeywords.map(ck => (
              <div key={ck.id} className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-full border transition-all duration-200 ${
                selectedKeywords.includes(ck.keyword) ? "bg-purple-600/20 border-purple-500/50 text-purple-300" : "bg-transparent border-zinc-700 text-zinc-400"}`}>
                <button onClick={() => toggleKeyword(ck.keyword)}>{ck.keyword}</button>
                <button onClick={() => removeCustomKeyword(ck.id, ck.keyword)} data-testid={`remove-keyword-${ck.id}`}
                  className="text-zinc-600 hover:text-red-400 transition-colors ml-1">
                  <X size={10} />
                </button>
              </div>
            ))}
            {showKeywordInput && (
              <div className="flex items-center gap-1">
                <input autoFocus value={newKeyword} onChange={e => setNewKeyword(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") addCustomKeyword(); if (e.key === "Escape") setShowKeywordInput(false); }}
                  data-testid="new-keyword-input"
                  placeholder="Nouveau mot-clé..."
                  className="text-xs px-3 py-1.5 bg-zinc-800 border border-cyan-500/40 rounded-full text-zinc-200 placeholder:text-zinc-600 focus:outline-none w-36" />
                <button onClick={addCustomKeyword} className="text-cyan-300 hover:text-cyan-200"><Plus size={14} /></button>
              </div>
            )}
          </div>
        </div>

        {/* Mode */}
        <div className="flex items-center gap-4">
          <p className="text-xs font-mono uppercase tracking-wider text-zinc-500 flex-shrink-0">Mode</p>
          <div className="bg-zinc-800 p-1 rounded-lg inline-flex gap-1" data-testid="mode-selector">
            {MODES.map(({ id, label }) => (
              <button key={id} onClick={() => setMode(id)} data-testid={`mode-${id}`}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200 ${mode === id
                  ? "text-yellow-300 shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"}`}
                style={mode === id ? { background: "rgba(212,168,67,0.15)", border: "1px solid rgba(212,168,67,0.32)" } : {}}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Sources */}
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-zinc-500 mb-2">Sources</p>
          <div className="flex flex-wrap gap-2">
            {ALL_SOURCES.map(({ id, name, icon: Icon, color }) => {
              const active = selectedSources.includes(id);
              return (
                <button key={id} onClick={() => setSelectedSources(prev => active ? prev.filter(s => s !== id) : [...prev, id])}
                  data-testid={`source-toggle-${id}`}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 ${
                    active ? "bg-zinc-800 border-zinc-600 text-zinc-100" : "bg-transparent border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300"}`}>
                  <Icon size={12} className={active ? color : "text-zinc-600"} />{name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3">
          <button onClick={handleSearch} disabled={isLoading || !selectedSources.length}
            data-testid="fetch-news-button"
            className="flex-1 bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-600/50 text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center justify-center gap-2 text-sm">
            {isLoading ? <><RefreshCw size={16} className="animate-spin" />Collecte en cours...</> : <><Zap size={16} />Lancer la veille</>}
          </button>
          {(query || selectedKeywords.length > 0) && (
            <button onClick={() => setShowSaveModal(true)} data-testid="save-search-btn"
              className="px-4 py-3 bg-zinc-800 border border-zinc-700 text-zinc-300 hover:border-zinc-600 hover:text-zinc-100 rounded-xl transition-all flex items-center gap-2 text-sm">
              <Save size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Save Search Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center" onClick={() => setShowSaveModal(false)}>
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 w-80 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-base font-semibold text-zinc-100 mb-4 flex items-center gap-2"><Bookmark size={16} className="text-cyan-300" /> Sauvegarder la recherche</h3>
            <input autoFocus value={saveSearchName} onChange={e => setSaveSearchName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSaveSearch()}
              data-testid="save-search-name-input"
              placeholder="Nom de la recherche..."
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-cyan-500/60 mb-4" />
            <div className="flex gap-2">
              <button onClick={() => setShowSaveModal(false)} className="flex-1 py-2 text-sm text-zinc-400 bg-zinc-800 rounded-lg hover:bg-zinc-700 transition-colors">Annuler</button>
              <button onClick={handleSaveSearch} data-testid="confirm-save-search" className="flex-1 py-2 text-sm text-white bg-cyan-700 rounded-lg hover:bg-cyan-600 transition-colors">Sauvegarder</button>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {(results.length > 0 || isLoading) && (
        <div>
          {!isLoading && results.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 mb-5">
              <div className="flex items-center gap-2">
                <TrendingUp size={15} className="text-yellow-400" />
                <span className="text-sm font-semibold text-zinc-200">{filteredResults.length} / {resultCount} articles</span>
              </div>
              <div className="flex-1" />
              {/* Filters */}
              <select value={sourceFilter} onChange={e => { setSourceFilter(e.target.value); setCurrentPage(1); }}
                data-testid="source-filter"
                className="bg-zinc-800 border border-zinc-700 text-xs text-zinc-300 rounded-lg px-2 py-1.5 focus:outline-none focus:border-cyan-500/60">
                <option value="all">Toutes les sources</option>
                {Object.keys(sourceCounts).map(src => (
                  <option key={src} value={src}>{SOURCE_CONFIG[src]?.label || src} ({sourceCounts[src]})</option>
                ))}
              </select>
              <select value={relevanceFilter} onChange={e => { setRelevanceFilter(e.target.value); setCurrentPage(1); }}
                data-testid="relevance-filter"
                className="bg-zinc-800 border border-zinc-700 text-xs text-zinc-300 rounded-lg px-2 py-1.5 focus:outline-none focus:border-cyan-500/60">
                <option value="all">Toute pertinence</option>
                <option value="high">Élevée</option>
                <option value="medium">Moyenne</option>
                <option value="low">Faible</option>
              </select>
              <select value={sortBy} onChange={e => setSortBy(e.target.value)}
                data-testid="sort-by"
                className="bg-zinc-800 border border-zinc-700 text-xs text-zinc-300 rounded-lg px-2 py-1.5 focus:outline-none focus:border-cyan-500/60">
                <option value="date">Trier : Date</option>
                <option value="relevance">Trier : Pertinence</option>
                <option value="source">Trier : Source</option>
              </select>
              {/* View toggle */}
              <div className="bg-zinc-800 border border-zinc-700 rounded-lg flex overflow-hidden">
                <button onClick={() => setViewMode("grid")} data-testid="view-grid"
                  className={`p-1.5 transition-colors ${viewMode === "grid" ? "bg-zinc-700 text-zinc-100" : "text-zinc-500 hover:text-zinc-300"}`}>
                  <LayoutGrid size={14} />
                </button>
                <button onClick={() => setViewMode("list")} data-testid="view-list"
                  className={`p-1.5 transition-colors ${viewMode === "list" ? "bg-zinc-700 text-zinc-100" : "text-zinc-500 hover:text-zinc-300"}`}>
                  <List size={14} />
                </button>
              </div>
              <button onClick={handleExport} data-testid="export-csv-btn"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-zinc-800 border border-zinc-700 text-zinc-300 rounded-lg hover:border-zinc-600 hover:text-zinc-100 transition-all">
                <Download size={13} /> CSV
              </button>
              <button onClick={handleExportMarkdown} data-testid="export-md-btn"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-zinc-800 border border-zinc-700 text-zinc-300 rounded-lg hover:border-zinc-600 hover:text-zinc-100 transition-all">
                <FileDown size={13} /> MD
              </button>
              <button onClick={handleExportPDF} data-testid="export-pdf-btn"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-all"
                style={{ background: "rgba(212,168,67,0.10)", border: "1px solid rgba(212,168,67,0.28)", color: "#d4a843" }}
                onMouseEnter={e => { e.currentTarget.style.background = "rgba(212,168,67,0.18)"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "rgba(212,168,67,0.10)"; }}
              >
                <FileDown size={13} /> PDF
              </button>
              <button onClick={handleGlobalSummary} disabled={isSummarizing} data-testid="global-summary-button"
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-all disabled:opacity-50"
                style={{ background: "rgba(212,168,67,0.10)", border: "1px solid rgba(212,168,67,0.28)", color: "#d4a843" }}
                onMouseEnter={e => { e.currentTarget.style.background = "rgba(212,168,67,0.18)"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "rgba(212,168,67,0.10)"; }}>
                <Sparkles size={12} className={isSummarizing ? "animate-spin" : ""} />
                {isSummarizing ? "En cours..." : "Résumé IA"}
              </button>
            </div>
          )}

          {/* Global Summary */}
          {globalSummary && (
            <div className="mb-6 bg-cyan-950/20 border border-cyan-500/20 rounded-xl p-6 relative overflow-hidden" data-testid="global-summary-panel">
              <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-cyan-700/60 to-cyan-300" />
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-mono tracking-wider uppercase text-cyan-400 flex items-center gap-2">
                  <Sparkles size={13} /> Résumé global de la veille
                </p>
                <button onClick={() => setGlobalSummary("")} className="text-zinc-500 hover:text-zinc-300 transition-colors"><X size={14} /></button>
              </div>
              <div className="text-sm text-zinc-300 leading-relaxed ai-prose whitespace-pre-wrap"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(globalSummary) }} />
            </div>
          )}

          {/* News Grid or List */}
          {isLoading ? (
            <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" : "flex flex-col gap-2"}>
              {Array(9).fill(0).map((_, i) => viewMode === "grid" ? <SkeletonCard key={i} /> : <div key={i} className="skeleton-shimmer h-14 rounded-xl" />)}
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedResults.map((item, i) => (
                <NewsCard key={item.id} item={item} index={i}
                  isFavorite={favoriteIds.has(item.id)} onToggleFavorite={toggleFavorite} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {paginatedResults.map(item => (
                <NewsListItem key={item.id} item={item}
                  isFavorite={favoriteIds.has(item.id)} onToggleFavorite={toggleFavorite} />
              ))}
            </div>
          )}

          {!isLoading && paginatedResults.length === 0 && (
            <div className="text-center py-16 text-zinc-500">
              <p className="text-sm">Aucun résultat pour ces filtres.</p>
            </div>
          )}

          <Pagination currentPage={currentPage} totalPages={totalPages}
            onPageChange={p => { setCurrentPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
        </div>
      )}

      {/* Empty state */}
      {results.length === 0 && !isLoading && (
        <div className="text-center py-20 text-zinc-600">
          <Zap size={40} className="mx-auto mb-4 opacity-20" />
          <p className="text-base font-medium text-zinc-500 mb-2">Prêt à lancer la veille</p>
          <p className="text-sm">Sélectionnez vos sources et cliquez sur "Lancer la veille"</p>
        </div>
      )}
    </div>
  );
}
