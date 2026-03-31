import { cn } from '@/lib/utils'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'gold' | 'outline' | 'ghost'
  children: React.ReactNode
  className?: string
}

export function Button({ variant = 'gold', className, children, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        'px-6 py-3 text-xs font-semibold tracking-wider uppercase rounded transition-all',
        variant === 'gold' && 'bg-gradient-to-r from-gold to-gold-light text-brown hover:-translate-y-0.5 hover:shadow-lg',
        variant === 'outline' && 'border border-gold/35 text-gold-pale hover:border-gold hover:text-gold-light bg-transparent',
        variant === 'ghost' && 'bg-transparent text-rose-dark hover:bg-rose-pale/50',
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}
