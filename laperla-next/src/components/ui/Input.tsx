import { cn } from '@/lib/utils'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  className?: string
}

export function Input({ label, error, className, ...props }: InputProps) {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-xs font-medium text-rose-dark tracking-wider uppercase">
          {label}
        </label>
      )}
      <input
        className={cn(
          'w-full px-4 py-3 border rounded-lg text-sm transition-colors',
          'border-rose-pale focus:border-rose-dark focus:outline-none focus:ring-1 focus:ring-rose-dark',
          error && 'border-red-400',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}
