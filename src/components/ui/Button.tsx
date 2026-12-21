import { type ButtonHTMLAttributes } from 'react'
import { Spinner } from './Spinner'

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-white shadow-sm hover:bg-primary-hover active:bg-primary-strong',
  secondary: 'bg-ai text-white shadow-sm hover:bg-ai/90 active:bg-ai/80',
  outline:
    'border border-primary bg-surface text-primary hover:bg-primary-soft',
  ghost: 'text-muted hover:bg-surface-muted hover:text-ink',
  danger: 'bg-danger text-white shadow-sm hover:bg-danger/90 active:bg-danger/80',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 gap-2 whitespace-nowrap px-3 text-xs tracking-[0.15px]',
  md: 'h-10 gap-2 px-4 text-sm tracking-[0.175px]',
  lg: 'h-11 gap-2.5 px-5 text-base tracking-[0.175px]',
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={`inline-flex items-center justify-center rounded-control font-semibold leading-none transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-55 motion-safe:active:scale-[0.98] ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {isLoading && <Spinner size="sm" />}
      {children}
    </button>
  )
}
