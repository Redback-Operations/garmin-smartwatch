import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import "./PageState.css";

// Shared loading, error, empty and not-found states (WEB-19).
// Use these on every page so states look and read the same everywhere.

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="page-state" role="status" aria-live="polite">
      <span className="page-state-spinner" aria-hidden="true" />
      <p className="page-state-text">{label}</p>
    </div>
  );
}

type MessageProps = {
  title: string;
  message?: string;
  action?: ReactNode;
};

export function ErrorState({ title, message, action }: MessageProps) {
  return (
    <div className="page-state page-state-error card" role="alert">
      <h1 className="page-state-title">{title}</h1>
      {message && <p className="page-state-text">{message}</p>}
      {action && <div className="page-state-actions">{action}</div>}
    </div>
  );
}

export function EmptyState({ title, message, action }: MessageProps) {
  return (
    <div className="page-state card">
      <h1 className="page-state-title">{title}</h1>
      {message && <p className="page-state-text">{message}</p>}
      {action && <div className="page-state-actions">{action}</div>}
    </div>
  );
}

export function NotFoundState({
  title = "Page not found",
  message = "The page you were looking for doesn’t exist or has moved.",
}: {
  title?: string;
  message?: string;
}) {
  return (
    <EmptyState
      title={title}
      message={message}
      action={
        <Link className="btn btn-primary" to="/">
          Go to run review
        </Link>
      }
    />
  );
}
