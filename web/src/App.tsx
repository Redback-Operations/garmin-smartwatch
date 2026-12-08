import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import ErrorBoundary from "./components/ErrorBoundary";
import { LoadingState, NotFoundState } from "./components/PageState";

// Pages load on demand, so each one shows the shared loading state while it
// downloads and the chart library is only fetched for pages that use it.
const RunDetail = lazy(() => import("./pages/RunDetail"));
const Trends = lazy(() => import("./pages/Trends"));
const Upload = lazy(() => import("./pages/Upload"));

// Wraps every page in the same loading and error handling.
function Page({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary key={pathname}>
      <Suspense fallback={<LoadingState label="Loading page…" />}>{children}</Suspense>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          <Route path="/upload" element={<Page><Upload /></Page>} />
          <Route path="/" element={<Page><RunDetail /></Page>} />
          <Route path="/runs/:id" element={<Page><RunDetail /></Page>} />
          <Route path="/trends" element={<Page><Trends /></Page>} />
          <Route path="*" element={<NotFoundState />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
}
