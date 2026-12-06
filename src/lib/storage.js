/**
 * Centralized localStorage keys and resilient JSON storage helpers.
 * All operations guard against SSR, missing storage, quota exceeded, or corrupt JSON.
 */

export const STORAGE_KEYS = {
  STATION_OVERRIDES: 'cng_connect_v2_station_overrides',
  ADDED_STATIONS: 'cng_connect_v2_added_stations',
  BOOKINGS: 'cng_connect_v2_bookings',
  USERS: 'cng_connect_v2_users',
  SESSION: 'cng_connect_v2_session',
  NOTIFICATIONS: 'cng_connect_v2_notifications',
}

function getSafeLocalStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    return window.localStorage
  } catch {
    return null
  }
}

/**
 * Reads and parses JSON from localStorage with optional validation guard.
 * Returns fallback if storage is unavailable, empty, or corrupted.
 */
export function readStorageJson(key, fallback, validator = null) {
  const storage = getSafeLocalStorage()
  if (!storage) return fallback

  try {
    const raw = storage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    if (validator && !validator(parsed)) return fallback
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

/**
 * Writes a JSON-serializable value to localStorage, removing the key when empty/null.
 */
export function writeStorageJson(key, value) {
  const storage = getSafeLocalStorage()
  if (!storage) return

  const isEmptyArray = Array.isArray(value) && value.length === 0
  const isEmptyObject =
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === 0

  try {
    if (value == null || isEmptyArray || isEmptyObject) {
      storage.removeItem(key)
    } else {
      storage.setItem(key, JSON.stringify(value))
    }
  } catch {
    // Ignore storage quota or restricted-mode errors gracefully
  }
}

/**
 * Removes an array of keys from localStorage safely.
 */
export function removeStorageKeys(keys = []) {
  const storage = getSafeLocalStorage()
  if (!storage) return

  try {
    keys.forEach((key) => {
      if (key) storage.removeItem(key)
    })
  } catch {
    // Ignore storage errors gracefully
  }
}
