import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-bold ui-text-brand">404</p>
      <h1 className="mt-3 text-2xl font-bold ui-text-ink">Page not found</h1>
      <p className="mt-1 ui-text-muted">The page you are looking for does not exist.</p>
      <Link to="/dashboard" className="button button-primary mt-6">
        Go to Dashboard
      </Link>
    </div>
  );
}