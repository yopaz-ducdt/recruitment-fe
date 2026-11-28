import type { HTMLAttributes } from 'react'

type CardProps = HTMLAttributes<HTMLDivElement> & {
  interactive?: boolean
}

export function Card({
  interactive = false,
  className = '',
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-panel border border-line bg-surface shadow-panel ${
        interactive
          ? 'transition-[border-color,box-shadow,transform] duration-200 ease-out motion-safe:hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-panel-hover'
          : ''
      } ${className}`}
      {...props}
    />
  )
}
