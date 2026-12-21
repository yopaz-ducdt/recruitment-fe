import { forwardRef, useId, type SelectHTMLAttributes } from 'react'

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string
  hint?: string
  error?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    id: providedId,
    label,
    hint,
    error,
    className = '',
    required,
    'aria-describedby': ariaDescribedBy,
    children,
    ...props
  },
  ref,
) {
  const generatedId = useId()
  const id = providedId ?? generatedId
  const messageId = `${id}-message`
  const describedBy =
    [ariaDescribedBy, hint || error ? messageId : undefined]
      .filter(Boolean)
      .join(' ') || undefined

  return (
    <div className="grid content-start gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-ink">
          {label}
          {required && (
            <span aria-hidden="true" className="ml-1 text-danger">
              *
            </span>
          )}
        </label>
      )}
      <select
        ref={ref}
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`h-10 w-full rounded-control border bg-surface px-3.5 text-sm text-ink shadow-sm outline-none transition-[border-color,box-shadow] duration-200 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted ${
          error ? 'border-danger focus:border-danger focus:ring-danger/10' : 'border-line'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {(hint || error) && (
        <p
          id={messageId}
          className={`text-xs leading-5 ${error ? 'text-danger' : 'text-muted'}`}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  )
})
