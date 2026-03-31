import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Settings, History, Eye, Heart } from "lucide-react";

const navItems = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Tableau de bord" },
  { to: "/favorites", icon: Heart, label: "Favoris" },
  { to: "/history", icon: History, label: "Historique" },
  { to: "/settings", icon: Settings, label: "Paramètres" },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="fixed left-0 top-0 h-screen w-[260px] border-r flex flex-col p-4 z-50"
      style={{ background: "rgba(4, 10, 14, 0.82)", borderColor: "rgba(34, 200, 220, 0.15)", backdropFilter: "blur(24px)" }}>
      {/* Logo + Branding */}
      <div className="flex items-center gap-3 mb-8 px-2 pt-2">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: "rgba(5, 45, 60, 0.80)", border: "1px solid rgba(34, 211, 238, 0.28)", boxShadow: "0 4px 14px rgba(34,211,238,0.10)" }}
        >
          <Eye size={18} style={{ color: "#67e8f9" }} />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-mono tracking-[0.18em] uppercase mb-0.5" style={{ color: "rgba(103, 232, 249, 0.55)" }}>
            Lumenia Web Studio
          </p>
          <h1 className="text-sm font-bold leading-tight truncate" style={{ color: "#e0f5f8" }}>Veille IA Agents</h1>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-col gap-1 flex-1" data-testid="sidebar-nav">
        {navItems.map(({ to, icon: Icon, label }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              data-testid={`nav-${to.replace("/", "")}`}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 ${
                active
                  ? "font-medium"
                  : ""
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
      <div className="mt-auto pt-4 border-t" style={{ borderColor: "rgba(34, 200, 220, 0.12)" }}>
        <p className="text-xs font-mono px-2" style={{ color: "rgba(50, 120, 140, 0.60)" }}>v1.0 — Veille IA Agents</p>
      </div>
    </aside>
  );
}
