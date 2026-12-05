import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import RunDetail from "./pages/RunDetail";
import Trends from "./pages/Trends";
import Upload from "./pages/Upload";

export default function App() {
  return (
    <BrowserRouter>
      <nav style={{ display: "flex", gap: "1rem", padding: "1rem" }}>
        <Link to="/upload">Upload</Link>
        <Link to="/">Run review</Link>
        <Link to="/trends">Trends</Link>
      </nav>
      <main style={{ padding: "1rem" }}>
        <Routes>
          <Route path="/upload" element={<Upload />} />
          <Route path="/" element={<RunDetail />} />
          <Route path="/runs/:id" element={<RunDetail />} />
          <Route path="/trends" element={<Trends />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}