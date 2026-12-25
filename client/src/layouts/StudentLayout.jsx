import { Briefcase, ClipboardList, FileText, UserRound } from 'lucide-react';
import DashboardLayout from './DashboardLayout.jsx';

export default function StudentLayout() {
  return (
    <DashboardLayout
      title="Student"
      links={[
        { to: 'profile', label: 'My profile', icon: UserRound },
        { to: 'jobs', label: 'Browse jobs', icon: Briefcase },
        { to: 'applications', label: 'My applications', icon: ClipboardList },
        { to: 'resumes', label: 'My resumes', icon: FileText },
      ]}
      upcoming={['Resume analyzer', 'Skill gap']}
    />
  );
}
