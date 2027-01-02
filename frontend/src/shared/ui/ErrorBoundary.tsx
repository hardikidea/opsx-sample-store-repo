import { ReactNode, Component, ErrorInfo } from "react";

type Props = {
  children: ReactNode;
  fallback?: ReactNode;
  onReload?: () => void;
};

type State = {
  hasError: boolean;
  error: Error | null;
};

export class ErrorBoundary extends Component<Props, State> {
  readonly state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Errors are surfaced through the fallback UI; kept side-effect free
    // so tests can assert rendered output deterministically.
  }

  handleReload = (): void => {
    this.setState({ hasError: false, error: null });
    (this.props.onReload ?? (() => window.location.reload()))();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div data-testid="error-boundary-fallback">
            <h2 data-testid="error-boundary-title">Something went wrong</h2>
            {this.state.error && (
              <p data-testid="error-boundary-message">{this.state.error.message}</p>
            )}
            <button
              data-testid="error-boundary-reload"
              onClick={this.handleReload}
            >
              Reload
            </button>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
