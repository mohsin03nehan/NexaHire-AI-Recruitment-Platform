const styles = {
  student: 'bg-primary-container text-primary-onContainer',
  recruiter: 'bg-verified-bg text-verified-text',
  admin: 'bg-pending-bg text-pending-text',
};

export default function RoleBadge({ role }) {
  return (
    <span className={`inline-flex items-center rounded-pill px-2.5 py-0.5 text-xs font-semibold capitalize ${styles[role] || styles.student}`}>
      {role}
    </span>
  );
}
