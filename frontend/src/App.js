import "@/App.css";
import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Menu } from "lucide-react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Settings from "./pages/Settings";
import History from "./pages/History";
import Favorites from "./pages/Favorites";
import Splash from "./pages/Splash";
import Login from "./pages/Login";

const BG_IMAGE = "https://customer-assets.emergentagent.com/job_agent-pulse-11/artifacts/796yiz31_3.3%20Flyer%20%E2%80%93%20vierge-techno2.webp";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("veille_token");
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (showSplash) {
    return <Splash onEnter={() => setShowSplash(false)} />;
  }

  return (
    <div className="App min-h-screen text-zinc-50">
      {/* Background image fixed */}
      <div className="fixed inset-0 -z-20"
        style={{ backgroundImage: `url('${BG_IMAGE}')`, backgroundSize: "cover", backgroundPosition: "center top" }} />
      {/* Overlay */}
      <div className="fixed inset-0 -z-10" style={{ background: "rgba(6, 3, 1, 0.76)" }} />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={
            <ProtectedRoute>
              <div className="flex min-h-screen">
                <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
                <main className="flex-1 md:ml-[260px] min-h-screen">
                  {/* Hamburger — mobile only */}
                  <button
                    className="md:hidden fixed top-4 left-4 z-30 p-2 rounded-lg"
                    style={{ background: "rgba(4, 10, 14, 0.85)", border: "1px solid rgba(34, 200, 220, 0.2)" }}
                    onClick={() => setSidebarOpen(true)}
                    aria-label="Ouvrir le menu"
                  >
                    <Menu size={18} style={{ color: "#67e8f9" }} />
                  </button>
                  <Routes>
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/favorites" element={<Favorites />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/history" element={<History />} />
                  </Routes>
                </main>
              </div>
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
