import { Building2 } from 'lucide-react';
import DashboardLayout from './DashboardLayout.jsx';

export default function AdminLayout() {
  return (
    <DashboardLayout
      title="Admin"
      links={[{ to: 'companies', label: 'Company verification', icon: Building2 }]}
      upcoming={['Users', 'Audit logs', 'Platform analytics']}
    />
  );
}
