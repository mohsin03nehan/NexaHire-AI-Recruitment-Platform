import { Building2, Briefcase, Users } from 'lucide-react';
import DashboardShell from '../components/DashboardShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function RecruiterDashboard() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] || 'there';
  return (
    <DashboardShell
      heading={`Welcome, ${firstName}`}
      intro="Your recruiter account is ready. Register your company for admin verification, then publish jobs students can match against."
      nextSteps={[
        { icon: Building2, title: 'Register your company', text: 'Create your company profile; it starts as pending until an admin verifies it.', phase: 'Available now', to: '/recruiter/company' },
        { icon: Briefcase, title: 'Post jobs', text: 'Publish roles with required skills once your company is verified.', phase: 'Available now', to: '/recruiter/jobs' },
        { icon: Users, title: 'Review applicants', text: 'See applicants ranked by explainable match score and shortlist candidates.', phase: 'Available now', to: '/recruiter/applicants' },
      ]}
    />
  );
}
