import { cn } from '@/lib/utils'

interface BadgeProps {
  variant?: 'new' | 'sale'
  children: React.ReactNode
  className?: string
}

export function Badge({ variant = 'new', className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        'absolute top-2.5 left-2.5 text-[8px] tracking-wider uppercase px-2.5 py-1 font-bold rounded',
        variant === 'new' && 'bg-brown text-gold-pale',
        variant === 'sale' && 'bg-gold text-brown',
        className
      )}
    >
      {children}
    </span>
  )
}
