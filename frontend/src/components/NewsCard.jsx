import { useState } from "react";
import { sanitizeHtml } from '../utils/sanitize';
import {
  ExternalLink, Sparkles, SquareTerminal, MessageSquare, FileText,
  Github, Youtube, Globe, Twitter, Rocket, Brain, Code, Zap, Heart
} from "lucide-react";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SOURCE_CONFIG = {
  hackernews: { icon: SquareTerminal, color: "text-yellow-400", label: "Hacker News" },
  reddit: { icon: MessageSquare, color: "text-red-400", label: "Reddit" },
  arxiv: { icon: FileText, color: "text-rose-400", label: "arXiv" },
  github: { icon: Github, color: "text-zinc-300", label: "GitHub" },
  youtube: { icon: Youtube, color: "text-red-500", label: "YouTube" },
  web: { icon: Globe, color: "text-blue-400", label: "Web" },
  yesweprompt: { icon: Globe, color: "text-purple-400", label: "Yes We Prompt" },
  twitter: { icon: Twitter, color: "text-sky-400", label: "Twitter/X" },
  anthropic: { icon: Brain, color: "text-cyan-300", label: "Anthropic" },
  openai: { icon: Sparkles, color: "text-emerald-400", label: "OpenAI" },
  huggingface: { icon: Code, color: "text-yellow-400", label: "HuggingFace" },
  producthunt: { icon: Rocket, color: "text-yellow-400", label: "Product Hunt" },
  perplexity: { icon: Zap, color: "text-cyan-300", label: "Perplexity" },
};

const RELEVANCE_STYLES = {
  high: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  medium: "bg-cyan-500/10 text-cyan-300 border-cyan-500/20",
  low: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
};

const RELEVANCE_LABELS = {
  high: "Élevée",
  medium: "Moyenne",
  low: "Faible",
};

function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch {
    return dateStr;
  }
}

export default function NewsCard({ item, index, isFavorite, onToggleFavorite }) {
  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const src = SOURCE_CONFIG[item.source] || SOURCE_CONFIG.web;
  const Icon = src.icon;
  const title = item.title_fr || item.title;
  const excerpt = item.excerpt_fr || item.excerpt;
  const relevanceStyle = RELEVANCE_STYLES[item.relevance_level] || RELEVANCE_STYLES.medium;

  const handleAnalyze = async () => {
    if (analysis) {
      setExpanded(!expanded);
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(`${API}/ai/analyze`, { item });
      setAnalysis(res.data.analysis);
      setExpanded(true);
    } catch (e) {
      setAnalysis("Erreur lors de l'analyse. Vérifiez vos paramètres IA.");
      setExpanded(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-testid={`news-card-${item.id}`}
      className="news-card-enter bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 flex flex-col gap-3 group"
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      {/* Header */}
      <div className="flex justify-between items-start gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Icon size={14} className={src.color} />
          <span className="text-xs font-mono tracking-wider uppercase text-zinc-500 truncate">
            {src.label}
          </span>
          {item.published_at && (
            <span className="text-xs text-zinc-600">· {formatDate(item.published_at)}</span>
          )}
        </div>
        {item.relevance_level && (
          <span className={`text-xs px-2 py-0.5 rounded-full border flex-shrink-0 ${relevanceStyle}`}>
            {RELEVANCE_LABELS[item.relevance_level] || item.relevance_level}
          </span>
        )}
      </div>

      {/* Title */}
      <h3 className="text-base font-semibold text-zinc-100 group-hover:text-cyan-300 transition-colors line-clamp-2 leading-snug">
        {title}
      </h3>

      {/* Relevance tag */}
      {item.relevance_tag && (
        <p className="text-xs text-cyan-300/70 italic">
          {item.relevance_tag}
        </p>
      )}

      {/* Excerpt */}
      {excerpt && (
        <p className="text-sm text-zinc-400 line-clamp-3 leading-relaxed">
          {excerpt}
        </p>
      )}

      {/* Extra info */}
      {(item.extra?.score || item.extra?.stars) && (
        <div className="flex items-center gap-3 text-xs text-zinc-600 font-mono">
          {item.extra.score && <span>Score: {item.extra.score}</span>}
          {item.extra.stars && <span>Stars: {item.extra.stars.toLocaleString()}</span>}
          {item.extra.language && <span>{item.extra.language}</span>}
          {item.extra.subreddit && <span>r/{item.extra.subreddit}</span>}
        </div>
      )}

      {/* Keywords */}
      {item.keywords_matched?.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {item.keywords_matched.slice(0, 4).map((kw) => (
            <span key={kw} className="text-xs bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">
              {kw}
            </span>
          ))}
        </div>
      )}

      {/* Footer actions */}
      <div className="flex justify-between items-center mt-auto pt-3 border-t border-zinc-800/50">
        <a href={item.url} target="_blank" rel="noopener noreferrer"
          data-testid={`read-article-${item.id}`}
          className="text-xs font-medium text-zinc-400 hover:text-zinc-100 flex items-center gap-1.5 transition-colors">
          <ExternalLink size={12} />
          Lire l'article
        </a>
        <div className="flex items-center gap-3">
          {onToggleFavorite && (
            <button onClick={() => onToggleFavorite(item)} data-testid={`favorite-btn-${item.id}`}
              className={`transition-colors ${isFavorite ? "text-rose-400" : "text-zinc-600 hover:text-rose-400"}`}>
              <Heart size={14} fill={isFavorite ? "currentColor" : "none"} />
            </button>
          )}
          <button onClick={handleAnalyze} data-testid={`ai-analyze-${item.id}`}
            disabled={loading}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5 transition-colors disabled:opacity-50">
            <Sparkles size={12} className={loading ? "animate-spin" : ""} />
            {loading ? "Analyse..." : analysis ? (expanded ? "Masquer" : "Voir analyse") : "Analyser IA"}
          </button>
        </div>
      </div>

      {/* AI Analysis Panel */}
      {expanded && analysis && (
        <div className="mt-1 p-4 bg-cyan-950/20 border border-cyan-500/20 rounded-lg">
          <div className="h-0.5 w-full bg-gradient-to-r from-cyan-700/50 to-cyan-300 rounded mb-3 -mt-4 mx-[-1rem] w-[calc(100%+2rem)]" />
          <p className="text-xs font-mono tracking-wider uppercase text-cyan-400 mb-2 flex items-center gap-2">
            <Sparkles size={12} /> Analyse IA
          </p>
          <div
            className="text-sm text-zinc-300 leading-relaxed ai-prose whitespace-pre-wrap"
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(analysis) }}
          />
        </div>
      )}
    </div>
  );
}
