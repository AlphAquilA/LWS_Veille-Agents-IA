import { Link, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Settings, History, Eye, Heart, LogOut, X } from "lucide-react";

const navItems = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Tableau de bord" },
  { to: "/favorites", icon: Heart, label: "Favoris" },
  { to: "/history", icon: History, label: "Historique" },
  { to: "/settings", icon: Settings, label: "Paramètres" },
];

export default function Sidebar({ isOpen = false, onClose = () => {} }) {
  const location = useLocation();
  const navigate = useNavigate();
  const username = localStorage.getItem("veille_user") || "admin";

  const handleLogout = () => {
    localStorage.removeItem("veille_token");
    localStorage.removeItem("veille_user");
    navigate("/login");
  };

  const handleNavClick = () => {
    onClose();
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 z-40"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-screen w-[260px] border-r flex flex-col p-4 z-50 transition-transform duration-300
          ${isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
        style={{ background: "rgba(4, 10, 14, 0.92)", borderColor: "rgba(34, 200, 220, 0.15)", backdropFilter: "blur(24px)" }}
      >
        {/* Logo + Branding */}
        <div className="flex items-center gap-3 mb-8 px-2 pt-2">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "rgba(5, 45, 60, 0.80)", border: "1px solid rgba(34, 211, 238, 0.28)", boxShadow: "0 4px 14px rgba(34,211,238,0.10)" }}
          >
            <Eye size={18} style={{ color: "#67e8f9" }} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-mono tracking-[0.18em] uppercase mb-0.5" style={{ color: "rgba(103, 232, 249, 0.55)" }}>
              Lumenia Web Studio
            </p>
            <h1 className="text-sm font-bold leading-tight truncate" style={{ color: "#e0f5f8" }}>Veille IA Agents</h1>
          </div>
          {/* Close button — mobile only */}
          <button
            className="md:hidden flex-shrink-0 p-1 rounded-lg text-zinc-500 hover:text-zinc-300 transition-colors"
            onClick={onClose}
            aria-label="Fermer le menu"
          >
            <X size={16} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-1 flex-1" data-testid="sidebar-nav">
          {navItems.map(({ to, icon: Icon, label }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                onClick={handleNavClick}
                data-testid={`nav-${to.replace("/", "")}`}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 ${
                  active ? "font-medium" : ""
                }`}
                style={active
                  ? { background: "rgba(8, 55, 70, 0.70)", color: "#67e8f9", border: "1px solid rgba(34, 211, 238, 0.22)" }
                  : { color: "rgba(160, 200, 215, 0.65)", border: "1px solid transparent" }
                }
                onMouseEnter={e => { if (!active) { e.currentTarget.style.background = "rgba(8, 45, 58, 0.45)"; e.currentTarget.style.color = "#e0f5f8"; } }}
                onMouseLeave={e => { if (!active) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(160, 200, 215, 0.65)"; } }}
              >
                <Icon size={17} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="mt-auto pt-4 border-t flex flex-col gap-2" style={{ borderColor: "rgba(34, 200, 220, 0.12)" }}>
          <div className="flex items-center gap-2 px-2 mb-1">
            <div className="w-6 h-6 rounded-full bg-indigo-600/30 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
              <span className="text-xs text-indigo-300 font-bold">{username[0]?.toUpperCase()}</span>
            </div>
            <span className="text-xs font-mono truncate" style={{ color: "rgba(160, 200, 215, 0.70)" }}>{username}</span>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-colors w-full text-left"
            style={{ color: "rgba(160, 200, 215, 0.50)" }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(220, 50, 50, 0.12)"; e.currentTarget.style.color = "#f87171"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(160, 200, 215, 0.50)"; }}
          >
            <LogOut size={14} />
            Déconnexion
          </button>
          <p className="text-xs font-mono px-2" style={{ color: "rgba(50, 120, 140, 0.60)" }}>v1.0 — Veille IA Agents</p>
        </div>
      </aside>
    </>
  );
}
