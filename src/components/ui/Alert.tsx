import React from 'react';

export interface AlertProps {
  type?: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  message: string;
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({
  type = 'info',
  title,
  message,
  className = '',
}) => {
  const styles = {
    success: 'bg-success-soft text-success border-success/30',
    error: 'bg-danger-soft text-danger border-danger/30',
    warning: 'bg-warning-soft text-warning border-warning/30',
    info: 'bg-primary-soft text-primary border-primary/30',
  }[type];

  return (
    <div
      role="alert"
      className={`rounded-control border p-3.5 text-sm ${styles} ${className}`}
    >
      {title && <h4 className="font-semibold mb-1">{title}</h4>}
      <p>{message}</p>
    </div>
  );
};
