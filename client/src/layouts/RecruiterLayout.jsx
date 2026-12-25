import { Briefcase, Building2, Users } from 'lucide-react';
import DashboardLayout from './DashboardLayout.jsx';

export default function RecruiterLayout() {
  return (
    <DashboardLayout
      title="Recruiter"
      links={[
        { to: 'company', label: 'Company profile', icon: Building2 },
        { to: 'jobs', label: 'My jobs', icon: Briefcase },
        { to: 'applicants', label: 'Applicants', icon: Users },
      ]}
      upcoming={['Shortlist']}
    />
  );
}
