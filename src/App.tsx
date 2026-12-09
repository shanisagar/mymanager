import { Routes, Route } from "react-router-dom";
import Logo from "./Logo";
import { isConfigured } from "./lib/supabase";
import AuthProvider from "./auth/AuthProvider";
import { useAuth } from "./auth/useAuth";
import RequireAuth from "./auth/RequireAuth";
import Login from "./pages/Login";
import AcceptInvite from "./pages/AcceptInvite";
import PropertyDetail from "./pages/PropertyDetail";
import Home from "./pages/Home";
import SetNewPassword from "./pages/SetNewPassword";
import Admin from "./pages/Admin";
import Tenants from "./pages/Tenants";

function TopBar() {
  const { user, signOut } = useAuth();
  return (
    <header className="topbar">
      <div className="brand"><Logo /><span>Caretaka</span></div>
      {user && <div className="me"><span>{(user.user_metadata?.name as string | undefined) ?? user.email}</span><button className="ghost" onClick={signOut}>Sign out</button></div>}
    </header>
  );
}

function Routed() {
  const { recovering } = useAuth();
  if (recovering) return <SetNewPassword />;
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
      <Route path="/p/:id" element={<RequireAuth><PropertyDetail /></RequireAuth>} />
      <Route path="/p/:id/u/:unitId" element={<RequireAuth><Tenants /></RequireAuth>} />
      <Route path="/admin" element={<RequireAuth><Admin /></RequireAuth>} />
      <Route path="/invite/:token" element={<RequireAuth><AcceptInvite /></RequireAuth>} />
    </Routes>
  );
}

export default function App() {
  if (!isConfigured) {
    return (
      <main>
        <header className="topbar"><div className="brand"><Logo /><span>Caretaka</span></div></header>
        <div className="card center">
          <h2>Almost there</h2>
          <p className="muted">The app isn't connected to its database yet. The owner needs to add the Supabase URL and key (see the README).</p>
        </div>
      </main>
    );
  }
  return (
    <AuthProvider>
      <main>
        <TopBar />
        <Routed />
      </main>
    </AuthProvider>
  );
}
