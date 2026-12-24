import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-[1200px] px-6 py-20 text-center">
      <p className="font-mono text-sm font-semibold text-primary">404</p>
      <h1 className="mt-2 font-heading text-3xl font-bold">Page not found</h1>
      <p className="mx-auto mt-2 max-w-md text-muted">The page you are looking for does not exist or may have moved.</p>
      <Link to="/" className="btn-primary mt-6 px-5 py-2.5">Go to homepage</Link>
    </main>
  );
}
