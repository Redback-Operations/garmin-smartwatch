import { BrowserRouter, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import RunDetail from "./pages/RunDetail";
import RunHistory from "./pages/RunHistory";
import Trends from "./pages/Trends";
import Upload from "./pages/Upload";

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          <Route path="/upload" element={<Upload />} />
          <Route path="/" element={<RunDetail />} />
          <Route path="/runs" element={<RunHistory />} />
          <Route path="/runs/:id" element={<RunDetail />} />
          <Route path="/trends" element={<Trends />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}
