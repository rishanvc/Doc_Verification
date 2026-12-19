import { useCallback, useEffect, useState } from 'react'
import { notificationService } from '../services/notificationService'
import { NOTIFICATION_POLL_MS } from '../utils/constants'

/**
 * Polls the unread notification count every 30 s and whenever the tab regains focus.
 * (Polling is the simple way to get "near real-time" updates without WebSockets.)
 * Other components can call window.dispatchEvent(new Event('notifications:changed')) to refresh it.
 */
export function useUnreadCount() {
  const [count, setCount] = useState(0)

  const refresh = useCallback(() => {
    notificationService.unreadCount().then(setCount).catch(() => {})
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(() => document.visibilityState === 'visible' && refresh(), NOTIFICATION_POLL_MS)
    window.addEventListener('focus', refresh)
    window.addEventListener('notifications:changed', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('notifications:changed', refresh)
    }
  }, [refresh])

  return { count, refresh }
}
