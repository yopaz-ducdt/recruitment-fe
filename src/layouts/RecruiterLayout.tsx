import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { WorkspaceHeader, type WorkspaceNavItem } from '@/components/common/WorkspaceHeader';

const NAV_ITEMS: WorkspaceNavItem[] = [
  { to: '/recruiter/dashboard', label: 'Tổng quan', end: true },
  { to: '/recruiter/jobs', label: 'Tin tuyển dụng' },
  { to: '/recruiter/applicants', label: 'Ứng viên' },
  { to: '/recruiter/interviews', label: 'Lịch phỏng vấn' },
  { to: '/recruiter/company', label: 'Công ty' },
  { to: '/recruiter/profile', label: 'Hồ sơ' },
  { to: '/recruiter/join-requests', label: 'Yêu cầu gia nhập' },
  { to: '/recruiter/account', label: 'Tài khoản' },
];

export const RecruiterLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <WorkspaceHeader
        homeTo="/recruiter/dashboard"
        brandLabel="DDAMatch Recruiter"
        navItems={NAV_ITEMS}
        roleLabel="NHÀ TUYỂN DỤNG"
        userEmail={user?.email}
        onLogout={handleLogout}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
};
