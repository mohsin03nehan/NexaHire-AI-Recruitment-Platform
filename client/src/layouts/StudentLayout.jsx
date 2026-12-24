import DashboardLayout from './DashboardLayout.jsx';

export default function StudentLayout() {
  return (
    <DashboardLayout
      title="Student"
      upcoming={['My profile', 'Browse jobs', 'My applications', 'Resume analyzer', 'Skill gap']}
    />
  );
}
