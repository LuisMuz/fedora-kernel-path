import { Link } from 'react-router-dom';
import { usePage } from '../components/ui';

export function NotFound() {
  return (
    <div className="page">
      <h1>Page not found</h1>
      <p>This address does not match any lesson, topic or tool. It may have been mistyped or come from an older version of the site.</p>
      <div className="btn-row">
        <Link className="btn btn-primary" to="/">Go to the dashboard</Link>
        <Link className="btn" to="/search">Search the site</Link>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  usePage('Page not found');
  return <NotFound />;
}
