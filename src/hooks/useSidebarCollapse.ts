import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'sidebar-collapsed';
const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);

export const sidebarShortcutLabel = isMac ? '⌘B' : 'Ctrl+B';

/**
 * Trạng thái thu gọn thanh bên trên màn hình lớn (nhớ qua lần tải lại), kèm phím tắt ⌘B / Ctrl+B.
 * Trên màn hình nhỏ, phím tắt gọi `onToggleMobile` nếu layout có ngăn kéo menu.
 */
export function useSidebarCollapse(onToggleMobile?: () => void) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(STORAGE_KEY) === '1');

  const toggle = useCallback(() => {
    setCollapsed((value) => {
      localStorage.setItem(STORAGE_KEY, value ? '0' : '1');
      return !value;
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const modifier = isMac ? event.metaKey : event.ctrlKey;
      if (!modifier || event.shiftKey || event.altKey || event.repeat || event.key.toLowerCase() !== 'b') return;
      // Trong trình soạn thảo văn bản, ⌘B / Ctrl+B là in đậm.
      if (event.target instanceof HTMLElement && event.target.isContentEditable) return;
      event.preventDefault();
      if (window.matchMedia('(min-width: 1024px)').matches) toggle();
      else onToggleMobile?.();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [toggle, onToggleMobile]);

  return { collapsed, toggle };
}
