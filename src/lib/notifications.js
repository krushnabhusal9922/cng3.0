import { STORAGE_KEYS, readStorageJson, writeStorageJson } from './storage.js'

const MAX_STORED_NOTIFICATIONS = 25

/**
 * Initial smart alerts restored cleanly on fresh load and Reset Demo Data.
 */
export function getDefaultSmartNotifications() {
  const now = Date.now()
  return [
    {
      id: 'notif-default-pressure',
      title: 'Full-Fill Tip (>=200 bar)',
      message:
        'Pumps >=200 bar deliver ~100% tank fill. Use ">=200 bar Only" filter before peak hours.',
      type: 'tip',
      category: 'smart-tip',
      stationId: 'cng-01',
      read: false,
      createdAt: new Date(now - 5 * 60 * 1000).toISOString(),
    },
    {
      id: 'notif-default-rush',
      title: 'Peak Rush Queue Watch',
      message:
        'City hubs often peak 9–11 AM & 6–9 PM (15–25m waits). Reserve an Express Slot Pass early.',
      type: 'warning',
      category: 'rush-hour',
      stationId: null,
      read: false,
      createdAt: new Date(now - 18 * 60 * 1000).toISOString(),
    },
    {
      id: 'notif-default-corridor',
      title: 'Corridor Detour Automation',
      message:
        'Try Route Corridor Mode to rank stations with lowest +km detour along your active trip.',
      type: 'info',
      category: 'feature',
      stationId: null,
      read: true,
      createdAt: new Date(now - 45 * 60 * 1000).toISOString(),
    },
  ]
}

export function loadStoredNotifications() {
  const list = readStorageJson(
    STORAGE_KEYS.NOTIFICATIONS,
    getDefaultSmartNotifications(),
    (val) => Array.isArray(val) && val.length > 0,
  )
  const sanitized = list.filter(
    (item) => item && typeof item === 'object' && typeof item.id === 'string' && typeof item.title === 'string',
  )
  return sanitized.length > 0 ? sanitized : getDefaultSmartNotifications()
}

export function saveStoredNotifications(items) {
  writeStorageJson(STORAGE_KEYS.NOTIFICATIONS, items)
}

export function createNotificationEntry({
  title,
  message,
  type = 'info',
  category = 'system',
  stationId = null,
  read = false,
}) {
  return {
    id: `notif-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 900)}`,
    title: String(title ?? 'CNG Alert'),
    message: String(message ?? ''),
    type,
    category,
    stationId,
    read: Boolean(read),
    createdAt: new Date().toISOString(),
  }
}

export function appendNotificationItem(list, entry) {
  const safeList = Array.isArray(list) ? list : []
  const deduplicated = safeList.filter(
    (item) =>
      !(
        !item.read &&
        item.title === entry.title &&
        item.message === entry.message &&
        item.stationId === entry.stationId
      ),
  )
  return [entry, ...deduplicated].slice(0, MAX_STORED_NOTIFICATIONS)
}

/**
 * Formats ISO timestamp into a concise relative age label cleanly without throwing on invalid dates.
 */
export function formatNotificationAge(isoTimestamp) {
  try {
    const ts = new Date(isoTimestamp).getTime()
    if (!Number.isFinite(ts)) return 'Just now'
    const diffMins = Math.max(0, Math.floor((Date.now() - ts) / 60000))
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    return `${Math.floor(diffHours / 24)}d ago`
  } catch {
    return 'Just now'
  }
}
