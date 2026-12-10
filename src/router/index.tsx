import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { CandidateLayout } from '@/layouts/CandidateLayout';
import { RecruiterLayout } from '@/layouts/RecruiterLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { RoleRoute } from '@/components/common/RoleRoute';

// Auth pages
import { Login } from '@/pages/auth/Login';
import { RegisterCandidate } from '@/pages/auth/RegisterCandidate';
import { RegisterRecruiter } from '@/pages/auth/RegisterRecruiter';
import { ForgotPassword } from '@/pages/auth/ForgotPassword';
import { ResetPassword } from '@/pages/auth/ResetPassword';
import { VerifyEmail } from '@/pages/auth/VerifyEmail';

// Candidate pages
import { JobList } from '@/pages/candidate/JobList';
import { JobDetailPage } from '@/pages/candidate/JobDetail';
import { CandidateProfile } from '@/pages/candidate/Profile';
import { CandidatePreferences } from '@/pages/candidate/Preferences';
import { NotificationSettings } from '@/pages/candidate/NotificationSettings';
import { Resumes } from '@/pages/candidate/Resumes';
import { CandidateApplications } from '@/pages/candidate/Applications';
import { CandidateRecommendations } from '@/pages/candidate/Recommendations';

// Recruiter pages
import { RecruiterDashboard } from '@/pages/recruiter/Dashboard';
import { RecruiterSetup } from '@/pages/recruiter/Setup';
import { JoinCompany } from '@/pages/recruiter/JoinCompany';
import { CompanyJoinRequests } from '@/pages/recruiter/JoinRequests';
import { RecruiterJobs } from '@/pages/recruiter/Jobs';
import { RecruiterJobForm } from '@/pages/recruiter/JobForm';
import { RecruiterApplicants } from '@/pages/recruiter/Applicants';
import { RecruiterProfilePage } from '@/pages/recruiter/Profile';

// Admin pages
import { AdminDashboard } from '@/pages/admin/Dashboard';
import { Categories } from '@/pages/admin/Categories';
import { Skills } from '@/pages/admin/Skills';
import { CompanyApprovals } from '@/pages/admin/CompanyApprovals';
import { AdminUsers } from '@/pages/admin/Users';

// Shared account settings
import { Account } from '@/pages/account/Account';
import { NotFound } from '@/pages/NotFound';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/jobs" replace />,
  },

  // Auth Layout (Public)
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <Login /> },
      { path: '/register', element: <RegisterCandidate /> },
      { path: '/register-recruiter', element: <RegisterRecruiter /> },
      { path: '/forgot-password', element: <ForgotPassword /> },
      { path: '/reset-password', element: <ResetPassword /> },
      { path: '/verify-email', element: <VerifyEmail /> },
    ],
  },

  // Candidate Workspace (job list is public, the rest requires a CANDIDATE session)
  {
    element: <CandidateLayout />,
    children: [
      { path: '/jobs', element: <JobList /> },
      { path: '/jobs/:jobId', element: <JobDetailPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <RoleRoute allowedRoles={['CANDIDATE']} />,
            children: [
              { path: '/candidate/profile', element: <CandidateProfile /> },
              { path: '/candidate/preferences', element: <CandidatePreferences /> },
              { path: '/candidate/notifications', element: <NotificationSettings /> },
              { path: '/candidate/resumes', element: <Resumes /> },
              { path: '/candidate/applications', element: <CandidateApplications /> },
              { path: '/candidate/recommendations', element: <CandidateRecommendations /> },
              { path: '/candidate/account', element: <Account /> },
            ],
          },
        ],
      },
    ],
  },

  // Recruiter Workspace
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <RoleRoute allowedRoles={['RECRUITER']} />,
        children: [
          {
            element: <RecruiterLayout />,
            children: [
              { path: '/recruiter/dashboard', element: <RecruiterDashboard /> },
              { path: '/recruiter/jobs', element: <RecruiterJobs /> },
              { path: '/recruiter/jobs/new', element: <RecruiterJobForm /> },
              { path: '/recruiter/jobs/:jobId/edit', element: <RecruiterJobForm /> },
              { path: '/recruiter/applicants', element: <RecruiterApplicants /> },
              { path: '/recruiter/company', element: <RecruiterSetup /> },
              { path: '/recruiter/join', element: <JoinCompany /> },
              { path: '/recruiter/join-requests', element: <CompanyJoinRequests /> },
              { path: '/recruiter/profile', element: <RecruiterProfilePage /> },
              { path: '/recruiter/notifications', element: <NotificationSettings /> },
              { path: '/recruiter/account', element: <Account /> },
            ],
          },
        ],
      },
    ],
  },

  // Admin Workspace
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <RoleRoute allowedRoles={['ADMIN']} />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { path: '/admin/dashboard', element: <AdminDashboard /> },
              { path: '/admin/companies', element: <CompanyApprovals /> },
              { path: '/admin/categories', element: <Categories /> },
              { path: '/admin/skills', element: <Skills /> },
              { path: '/admin/users', element: <AdminUsers /> },
              { path: '/admin/notifications', element: <NotificationSettings /> },
              { path: '/admin/account', element: <Account /> },
            ],
          },
        ],
      },
    ],
  },

  // Catch-all
  { path: '*', element: <NotFound /> },
]);
