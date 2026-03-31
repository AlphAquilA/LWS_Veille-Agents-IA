import { useState, useEffect } from "react";
import { History as HistoryIcon, Trash2, ChevronRight, Calendar, Database, ExternalLink } from "lucide-react";
import axios from "axios";
import { Link } from "react-router-dom";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SOURCE_LABELS = {
  hackernews: "HN", reddit: "Reddit", arxiv: "arXiv",
  github: "GitHub", youtube: "YouTube", web: "Web",
  yesweprompt: "YWP", twitter: "Twitter", anthropic: "Anthropic",
  openai: "OpenAI", huggingface: "HF", producthunt: "PH",
  perplexity: "Perplexity",
};

function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("fr-FR", {
      day: "numeric", month: "long", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  } catch {
    return dateStr;
  }
}

export default function History() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [expandedItems, setExpandedItems] = useState([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const res = await axios.get(`${API}/history`);
      setHistory(res.data || []);
    } catch (e) {
      console.error("History error:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    try {
      await axios.delete(`${API}/history/${id}`);
      setHistory(prev => prev.filter(h => h.id !== id));
      if (expandedId === id) setExpandedId(null);
    } catch (e) {
      console.error("Delete error:", e);
    }
  };

  const handleExpand = async (item) => {
    if (expandedId === item.id) {
      setExpandedId(null);
      setExpandedItems([]);
      return;
    }
    setExpandedId(item.id);
    setLoadingDetail(true);
    try {
      const res = await axios.get(`${API}/history/${item.id}`);
      setExpandedItems(res.data.items || []);
    } catch (e) {
      setExpandedItems([]);
    } finally {
      setLoadingDetail(false);
    }
  };

  if (loading) return (
    <div className="p-8 flex items-center justify-center min-h-[400px]">
      <div className="text-zinc-500 text-sm">Chargement de l'historique...</div>
    </div>
  );

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-50 mb-1 flex items-center gap-3">
          <HistoryIcon size={28} className="text-yellow-400" />
          Historique
        </h1>
        <p className="text-sm text-zinc-500">
          {history.length} recherche{history.length > 1 ? "s" : ""} enregistrée{history.length > 1 ? "s" : ""}
        </p>
      </div>

      {history.length === 0 ? (
        <div className="text-center py-20 text-zinc-600">
          <Database size={40} className="mx-auto mb-4 opacity-20" />
          <p className="text-base font-medium text-zinc-500 mb-2">Aucun historique</p>
          <p className="text-sm mb-4">Lancez votre première veille pour voir les résultats ici</p>
          <Link to="/dashboard" className="text-cyan-300 hover:text-cyan-200 text-sm font-medium transition-colors">
            Aller au tableau de bord →
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <div
              key={item.id}
              className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-700 transition-all"
              data-testid={`history-item-${item.id}`}
            >
              <button
                className="w-full p-5 text-left"
                onClick={() => handleExpand(item)}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar size={13} className="text-zinc-500 flex-shrink-0" />
                      <span className="text-xs text-zinc-500 font-mono">{formatDate(item.timestamp)}</span>
                    </div>
                    <p className="text-sm font-semibold text-zinc-100 truncate">
                      {item.query || "Veille générale agents IA"}
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-zinc-400">
                        {item.result_count} résultat{item.result_count > 1 ? "s" : ""}
                      </span>
                      <span className="text-zinc-700">·</span>
                      <span className="text-xs text-zinc-500 capitalize">{item.mode}</span>
                      <span className="text-zinc-700">·</span>
                      <div className="flex flex-wrap gap-1">
                        {item.sources?.slice(0, 4).map(s => (
                          <span key={s} className="text-xs bg-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded">
                            {SOURCE_LABELS[s] || s}
                          </span>
                        ))}
                        {item.sources?.length > 4 && (
                          <span className="text-xs text-zinc-600">+{item.sources.length - 4}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => handleDelete(item.id, e)}
                      data-testid={`delete-history-${item.id}`}
                      className="p-1.5 text-zinc-600 hover:text-red-400 transition-colors rounded-lg hover:bg-zinc-800"
                    >
                      <Trash2 size={14} />
                    </button>
                    <ChevronRight
                      size={16}
                      className={`text-zinc-500 transition-transform duration-200 ${expandedId === item.id ? "rotate-90" : ""}`}
                    />
                  </div>
                </div>
              </button>

              {/* Expanded items */}
              {expandedId === item.id && (
                <div className="border-t border-zinc-800 px-5 pb-5 pt-4">
                  {loadingDetail ? (
                    <div className="text-xs text-zinc-500 text-center py-4">Chargement...</div>
                  ) : expandedItems.length > 0 ? (
                    <div className="space-y-2">
                      {expandedItems.slice(0, 10).map((result) => (
                        <div key={result.id} className="flex items-start gap-3 py-2 border-b border-zinc-800/50 last:border-0">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-zinc-200 line-clamp-1">
                              {result.title_fr || result.title}
                            </p>
                            <p className="text-xs text-zinc-600 mt-0.5 capitalize">{result.source}</p>
                          </div>
                          <a
                            href={result.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-zinc-600 hover:text-cyan-300 transition-colors flex-shrink-0"
                          >
                            <ExternalLink size={12} />
                          </a>
                        </div>
                      ))}
                      {expandedItems.length > 10 && (
                        <p className="text-xs text-zinc-600 text-center pt-2">
                          +{expandedItems.length - 10} articles supplémentaires
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-600 text-center py-4">Aucun détail disponible</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
