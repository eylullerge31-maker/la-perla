import { cn } from '@/lib/utils'

interface CardProps {
  children: React.ReactNode
  className?: string
}

export function Card({ children, className }: CardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-xl overflow-hidden shadow-sm transition-all hover:shadow-md',
        className
      )}
    >
      {children}
    </div>
  )
}
