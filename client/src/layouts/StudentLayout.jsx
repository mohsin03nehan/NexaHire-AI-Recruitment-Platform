import { Briefcase, UserRound } from 'lucide-react';
import DashboardLayout from './DashboardLayout.jsx';

export default function StudentLayout() {
  return (
    <DashboardLayout
      title="Student"
      links={[{ to: 'profile', label: 'My profile', icon: UserRound }, { to: 'jobs', label: 'Browse jobs', icon: Briefcase }]}
      upcoming={['My applications', 'Resume analyzer', 'Skill gap']}
    />
  );
}
