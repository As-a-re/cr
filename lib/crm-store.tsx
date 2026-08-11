'use client'

import React, { createContext, useCallback, useContext, useState } from 'react'

export type NotificationType = 'ai' | 'order' | 'inventory' | 'reservation' | 'general' | 'system'

export interface AppNotification {
  id: string
  title: string
  message: string
  time: string
  type: NotificationType
}

type Role = 'Manager' | 'Server' | 'Chef' | 'Host' | 'Admin'

interface UIStoreType {
  activeRole: Role
  setActiveRole: (role: Role) => void
  activeLocation: string
  setActiveLocation: (loc: string) => void

  notifications: AppNotification[]
  addNotification: (title: string, message: string, type: NotificationType) => void
  clearNotifications: () => void
}

const UIContext = createContext<UIStoreType | undefined>(undefined)

let idCounter = 0
function localId() {
  idCounter += 1
  return `notif-${Date.now()}-${idCounter}`
}

export function CRMProvider({ children }: { children: React.ReactNode }) {
  const [activeRole, setActiveRole] = useState<Role>('Manager')
  const [activeLocation, setActiveLocation] = useState('Main')
  const [notifications, setNotifications] = useState<AppNotification[]>([])

  const addNotification = useCallback((title: string, message: string, type: NotificationType) => {
    setNotifications((prev) => [{ id: localId(), title, message, time: 'Just now', type }, ...prev].slice(0, 30))
  }, [])

  const clearNotifications = useCallback(() => setNotifications([]), [])

  return (
    <UIContext.Provider
      value={{
        activeRole,
        setActiveRole,
        activeLocation,
        setActiveLocation,
        notifications,
        addNotification,
        clearNotifications,
      }}
    >
      {children}
    </UIContext.Provider>
  )
}

/** UI-only state: current role/location + in-app notification feed. Domain
 * data (customers, orders, reservations, etc.) is fetched from the database
 * via server actions in app/actions/*, not from this store. */
export function useCRM() {
  const context = useContext(UIContext)
  if (!context) {
    throw new Error('useCRM must be used within a CRMProvider')
  }
  return context
}
