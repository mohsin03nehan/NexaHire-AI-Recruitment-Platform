import { Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout.jsx';
import StudentLayout from './layouts/StudentLayout.jsx';
import RecruiterLayout from './layouts/RecruiterLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import RecruiterDashboard from './pages/RecruiterDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import StudentProfilePage from './pages/StudentProfilePage.jsx';
import RecruiterCompanyPage from './pages/RecruiterCompanyPage.jsx';
import AdminCompaniesPage from './pages/AdminCompaniesPage.jsx';
import StudentJobsPage from './pages/StudentJobsPage.jsx';
import StudentJobDetailPage from './pages/StudentJobDetailPage.jsx';
import RecruiterJobsPage from './pages/RecruiterJobsPage.jsx';
import RecruiterJobFormPage from './pages/RecruiterJobFormPage.jsx';
import StudentResumesPage from './pages/StudentResumesPage.jsx';
import StudentApplicationsPage from './pages/StudentApplicationsPage.jsx';
import StudentApplicationDetailPage from './pages/StudentApplicationDetailPage.jsx';
import RecruiterApplicantsPage from './pages/RecruiterApplicantsPage.jsx';
import RecruiterApplicantsIndexPage from './pages/RecruiterApplicantsIndexPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route element={<ProtectedRoute role="student" />}>
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<StudentDashboard />} />
          <Route path="profile" element={<StudentProfilePage />} />
          <Route path="jobs" element={<StudentJobsPage />} />
          <Route path="jobs/:id" element={<StudentJobDetailPage />} />
          <Route path="resumes" element={<StudentResumesPage />} />
          <Route path="applications" element={<StudentApplicationsPage />} />
          <Route path="applications/:id" element={<StudentApplicationDetailPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="recruiter" />}>
        <Route path="/recruiter" element={<RecruiterLayout />}>
          <Route index element={<RecruiterDashboard />} />
          <Route path="company" element={<RecruiterCompanyPage />} />
          <Route path="jobs" element={<RecruiterJobsPage />} />
          <Route path="jobs/new" element={<RecruiterJobFormPage />} />
          <Route path="jobs/:id/edit" element={<RecruiterJobFormPage />} />
          <Route path="jobs/:jobId/applicants" element={<RecruiterApplicantsPage />} />
          <Route path="applicants" element={<RecruiterApplicantsIndexPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="admin" />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="companies" element={<AdminCompaniesPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
