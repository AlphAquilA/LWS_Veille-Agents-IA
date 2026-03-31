import { useEffect, useRef } from "react";
import { Eye } from "lucide-react";

const BG_IMAGE = "https://customer-assets.emergentagent.com/job_agent-pulse-11/artifacts/796yiz31_3.3%20Flyer%20%E2%80%93%20vierge-techno2.webp";

function ParticleCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const NUM = 90;
    const CONNECT = 130;
    const particles = Array.from({ length: NUM }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.38,
      vy: (Math.random() - 0.5) * 0.38,
      r: Math.random() * 1.8 + 0.4,
      gold: Math.random() < 0.28,
      alpha: Math.random() * 0.5 + 0.2,
    }));

    let animId;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < CONNECT) {
            const a = (1 - d / CONNECT) * 0.22;
            ctx.beginPath();
            ctx.strokeStyle = particles[i].gold || particles[j].gold
              ? `rgba(212, 168, 67, ${a})`
              : `rgba(34, 211, 238, ${a})`;
            ctx.lineWidth = 0.6;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold
          ? `rgba(212, 168, 67, ${p.alpha})`
          : `rgba(34, 211, 238, ${p.alpha})`;
        ctx.fill();

        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      }

      animId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0"
      style={{ zIndex: 2, opacity: 0.55, pointerEvents: "none" }}
    />
  );
}

export default function Splash({ onEnter }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden">
      {/* Background */}
      <div
        className="absolute inset-0"
        style={{ backgroundImage: `url('${BG_IMAGE}')`, backgroundSize: "cover", backgroundPosition: "center center", zIndex: 0 }}
      />
      {/* Overlay */}
      <div className="absolute inset-0" style={{ background: "rgba(2, 5, 10, 0.60)", zIndex: 1 }} />
      {/* Halo central */}
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse 65% 60% at 50% 50%, rgba(4, 28, 42, 0.50) 0%, transparent 75%)", zIndex: 1 }}
      />
      {/* Particules tech */}
      <ParticleCanvas />

      {/* Contenu centré */}
      <div className="relative text-center flex flex-col items-center gap-5 px-6 max-w-lg mx-auto" style={{ zIndex: 10 }}>

        {/* Nom de l'agence */}
        <p className="splash-agency text-xs font-mono tracking-[0.35em] uppercase" style={{ color: "rgba(212, 168, 67, 0.70)" }}>
          Lumenia Web Studio
        </p>

        {/* Icône logo */}
        <div
          className="splash-logo w-20 h-20 rounded-2xl flex items-center justify-center"
          style={{
            background: "rgba(5, 40, 55, 0.70)",
            border: "1px solid rgba(212, 168, 67, 0.30)",
            backdropFilter: "blur(20px)",
            boxShadow: "0 8px 32px rgba(212, 168, 67, 0.10), 0 4px 16px rgba(34, 211, 238, 0.08)",
          }}
        >
          <Eye size={36} style={{ color: "#67e8f9" }} />
        </div>

        {/* Titre principal — dégradé cyan → or → blanc chaud */}
        <div className="splash-title space-y-2">
          <h1 className="text-6xl sm:text-7xl font-black tracking-tight leading-none gradient-title">
            Veille IA
          </h1>
          <div className="flex items-center justify-center gap-4">
            <div className="h-px w-16" style={{ background: "linear-gradient(to right, transparent, rgba(212,168,67,0.50))" }} />
            <p className="text-sm font-light tracking-[0.45em] uppercase gradient-title-sub">
              Agents
            </p>
            <div className="h-px w-16" style={{ background: "linear-gradient(to left, transparent, rgba(212,168,67,0.50))" }} />
          </div>
        </div>

        {/* Séparateur doré */}
        <div className="w-24 h-px" style={{ background: "linear-gradient(to right, transparent, rgba(212,168,67,0.55), rgba(34,211,238,0.45), transparent)" }} />

        {/* Sous-titre */}
        <p className="splash-sub text-sm leading-relaxed" style={{ color: "rgba(180, 215, 225, 0.72)" }}>
          Intelligence artificielle &amp; automatisation
          <br />
          <span style={{ color: "rgba(100, 150, 165, 0.55)", fontSize: "0.75rem" }}>
            Surveillez l'écosystème IA en temps réel
          </span>
        </p>

        {/* Bouton d'entrée */}
        <button
          onClick={onEnter}
          data-testid="splash-enter-btn"
          className="splash-btn group mt-1 px-8 py-3.5 rounded-full text-sm font-medium tracking-wider transition-all duration-300"
          style={{
            background: "rgba(5, 35, 48, 0.60)",
            border: "1px solid rgba(212, 168, 67, 0.40)",
            color: "#f5e4a8",
            backdropFilter: "blur(16px)",
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = "rgba(8, 52, 68, 0.80)";
            e.currentTarget.style.borderColor = "rgba(212, 168, 67, 0.70)";
            e.currentTarget.style.boxShadow = "0 0 28px rgba(212,168,67,0.16), 0 0 14px rgba(34,211,238,0.10)";
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = "rgba(5, 35, 48, 0.60)";
            e.currentTarget.style.borderColor = "rgba(212, 168, 67, 0.40)";
            e.currentTarget.style.boxShadow = "none";
          }}
        >
          Entrer dans l'application
          <span className="ml-2 inline-block transition-transform duration-300 group-hover:translate-x-1" style={{ display: "inline-block" }}>→</span>
        </button>

        {/* Version */}
        <p className="splash-version text-xs font-mono tracking-widest" style={{ color: "rgba(130, 100, 50, 0.60)" }}>
          v1.0 — Lumenia Web Studio
        </p>
      </div>
    </div>
  );
}
