const styles = {
  verified: 'bg-verified-bg text-verified-text',
  pending: 'bg-pending-bg text-pending-text',
  rejected: 'bg-error-bg text-error',
  published: 'bg-verified-bg text-verified-text',
  draft: 'bg-pending-bg text-pending-text',
  closed: 'bg-canvas text-muted',
  applied: 'bg-primary-container text-primary-onContainer',
  shortlisted: 'bg-verified-bg text-verified-text',
  interview: 'bg-pending-bg text-pending-text',
  hired: 'bg-verified-bg text-verified-text',
  withdrawn: 'bg-canvas text-muted',
};

export default function StatusPill({ status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-xs font-semibold capitalize ${styles[status] || styles.pending}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}
