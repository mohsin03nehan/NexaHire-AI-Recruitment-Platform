import { Link } from 'react-router-dom';

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-primary font-heading text-lg font-extrabold text-white">N</span>
      <span>
        <span className="block font-heading text-lg font-bold leading-tight text-ink">NexaHire</span>
        <span className="block text-xs text-muted">AI-Powered Recruitment Platform</span>
      </span>
    </Link>
  );
}
