import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { WorkspaceHeader, type WorkspaceNavItem } from '@/components/common/WorkspaceHeader';

const NAV_ITEMS: WorkspaceNavItem[] = [
  { to: '/jobs', label: 'Tìm việc làm' },
  { to: '/candidate/recommendations', label: 'Gợi ý việc làm' },
  { to: '/candidate/resumes', label: 'CV của tôi' },
  { to: '/candidate/applications', label: 'Đơn ứng tuyển' },
  { to: '/candidate/interviews', label: 'Lịch phỏng vấn' },
  { to: '/candidate/saved-jobs', label: 'Việc đã lưu' },
  { to: '/candidate/profile', label: 'Hồ sơ' },
  { to: '/candidate/preferences', label: 'Nguyện vọng' },
  { to: '/candidate/account', label: 'Tài khoản' },
];

export const CandidateLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <WorkspaceHeader
        homeTo="/jobs"
        brandLabel="DDAMatch"
        navItems={NAV_ITEMS}
        roleLabel="ỨNG VIÊN"
        roleTone="ai"
        userEmail={user?.email}
        onLogout={handleLogout}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
};
