import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {
  label: string
  error?: string
  hint?: string
  trailing?: ReactNode
  ref?: Ref<HTMLInputElement>
  className?: string
}

export function TextField({ label, error, hint, trailing, className = '', ref, ...inputProps }: TextFieldProps) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error ?? hint

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-ink-300">
        {label}
      </label>
      <div className="relative">
        <input
          {...inputProps}
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={`h-16 w-full rounded-2xl border bg-ink-900 px-4 text-lg text-ink-100 placeholder:text-ink-500 transition-colors outline-none focus-visible:border-signal-400 focus-visible:ring-4 focus-visible:ring-signal-400/20 disabled:opacity-60 ${
            error ? 'border-alert-400' : 'border-ink-700'
          } ${trailing ? 'pr-20' : ''}`}
        />
        {trailing && <div className="absolute inset-y-0 right-0 flex items-center pr-1">{trailing}</div>}
      </div>
      {message && (
        <p id={messageId} className={`mt-2 text-sm ${error ? 'text-alert-400' : 'text-ink-500'}`}>
          {message}
        </p>
      )}
    </div>
  )
}
