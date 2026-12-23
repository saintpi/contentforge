import { useContext } from 'react'

import { StoreContext } from './storeContext'
import type { Store } from './storeContext'

export function useStore(): Store {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
