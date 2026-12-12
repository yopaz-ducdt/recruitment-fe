import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import type { AdminDashboardResponse } from '@/types/adminDashboard';
import { ADMIN_NAV, type AdminBadgeTone } from './adminNav';
import { CloseIcon } from './AdminIcons';

interface AdminSidebarProps {
  summary?: AdminDashboardResponse;
  onNavigate?: () => void;
  onClose?: () => void;
}

const badgeToneClass: Record<AdminBadgeTone, string> = {
  warning: 'bg-warning text-white',
  danger: 'bg-danger text-white',
};

const itemClass = ({ isActive }: { isActive: boolean }) =>
  `group relative flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'
  }`;

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ summary, onNavigate, onClose }) => (
  <div className="flex h-full flex-col bg-ink text-white">
    <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-5">
      <Link to="/admin/dashboard" onClick={onNavigate} className="flex items-center gap-2.5">
        <img src="/logo-icon.png" alt="" className="size-8 shrink-0" />
        <span className="leading-tight">
          <span className="block text-base font-bold">EasyJob</span>
          <span className="block text-[10px] font-semibold tracking-[0.14em] text-white/50 uppercase">
            Quản trị viên
          </span>
        </span>
      </Link>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng menu"
          className="flex size-8 items-center justify-center rounded-control text-white/70 hover:bg-white/10 hover:text-white"
        >
          <CloseIcon className="size-5" />
        </button>
      )}
    </div>

    <nav aria-label="Điều hướng quản trị" className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
      {ADMIN_NAV.map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.12em] text-white/40 uppercase">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const count = summary && item.badge ? item.badge(summary) : 0;
              return (
                <li key={item.to}>
                  <NavLink to={item.to} onClick={onNavigate} className={itemClass}>
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-primary"
                          />
                        )}
                        <Icon className={`size-[18px] shrink-0 ${isActive ? 'text-primary' : ''}`} />
                        <span className="flex-1 truncate">{item.label}</span>
                        {count > 0 && item.badgeTone && (
                          <span
                            className={`min-w-5 rounded-full px-1.5 text-center text-[11px] leading-5 font-bold tabular-nums ${badgeToneClass[item.badgeTone]}`}
                          >
                            {count > 99 ? '99+' : count}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  </div>
);
