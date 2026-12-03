import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors px-3 py-1.5 rounded-control ${
      isActive
        ? 'text-primary bg-primary/10'
        : 'text-muted hover:text-ink hover:bg-surface-muted/40'
    }`;

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <header className="border-b border-line/50 bg-surface sticky top-0 z-20 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <Link to="/admin/dashboard" className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-control bg-linear-to-tr from-primary to-ai flex items-center justify-center text-white font-bold text-base shadow-xs">
                D
              </div>
              <span className="text-lg font-bold text-ink">DDAMatch Admin</span>
            </Link>

            <nav className="hidden md:flex items-center space-x-2">
              <NavLink to="/admin/dashboard" end className={navLinkClass}>
                Tổng quan
              </NavLink>
              <NavLink to="/admin/companies" className={navLinkClass}>
                Công ty
              </NavLink>
              <NavLink to="/admin/categories" className={navLinkClass}>
                Danh mục
              </NavLink>
              <NavLink to="/admin/skills" className={navLinkClass}>
                Kỹ năng
              </NavLink>
              <NavLink to="/admin/users" className={navLinkClass}>
                Người dùng
              </NavLink>
              <NavLink to="/admin/notifications" className={navLinkClass}>
                Thông báo
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center space-x-4">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-ink">{user?.email}</p>
              <span className="text-[10px] text-primary font-bold bg-primary/10 px-1.5 py-0.5 rounded-sm">
                ADMIN
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              Đăng xuất
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
};
