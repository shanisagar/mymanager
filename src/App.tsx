import { Routes, Route } from "react-router-dom";
import AuthProvider from "./auth/AuthProvider";
import RequireAuth from "./auth/RequireAuth";
import Login from "./pages/Login";
import AcceptInvite from "./pages/AcceptInvite";
import PropertyDetail from "./pages/PropertyDetail";
import Properties from "./pages/Properties";
import Tenants from "./pages/Tenants";

export default function App() {
  return (
    <AuthProvider>
      <main>
        <h1>My Manager</h1>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<RequireAuth><Properties canAdd /></RequireAuth>} />
          <Route path="/p/:id" element={<RequireAuth><PropertyDetail /></RequireAuth>} />
          <Route path="/p/:id/u/:unitId" element={<RequireAuth><Tenants /></RequireAuth>} />
          <Route path="/invite/:token" element={<RequireAuth><AcceptInvite /></RequireAuth>} />
        </Routes>
      </main>
    </AuthProvider>
  );
}
