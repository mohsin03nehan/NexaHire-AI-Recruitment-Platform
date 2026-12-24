import { Building2 } from 'lucide-react';
import DashboardLayout from './DashboardLayout.jsx';

export default function RecruiterLayout() {
  return (
    <DashboardLayout
      title="Recruiter"
      links={[{ to: 'company', label: 'Company profile', icon: Building2 }]}
      upcoming={['My jobs', 'Applicants', 'Shortlist']}
    />
  );
}
