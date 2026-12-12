import { Component, type ErrorInfo, type ReactNode } from "react";
import { ErrorState } from "./PageState";

type Props = { children: ReactNode };
type State = { hasError: boolean };

// Catches errors while a page loads or renders, so one broken page shows a
// clear message instead of a blank screen. App.tsx keys this by the current
// path, so moving to another page clears the error.
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Page failed to load or render", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <ErrorState
        title="Something went wrong"
        message="This page couldn’t be shown. Reload to try again, or go back to the run review."
        action={
          <>
            <button className="btn btn-primary" type="button" onClick={() => window.location.reload()}>
              Reload page
            </button>
            <a className="btn" href="/">
              Go to run review
            </a>
          </>
        }
      />
    );
  }
}
