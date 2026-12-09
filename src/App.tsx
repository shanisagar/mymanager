import { Routes, Route } from "react-router-dom";

export default function App() {
  return (
    <main>
      <h1>My Manager</h1>
      <Routes>
        <Route path="*" element={null} />
      </Routes>
    </main>
  );
}
