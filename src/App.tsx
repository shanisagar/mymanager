import { Routes, Route } from "react-router-dom";
import AuthProvider from "./auth/AuthProvider";
import RequireAuth from "./auth/RequireAuth";
import Login from "./pages/Login";

export default function App() {
  return (
    <AuthProvider>
      <main>
        <h1>My Manager</h1>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<RequireAuth><p>Signed in</p></RequireAuth>} />
        </Routes>
      </main>
    </AuthProvider>
  );
}
