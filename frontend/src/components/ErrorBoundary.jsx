import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('App error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold ui-text-ink">Something went wrong</h1>
        <p className="mt-1 max-w-md ui-text-muted">
          An unexpected error happened. Reloading the page usually fixes it.
        </p>
        <button className="button button-primary mt-6" onClick={() => window.location.assign('/dashboard')}>
          Reload the app
        </button>
      </div>
    );
  }
}