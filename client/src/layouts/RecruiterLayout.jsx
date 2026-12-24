import DashboardLayout from './DashboardLayout.jsx';

export default function RecruiterLayout() {
  return (
    <DashboardLayout
      title="Recruiter"
      upcoming={['Company profile', 'My jobs', 'Applicants', 'Shortlist']}
    />
  );
}
