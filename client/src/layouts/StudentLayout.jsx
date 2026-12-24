import { UserRound } from 'lucide-react';
import DashboardLayout from './DashboardLayout.jsx';

export default function StudentLayout() {
  return (
    <DashboardLayout
      title="Student"
      links={[{ to: 'profile', label: 'My profile', icon: UserRound }]}
      upcoming={['Browse jobs', 'My applications', 'Resume analyzer', 'Skill gap']}
    />
  );
}
