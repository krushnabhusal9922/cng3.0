import { STORAGE_KEYS, readStorageJson, writeStorageJson } from './storage.js'

export const USERS_STORAGE_KEY = STORAGE_KEYS.USERS
export const SESSION_STORAGE_KEY = STORAGE_KEYS.SESSION
export const ADDED_STATIONS_STORAGE_KEY = STORAGE_KEYS.ADDED_STATIONS

export const DEMO_ACCOUNTS = [
  {
    id: 'demo-driver',
    name: 'Aarav Kulkarni',
    contact: 'driver@cngconnect.in',
    phone: '9876543210',
    password: 'driver123',
    role: 'driver',
    preferredCity: 'Pune & PCMC',
    defaultTankSizeKg: 10,
    isDemo: true,
  },
  {
    id: 'demo-admin',
    name: 'Meera Deshmukh',
    contact: 'admin@cngconnect.in',
    phone: '9999900001',
    password: 'admin123',
    role: 'admin',
    preferredCity: 'Pune & PCMC',
    defaultTankSizeKg: 14,
    isDemo: true,
  },
]

export const CITY_DEFAULT_COORDS = {
  'Pune & PCMC': { lat: 18.5204, lng: 73.8567 },
  'Mumbai MMR': { lat: 19.076, lng: 72.8777 },
  'Delhi NCR': { lat: 28.6139, lng: 77.209 },
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Ahmedabad: { lat: 23.0225, lng: 72.5714 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Kolkata: { lat: 22.5726, lng: 88.3639 },
  Jaipur: { lat: 26.9124, lng: 75.7873 },
  Lucknow: { lat: 26.8467, lng: 80.9462 },
}

export function sanitizeUser(user) {
  if (!user) return null
  return {
    id: user.id,
    name: user.name,
    contact: user.contact,
    role: user.role === 'admin' ? 'admin' : 'driver',
    preferredCity: user.preferredCity || 'All',
    defaultTankSizeKg: Number(user.defaultTankSizeKg) || 10,
    isDemo: Boolean(user.isDemo),
  }
}

export function loadStoredUsers() {
  const list = readStorageJson(USERS_STORAGE_KEY, [], Array.isArray)
  return list.filter(
    (u) =>
      u &&
      typeof u === 'object' &&
      typeof u.contact === 'string' &&
      typeof u.password === 'string',
  )
}

export function saveStoredUsers(users) {
  writeStorageJson(USERS_STORAGE_KEY, users)
}

export function loadStoredSession() {
  const parsed = readStorageJson(
    SESSION_STORAGE_KEY,
    null,
    (val) => Boolean(val && typeof val === 'object' && !Array.isArray(val)),
  )
  return parsed ? sanitizeUser(parsed) : null
}

export function saveStoredSession(user) {
  writeStorageJson(SESSION_STORAGE_KEY, user ? sanitizeUser(user) : null)
}

export function loadAddedStations() {
  const list = readStorageJson(ADDED_STATIONS_STORAGE_KEY, [], Array.isArray)
  return list.filter(
    (s) =>
      s &&
      typeof s === 'object' &&
      typeof s.id === 'string' &&
      typeof s.name === 'string' &&
      Number.isFinite(Number(s.lat)) &&
      Number.isFinite(Number(s.lng)),
  )
}

export function saveAddedStations(stations) {
  writeStorageJson(ADDED_STATIONS_STORAGE_KEY, stations)
}

export function normalizeContact(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
}

export function authenticateCredentials(contactInput, passwordInput, registeredUsers = []) {
  const normalized = normalizeContact(contactInput)
  const password = String(passwordInput ?? '')

  if (!normalized || !password) {
    return { ok: false, error: 'Please enter both your email/phone and password.' }
  }

  const allAccounts = [...DEMO_ACCOUNTS, ...registeredUsers]
  const matched = allAccounts.find(
    (acc) =>
      normalizeContact(acc.contact) === normalized ||
      (acc.phone && normalizeContact(acc.phone) === normalized),
  )

  if (!matched) {
    return {
      ok: false,
      error: 'No matching account found. Check your credentials or use Quick Demo Login below.',
    }
  }

  if (matched.password !== password) {
    return {
      ok: false,
      error: 'Incorrect password. For demo accounts use driver123 or admin123.',
    }
  }

  return { ok: true, user: sanitizeUser(matched) }
}

export function validateAndBuildAccount(payload, registeredUsers = []) {
  const name = String(payload.name ?? '').trim()
  const contact = String(payload.contact ?? '').trim()
  const normalized = normalizeContact(contact)
  const password = String(payload.password ?? '')
  const role = payload.role === 'admin' ? 'admin' : 'driver'
  const preferredCity = payload.preferredCity || 'Pune & PCMC'
  const defaultTankSizeKg = [8, 10, 14].includes(Number(payload.defaultTankSizeKg))
    ? Number(payload.defaultTankSizeKg)
    : 10

  if (name.length < 2) {
    return { ok: false, error: 'Please enter your full name (at least 2 characters).' }
  }
  if (normalized.length < 4) {
    return { ok: false, error: 'Please enter a valid email address or mobile number.' }
  }
  if (password.length < 4) {
    return { ok: false, error: 'Please choose a password with at least 4 characters.' }
  }

  const allAccounts = [...DEMO_ACCOUNTS, ...registeredUsers]
  const exists = allAccounts.some(
    (acc) =>
      normalizeContact(acc.contact) === normalized ||
      (acc.phone && normalizeContact(acc.phone) === normalized),
  )
  if (exists) {
    return {
      ok: false,
      error: 'An account with this email or phone already exists. Please sign in instead.',
    }
  }

  const newRecord = {
    id: `usr-${Date.now().toString(36)}`,
    name,
    contact,
    password,
    role,
    preferredCity,
    defaultTankSizeKg,
    isDemo: false,
    createdAt: new Date().toISOString(),
  }

  return {
    ok: true,
    record: newRecord,
    sessionUser: sanitizeUser(newRecord),
  }
}
