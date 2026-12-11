import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { WorkspaceHeader, type WorkspaceNavItem } from '@/components/common/WorkspaceHeader';

const NAV_ITEMS: WorkspaceNavItem[] = [
  { to: '/admin/dashboard', label: 'Tổng quan', end: true },
  { to: '/admin/companies', label: 'Công ty' },
  { to: '/admin/categories', label: 'Danh mục' },
  { to: '/admin/skills', label: 'Kỹ năng' },
  { to: '/admin/users', label: 'Người dùng' },
  { to: '/admin/reports', label: 'Báo cáo' },
  { to: '/admin/settings', label: 'Cấu hình' },
  { to: '/admin/account', label: 'Tài khoản' },
];

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <WorkspaceHeader
        homeTo="/admin/dashboard"
        brandLabel="DDAMatch Admin"
        navItems={NAV_ITEMS}
        roleLabel="ADMIN"
        userEmail={user?.email}
        onLogout={handleLogout}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
};
