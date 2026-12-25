import { Briefcase, FileText, UserRound } from 'lucide-react';
import DashboardShell from '../components/DashboardShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function StudentDashboard() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'there';
  return (
    <DashboardShell
      heading={`Welcome, ${firstName}`}
      intro="Your student account is ready. Complete your profile, then browse verified jobs with an explainable match score."
      nextSteps={[
        { icon: UserRound, title: 'Complete your profile', text: 'Education, skills, projects and preferences with a transparent completion percentage.', phase: 'Available now', to: '/student/profile' },
        { icon: Briefcase, title: 'Browse matched jobs', text: 'Search verified jobs and see exactly why each match score was given.', phase: 'Available now', to: '/student/jobs' },
        { icon: FileText, title: 'Upload your resume', text: 'Keep private PDF versions ready and attach one when you apply. AI feedback arrives in Phase 6.', phase: 'Available now', to: '/student/resumes' },
      ]}
    />
  );
}
