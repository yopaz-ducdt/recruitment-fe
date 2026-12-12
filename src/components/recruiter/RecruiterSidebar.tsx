import React from 'react';
import { Link } from 'react-router-dom';
import { CloseIcon } from '@/components/admin/AdminIcons';
import type { RecruiterNavGroup, RecruiterNavItem } from './recruiterNav';

interface RecruiterSidebarProps {
  groups: RecruiterNavGroup[];
  active?: RecruiterNavItem;
  pendingJoinRequests?: number;
  onNavigate?: () => void;
  onClose?: () => void;
}

export const RecruiterSidebar: React.FC<RecruiterSidebarProps> = ({
  groups,
  active,
  pendingJoinRequests = 0,
  onNavigate,
  onClose,
}) => (
  <div className="flex h-full flex-col border-r border-line bg-surface">
    <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-line px-5">
      <Link to="/recruiter/dashboard" onClick={onNavigate} className="flex items-center gap-2.5">
        <img src="/logo-icon.png" alt="" className="size-8 shrink-0" />
        <span className="leading-tight">
          <span className="block text-base font-bold text-ink-strong">EasyJob</span>
          <span className="block text-[10px] font-semibold tracking-[0.14em] text-primary uppercase">
            Nhà tuyển dụng
          </span>
        </span>
      </Link>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng menu"
          className="flex size-8 items-center justify-center rounded-control text-muted hover:bg-surface-muted hover:text-ink"
        >
          <CloseIcon className="size-5" />
        </button>
      )}
    </div>

    <nav aria-label="Điều hướng nhà tuyển dụng" className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-[0.12em] text-muted-light uppercase">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = active?.to === item.to;
              const count = item.to === '/recruiter/join-requests' ? pendingJoinRequests : 0;
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={onNavigate}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors ${
                      isActive ? 'bg-primary-soft text-primary' : 'text-ink hover:bg-surface-muted'
                    }`}
                  >
                    {isActive && (
                      <span aria-hidden="true" className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-primary" />
                    )}
                    <Icon className={`size-[18px] shrink-0 ${isActive ? '' : 'text-muted'}`} />
                    <span className="flex-1 truncate">{item.label}</span>
                    {count > 0 && (
                      <span className="min-w-5 rounded-full bg-warning px-1.5 text-center text-[11px] leading-5 font-bold text-white tabular-nums">
                        {count > 99 ? '99+' : count}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  </div>
);
