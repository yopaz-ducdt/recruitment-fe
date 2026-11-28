import type { HTMLAttributes } from 'react'

type SpinnerProps = HTMLAttributes<HTMLSpanElement> & {
  size?: 'sm' | 'md' | 'lg'
}

const sizeClasses = {
  sm: 'size-3.5 border-2',
  md: 'size-4 border-2',
  lg: 'size-6 border-[3px]',
} satisfies Record<NonNullable<SpinnerProps['size']>, string>

export function Spinner({ size = 'md', className = '', ...props }: SpinnerProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 animate-spin rounded-full border-current border-r-transparent motion-reduce:animate-none ${sizeClasses[size]} ${className}`}
      {...props}
    />
  )
}
