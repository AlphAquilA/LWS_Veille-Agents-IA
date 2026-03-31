import { useState, useEffect } from "react";
import { Heart, Search, Trash2, ExternalLink, Edit3, Check, X, StickyNote } from "lucide-react";
import axios from "axios";
import { Link } from "react-router-dom";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SOURCE_LABELS = {
  hackernews: "HN", reddit: "Reddit", arxiv: "arXiv",
  github: "GitHub", youtube: "YouTube", web: "Web",
  yesweprompt: "YWP", twitter: "Twitter", anthropic: "Anthropic",
  openai: "OpenAI", huggingface: "HF", producthunt: "PH",
};

const RELEVANCE_STYLES = {
  high: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  medium: "bg-cyan-500/10 text-cyan-300 border-cyan-500/20",
  low: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
};

function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  } catch { return ""; }
}

export default function Favorites() {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [noteText, setNoteText] = useState("");

  useEffect(() => { loadFavorites(); }, []);

  const loadFavorites = async () => {
    try {
      const res = await axios.get(`${API}/favorites`);
      setFavorites(res.data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/favorites/${id}`);
      setFavorites(prev => prev.filter(f => f.id !== id));
    } catch (e) { console.error(e); }
  };

  const startEditNote = (fav) => {
    setEditingId(fav.id);
    setNoteText(fav.note || "");
  };

  const saveNote = async (id) => {
    try {
      await axios.put(`${API}/favorites/${id}`, { note: noteText });
      setFavorites(prev => prev.map(f => f.id === id ? { ...f, note: noteText } : f));
      setEditingId(null);
    } catch (e) { console.error(e); }
  };

  const filtered = favorites.filter(f => {
    const title = f.item?.title_fr || f.item?.title || "";
    return title.toLowerCase().includes(search.toLowerCase()) ||
      (f.note || "").toLowerCase().includes(search.toLowerCase());
  });

  if (loading) return (
    <div className="p-8 flex items-center justify-center min-h-[400px]">
      <div className="text-zinc-500 text-sm">Chargement des favoris...</div>
    </div>
  );

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-50 mb-1 flex items-center gap-3">
          <Heart size={28} className="text-rose-400" fill="currentColor" />
          Mes Favoris
        </h1>
        <p className="text-sm text-zinc-500">
          {favorites.length} article{favorites.length > 1 ? "s" : ""} sauvegardé{favorites.length > 1 ? "s" : ""}
        </p>
      </div>

      {favorites.length > 0 && (
        <div className="relative mb-6">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher dans vos favoris..."
            data-testid="favorites-search"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/60 transition-all"
          />
        </div>
      )}

      {favorites.length === 0 ? (
        <div className="text-center py-20 text-zinc-600">
          <Heart size={40} className="mx-auto mb-4 opacity-20" />
          <p className="text-base font-medium text-zinc-500 mb-2">Aucun favori</p>
          <p className="text-sm mb-4">Cliquez sur le cœur d'un article pour le sauvegarder ici</p>
          <Link to="/dashboard" className="text-cyan-300 hover:text-cyan-200 text-sm font-medium transition-colors">
            Aller au tableau de bord →
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-center text-zinc-500 text-sm py-8">Aucun résultat pour cette recherche.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map(fav => {
            const item = fav.item || {};
            const title = item.title_fr || item.title || "Sans titre";
            return (
              <div key={fav.id} data-testid={`favorite-item-${fav.id}`}
                className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-all">
                {/* Header */}
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-zinc-500 uppercase tracking-wider">
                      {SOURCE_LABELS[item.source] || item.source}
                    </span>
                    {item.relevance_level && (
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${RELEVANCE_STYLES[item.relevance_level] || ""}`}>
                        {item.relevance_level === "high" ? "Élevée" : item.relevance_level === "medium" ? "Moyenne" : "Faible"}
                      </span>
                    )}
                    <span className="text-xs text-zinc-600">{formatDate(fav.created_at)}</span>
                  </div>
                  <button onClick={() => handleDelete(fav.id)} data-testid={`delete-favorite-${fav.id}`}
                    className="text-zinc-600 hover:text-red-400 transition-colors flex-shrink-0">
                    <Trash2 size={14} />
                  </button>
                </div>

                {/* Title */}
                <h3 className="text-sm font-semibold text-zinc-100 mb-1 leading-snug">{title}</h3>

                {/* Relevance tag */}
                {item.relevance_tag && (
                  <p className="text-xs text-cyan-300/70 italic mb-2">{item.relevance_tag}</p>
                )}

                {/* Excerpt */}
                {(item.excerpt_fr || item.excerpt) && (
                  <p className="text-xs text-zinc-500 line-clamp-2 mb-3 leading-relaxed">
                    {item.excerpt_fr || item.excerpt}
                  </p>
                )}

                {/* Note section */}
                <div className="border-t border-zinc-800/50 pt-3 mt-2">
                  {editingId === fav.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={noteText}
                        onChange={e => setNoteText(e.target.value)}
                        data-testid={`note-input-${fav.id}`}
                        placeholder="Ajouter une note..."
                        rows={3}
                        autoFocus
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500/60 resize-none"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => saveNote(fav.id)} data-testid={`save-note-${fav.id}`}
                          className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg transition-all"
                          style={{ background: "rgba(212,168,67,0.12)", border: "1px solid rgba(212,168,67,0.30)", color: "#d4a843" }}
                          onMouseEnter={e => { e.currentTarget.style.background = "rgba(212,168,67,0.20)"; }}
                          onMouseLeave={e => { e.currentTarget.style.background = "rgba(212,168,67,0.12)"; }}>
                          <Check size={12} /> Sauvegarder
                        </button>
                        <button onClick={() => setEditingId(null)}
                          className="flex items-center gap-1 px-3 py-1.5 text-xs bg-zinc-800 text-zinc-400 rounded-lg hover:bg-zinc-700 transition-colors">
                          <X size={12} /> Annuler
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        {fav.note ? (
                          <div className="flex items-start gap-2">
                            <StickyNote size={12} className="text-cyan-300 mt-0.5 flex-shrink-0" />
                            <p className="text-xs text-zinc-400 italic leading-relaxed">{fav.note}</p>
                          </div>
                        ) : (
                          <p className="text-xs text-zinc-600 italic">Pas de note</p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <button onClick={() => startEditNote(fav)} data-testid={`edit-note-${fav.id}`}
                          className="text-xs text-zinc-500 hover:text-cyan-300 flex items-center gap-1 transition-colors">
                          <Edit3 size={12} /> {fav.note ? "Éditer" : "Ajouter une note"}
                        </button>
                        <a href={item.url} target="_blank" rel="noopener noreferrer"
                          className="text-zinc-500 hover:text-zinc-200 transition-colors">
                          <ExternalLink size={14} />
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
