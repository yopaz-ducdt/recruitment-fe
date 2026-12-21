import { ChevronLeftIcon } from '@/components/jobs/icons';
import { sidebarShortcutLabel } from '@/hooks/useSidebarCollapse';

interface SidebarToggleProps {
  collapsed: boolean;
  onToggle: () => void;
  className?: string;
}

/** Nút tròn gắn ở mép thanh bên để đóng/mở; mũi tên xoay theo trạng thái. */
export function SidebarToggle({ collapsed, onToggle, className = '' }: SidebarToggleProps) {
  const label = `${collapsed ? 'Mở' : 'Đóng'} thanh bên (${sidebarShortcutLabel})`;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-expanded={!collapsed}
      title={label}
      className={`absolute -right-3.5 z-10 flex size-7 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-panel transition-[translate,color,background-color,border-color] duration-300 ease-in-out hover:border-primary/40 hover:bg-primary-soft hover:text-primary motion-reduce:transition-none ${className}`}
    >
      <ChevronLeftIcon
        className={`size-4 transition-transform duration-300 motion-reduce:transition-none ${collapsed ? 'rotate-180' : ''}`}
      />
    </button>
  );
}
