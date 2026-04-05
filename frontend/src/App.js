import "@/App.css";
import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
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
                <Sidebar />
                <main className="flex-1 ml-[260px] min-h-screen">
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
