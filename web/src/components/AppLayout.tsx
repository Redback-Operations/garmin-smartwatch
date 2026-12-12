import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { NAV_ITEMS, isNavItemActive } from "../utils/navigation";
import "./AppLayout.css";

// Shared frame for every page: app header, main navigation and page width.
// The highlighted link comes from isNavItemActive (tested in tests/navigation.test.ts).
export default function AppLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();

  return (
    <div className="app">
      <a className="app-skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="app-header">
        <div className="app-header-inner">
          <Link to="/" className="app-brand">
            Cadence Dashboard
          </Link>
          <nav className="app-nav" aria-label="Main">
            {NAV_ITEMS.map((item) => {
              const active = isNavItemActive(pathname, item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`app-nav-link${active ? " is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main id="main-content" className="app-main">
        {children}
      </main>
    </div>
  );
}
