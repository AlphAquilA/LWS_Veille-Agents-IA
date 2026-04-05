import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn, UserPlus, Loader2 } from "lucide-react";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const res = await axios.post(`${API}${endpoint}`, { username, password });
      localStorage.setItem("veille_token", res.data.access_token);
      localStorage.setItem("veille_user", res.data.username);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Une erreur est survenue");
    } finally {
      setIsLoading(false);
    }
  };

  const isFirstSetup = mode === "register";

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950 px-4">
      {/* Background subtle */}
      <div className="fixed inset-0 -z-10" style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.08) 0%, transparent 70%)" }} />

      <div className="w-full max-w-sm">
        {/* Logo / Titre */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 mb-4">
            <span className="text-2xl">🤖</span>
          </div>
          <h1 className="text-2xl font-bold text-zinc-50 tracking-tight">Veille IA Agents</h1>
          <p className="text-sm text-zinc-500 mt-1">
            {isFirstSetup ? "Créer votre compte administrateur" : "Connexion à votre espace"}
          </p>
        </div>

        {/* Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Username */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                Identifiant
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="votre_identifiant"
                required
                autoComplete="username"
                className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-colors"
              />
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isFirstSetup ? "8 caractères minimum" : "••••••••"}
                  required
                  minLength={isFirstSetup ? 8 : undefined}
                  autoComplete={isFirstSetup ? "new-password" : "current-password"}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 pr-10 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2 text-xs text-rose-400">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-sm rounded-lg py-2.5 transition-colors mt-1"
            >
              {isLoading ? (
                <Loader2 size={15} className="animate-spin" />
              ) : isFirstSetup ? (
                <UserPlus size={15} />
              ) : (
                <LogIn size={15} />
              )}
              {isLoading ? "Chargement..." : isFirstSetup ? "Créer le compte" : "Se connecter"}
            </button>
          </form>

          {/* Toggle login/register */}
          <div className="mt-4 pt-4 border-t border-zinc-800 text-center">
            {mode === "login" ? (
              <button
                onClick={() => { setMode("register"); setError(""); }}
                className="text-xs text-zinc-500 hover:text-indigo-400 transition-colors"
              >
                Première utilisation ? Créer un compte →
              </button>
            ) : (
              <button
                onClick={() => { setMode("login"); setError(""); }}
                className="text-xs text-zinc-500 hover:text-indigo-400 transition-colors"
              >
                ← Retour à la connexion
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-zinc-700 mt-6">
          Lumenia Web Studio — Veille IA Agents
        </p>
      </div>
    </div>
  );
}
