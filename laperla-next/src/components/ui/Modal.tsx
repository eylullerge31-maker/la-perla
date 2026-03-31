'use client'

import { useEffect } from 'react'
import { cn } from '@/lib/utils'

interface ModalProps {
  open: boolean
  onClose: () => void
  children: React.ReactNode
  className?: string
}

export function Modal({ open, onClose, children, className }: ModalProps) {
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  return (
    <div
      className={cn('fixed inset-0 z-200 flex items-center justify-center bg-rose-dark/70 backdrop-blur-sm opacity-0 pointer-events-none transition-opacity duration-300', open && 'opacity-100 pointer-events-auto')}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="presentation"
    >
      <div className={cn('bg-white rounded-xl overflow-hidden max-w-[90vw] max-h-[90vh] overflow-y-auto', className)}>
        {children}
      </div>
    </div>
  )
}
