'use client'

import React, { createContext, useContext, useCallback } from 'react'

type FavoritesContextType = {
  refresh: () => void
}

const FavoritesContext = createContext<FavoritesContextType | null>(null)

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const refresh = useCallback(() => {
    window.dispatchEvent(new CustomEvent('favorites-changed'))
  }, [])
  return (
    <FavoritesContext.Provider value={{ refresh }}>
      {children}
    </FavoritesContext.Provider>
  )
}

export function useFavoritesRefresh() {
  const ctx = useContext(FavoritesContext)
  return ctx?.refresh ?? (() => {})
}
