import DashboardLayout from './DashboardLayout.jsx';

export default function AdminLayout() {
  return (
    <DashboardLayout
      title="Admin"
      upcoming={['Company verification', 'Users', 'Audit logs', 'Platform analytics']}
    />
  );
}
