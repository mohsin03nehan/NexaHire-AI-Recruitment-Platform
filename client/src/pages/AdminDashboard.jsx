import { Building2, ScrollText, ShieldCheck } from 'lucide-react';
import DashboardShell from '../components/DashboardShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminDashboard() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'there';
  return (
    <DashboardShell
      heading={`Welcome, ${firstName}`}
      intro="Admin accounts are created by the platform team only — public registration never creates an admin. Verification and moderation tools arrive in the next phases."
      nextSteps={[
        { icon: Building2, title: 'Verify companies', text: 'Approve or reject pending company registrations with an audit trail.', phase: 'Phase 3' },
        { icon: ShieldCheck, title: 'Moderate the platform', text: 'Oversee users and jobs while AI only assists — humans make decisions.', phase: 'Phases 4–5' },
        { icon: ScrollText, title: 'Review audit logs', text: 'Inspect critical actions and real platform analytics, never invented numbers.', phase: 'Phase 6' },
      ]}
    />
  );
}
