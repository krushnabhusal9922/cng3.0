import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import stationsData from './data/stations.json'
import AppHeader from './components/AppHeader.jsx'
import StationFiltersBar from './components/StationFiltersBar.jsx'
import ToastStack from './components/ToastStack.jsx'
import MapView from './components/MapView.jsx'
import StationList from './components/StationList.jsx'
import StationDetail from './components/StationDetail.jsx'
import AssistantDrawer from './components/AssistantDrawer.jsx'
import BookingModal from './components/BookingModal.jsx'
import BookingsDrawer from './components/BookingsDrawer.jsx'
import HomeView from './components/HomeView.jsx'
import { LoginView, RegisterView } from './components/AuthViews.jsx'
import AdminView from './components/AdminView.jsx'
import {
  DEMO_ACCOUNTS,
  authenticateCredentials,
  loadAddedStations,
  loadStoredSession,
  loadStoredUsers,
  sanitizeUser,
  saveAddedStations,
  saveStoredSession,
  saveStoredUsers,
  validateAndBuildAccount,
} from './lib/auth.js'
import { attachTankEstimates, computeGeoScoredStations } from './lib/formatting.js'
import { CITIES, LANDMARK_PRESETS, getDefaultPairForCity } from './lib/presets.js'
import { DEFAULT_NEARBY_RADIUS_KM, estimateRoadEta, haversineKm } from './lib/routing.js'
import { EXPRESS_CORRIDOR_SCENARIO, MORNING_RUSH_SCENARIO } from './lib/scenarios.js'
import {
  TANK_SIZES_KG,
  calculateTankCostAndSavings,
  computePriceAverages,
} from './lib/scoring.js'
import {
  appendNotificationItem,
  createNotificationEntry,
  getDefaultSmartNotifications,
  loadStoredNotifications,
  saveStoredNotifications,
} from './lib/notifications.js'
import { STORAGE_KEYS, readStorageJson, removeStorageKeys, writeStorageJson } from './lib/storage.js'

const VALID_VIEWS = ['home', 'stations', 'admin', 'login', 'register']

function filterAndSortStations(
  stations,
  {
    selectedCity,
    isNearbyFilterActive,
    corridorMode,
    startPoint,
    destinationPoint,
    onlyFullPressure,
    maxWaitMins,
    only24x7,
    onlyCommercial,
    selectedPayments,
    sortBy,
  },
) {
  const filtered = stations.filter((station) => {
    if (selectedCity !== 'All' && station.city !== selectedCity) return false
    if (isNearbyFilterActive && Number(station.distanceKm) > DEFAULT_NEARBY_RADIUS_KM) return false
    if (
      corridorMode &&
      startPoint &&
      destinationPoint &&
      station.corridor &&
      !station.corridor.withinCorridor
    ) {
      return false
    }
    if (onlyFullPressure && station.pressureBar < 200) return false
    if (maxWaitMins !== 'all' && station.waitMins > Number(maxWaitMins)) return false
    if (only24x7 && !station.is24x7) return false
    if (onlyCommercial && !station.hasCommercialLane) return false
    if (
      selectedPayments.length > 0 &&
      !selectedPayments.every((mode) => station.payments.includes(mode))
    ) {
      return false
    }
    return true
  })

  return filtered.sort((a, b) => {
    switch (sortBy) {
      case 'fastest':
        return a.scoreInfo.totalTimeMins - b.scoreInfo.totalTimeMins
      case 'price':
        return a.pricePerKg - b.pricePerKg || b.scoreInfo.score - a.scoreInfo.score
      case 'pressure':
        return b.pressureBar - a.pressureBar || b.scoreInfo.score - a.scoreInfo.score
      case 'nearest':
        return Number(a.distanceKm) - Number(b.distanceKm)
      case 'score':
      default:
        return b.scoreInfo.score - a.scoreInfo.score
    }
  })
}

function getInitialViewFromHash() {
  try {
    const hash = window.location.hash.replace(/^#/, '').toLowerCase()
    return VALID_VIEWS.includes(hash) ? hash : 'home'
  } catch {
    return 'home'
  }
}

function getInitialProfileState() {
  const session = loadStoredSession()
  const city =
    session?.preferredCity && CITIES.includes(session.preferredCity)
      ? session.preferredCity
      : 'All'
  const tank = TANK_SIZES_KG.includes(Number(session?.defaultTankSizeKg))
    ? Number(session.defaultTankSizeKg)
    : 10
  const pair = getDefaultPairForCity(city === 'All' ? 'Pune & PCMC' : city)
  return { session, city, tank, pair }
}

export default function App() {
  const defaultPair = getDefaultPairForCity('Pune & PCMC')
  const [initialProfile] = useState(getInitialProfileState)

  // Discovery, location & corridor state
  const [selectedCity, setSelectedCity] = useState(initialProfile.city)
  const [tankSizeKg, setTankSizeKg] = useState(initialProfile.tank)
  const [selectedPresetId, setSelectedPresetId] = useState(initialProfile.pair.start.id)
  const [gpsLocation, setGpsLocation] = useState(null)
  const [geoStatus, setGeoStatus] = useState({ loading: false, error: '' })
  const [corridorMode, setCorridorMode] = useState(false)
  const [corridorStartId, setCorridorStartId] = useState(initialProfile.pair.start.id)
  const [corridorDestId, setCorridorDestId] = useState(initialProfile.pair.destination.id)
  const [maxDetourKm, setMaxDetourKm] = useState(12)

  // Station filter & sort state
  const [onlyFullPressure, setOnlyFullPressure] = useState(false)
  const [maxWaitMins, setMaxWaitMins] = useState('all')
  const [selectedPayments, setSelectedPayments] = useState([])
  const [only24x7, setOnly24x7] = useState(false)
  const [onlyCommercial, setOnlyCommercial] = useState(false)
  const [sortBy, setSortBy] = useState('score')
  const [forceShowAllIndia, setForceShowAllIndia] = useState(false)

  // Navigation, client-side auth, custom stations, telemetry overrides & bookings
  const [activeView, setActiveView] = useState(getInitialViewFromHash)
  const [registeredUsers, setRegisteredUsers] = useState(loadStoredUsers)
  const [currentUser, setCurrentUser] = useState(initialProfile.session)
  const [addedStations, setAddedStations] = useState(loadAddedStations)
  const [stationOverrides, setStationOverrides] = useState(() => {
    const raw = readStorageJson(
      STORAGE_KEYS.STATION_OVERRIDES,
      {},
      (val) => Boolean(val && typeof val === 'object' && !Array.isArray(val)),
    )
    const sanitized = {}
    Object.entries(raw).forEach(([stationId, entry]) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return
      const clean = { ...entry }
      if (entry.pricePerKg !== undefined && Number.isFinite(Number(entry.pricePerKg))) {
        clean.pricePerKg = Number(entry.pricePerKg)
      } else {
        delete clean.pricePerKg
      }
      if (entry.pressureBar !== undefined && Number.isFinite(Number(entry.pressureBar))) {
        clean.pressureBar = Number(entry.pressureBar)
      } else {
        delete clean.pressureBar
      }
      if (entry.waitMins !== undefined && Number.isFinite(Number(entry.waitMins))) {
        clean.waitMins = Math.max(0, Number(entry.waitMins))
      } else {
        delete clean.waitMins
      }
      sanitized[stationId] = clean
    })
    return sanitized
  })
  const [bookings, setBookings] = useState(() =>
    readStorageJson(STORAGE_KEYS.BOOKINGS, [], Array.isArray).filter(
      (b) => b && typeof b === 'object' && typeof b.id === 'string' && typeof b.stationId === 'string',
    ),
  )
  const [activeDemoScenario, setActiveDemoScenario] = useState('')
  const [resetNotice, setResetNotice] = useState('')
  const [notifications, setNotifications] = useState(loadStoredNotifications)
  const [toasts, setToasts] = useState([])
  const toastTimersRef = useRef(new Map())

  // Selection, modals & slide-over drawers
  const [selectedStationId, setSelectedStationId] = useState(stationsData[0]?.id ?? null)
  const [detailsStationId, setDetailsStationId] = useState(null)
  const [bookingStationId, setBookingStationId] = useState(null)
  const [bookingsDrawerOpen, setBookingsDrawerOpen] = useState(false)
  const [assistantOpen, setAssistantOpen] = useState(false)

  const navigateTo = (view) => {
    if (!VALID_VIEWS.includes(view)) return
    setActiveView(view)
    try {
      if (window.location.hash !== `#${view}`) {
        window.location.hash = view
      }
    } catch {
      // Ignore restricted history/hash environments
    }
  }

  useEffect(() => {
    const handleHashChange = () => setActiveView(getInitialViewFromHash())
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => saveStoredUsers(registeredUsers), [registeredUsers])
  useEffect(() => saveStoredSession(currentUser), [currentUser])
  useEffect(() => saveAddedStations(addedStations), [addedStations])
  useEffect(() => writeStorageJson(STORAGE_KEYS.STATION_OVERRIDES, stationOverrides), [stationOverrides])
  useEffect(() => writeStorageJson(STORAGE_KEYS.BOOKINGS, bookings), [bookings])

  useEffect(() => saveStoredNotifications(notifications), [notifications])

  useEffect(() => {
    const timersMap = toastTimersRef.current
    return () => {
      timersMap.forEach((timerId) => clearTimeout(timerId))
      timersMap.clear()
    }
  }, [])

  const dismissToast = (toastId) => {
    const timer = toastTimersRef.current.get(toastId)
    if (timer) {
      clearTimeout(timer)
      toastTimersRef.current.delete(toastId)
    }
    setToasts((prev) => prev.filter((t) => t.id !== toastId))
  }

  const pushToast = ({ title, message = '', type = 'success', durationMs = 4200 }) => {
    const id = `toast-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 900)}`
    const toast = { id, title, message, type }

    setToasts((prev) => {
      const existing = prev.find((t) => t.title === title && t.message === message)
      if (existing) {
        const oldTimer = toastTimersRef.current.get(existing.id)
        if (oldTimer) {
          clearTimeout(oldTimer)
          toastTimersRef.current.delete(existing.id)
        }
      }
      const filtered = prev.filter((t) => !(t.title === title && t.message === message))
      return [toast, ...filtered].slice(0, 4)
    })

    const timerId = setTimeout(() => {
      toastTimersRef.current.delete(toast.id)
      setToasts((prev) => prev.filter((t) => t.id !== toast.id))
    }, durationMs)
    toastTimersRef.current.set(toast.id, timerId)
  }

  const pushSmartAlert = (alertInput) => {
    const entry = createNotificationEntry(alertInput)
    setNotifications((prev) => appendNotificationItem(prev, entry))
    return entry
  }

  const notifyAction = ({
    title,
    message = '',
    type = 'success',
    category = 'activity',
    stationId = null,
    addToFeed = true,
  }) => {
    pushToast({ title, message, type })
    if (addToFeed) {
      pushSmartAlert({ title, message, type, category, stationId, read: false })
    }
  }

  const handleMarkNotificationRead = (notificationId) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === notificationId ? { ...item, read: true } : item)),
    )
  }

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })))
  }

  const activeBookingsByStation = useMemo(() => {
    const map = {}
    bookings.forEach((b) => {
      if (b.status === 'Confirmed') {
        if (!map[b.stationId]) map[b.stationId] = []
        map[b.stationId].push(b)
      }
    })
    return map
  }, [bookings])

  const allBaseStations = useMemo(
    () => [...addedStations, ...stationsData],
    [addedStations],
  )

  // Merge user/admin live telemetry overrides + active online slot counts onto station records
  const liveStations = useMemo(() => {
    return allBaseStations.map((station) => {
      const override = stationOverrides[station.id]
      const activeForStation = activeBookingsByStation[station.id] ?? []
      const bookedSlotCount = activeForStation.length

      const mergedBase = override
        ? {
          ...station,
          ...override,
          activeNozzles:
            override.status === 'Maintenance'
              ? 0
              : station.activeNozzles > 0
                ? station.activeNozzles
                : 4,
          isReported: true,
        }
        : station

      const safeWaitBase = Number.isFinite(Number(mergedBase.waitMins))
        ? Math.max(0, Number(mergedBase.waitMins))
        : Math.max(0, Number(station.waitMins) || 0)

      return {
        ...mergedBase,
        pricePerKg: Number.isFinite(Number(mergedBase.pricePerKg))
          ? Number(mergedBase.pricePerKg)
          : station.pricePerKg,
        pressureBar: Number.isFinite(Number(mergedBase.pressureBar))
          ? Number(mergedBase.pressureBar)
          : station.pressureBar,
        baseWaitMins: safeWaitBase,
        bookedSlotCount,
        waitMins: safeWaitBase + bookedSlotCount * 2,
      }
    })
  }, [allBaseStations, stationOverrides, activeBookingsByStation])

  const handleSubmitStationReport = (stationId, updates) => {
    setStationOverrides((prev) => ({
      ...prev,
      [stationId]: {
        pricePerKg: updates.pricePerKg,
        pressureBar: updates.pressureBar,
        waitMins: updates.waitMins,
        status: updates.status,
        lastVerifiedMinsAgo: 0,
      },
    }))

    const target = allBaseStations.find((s) => s.id === stationId)
    const stationName = target?.name ?? stationId
    const hasPressureWarn =
      updates.pressureBar < 180 || updates.status === 'Low Pressure'
    const hasQueueOrOutageWarn =
      updates.waitMins >= 20 || updates.status === 'Maintenance'

    if (hasPressureWarn) {
      notifyAction({
        title: `Low Pressure Alert (<180 bar): ${stationName}`,
        message: `${updates.pressureBar} bar (${updates.status}) • ₹${Number(updates.pricePerKg).toFixed(2)}/kg • ${updates.waitMins}m wait. Consider >=200 bar pumps.`,
        type: 'warning',
        category: 'pressure-alert',
        stationId,
      })
    } else if (hasQueueOrOutageWarn) {
      notifyAction({
        title: `Queue / Status Watch: ${stationName}`,
        message: `${updates.status} (${updates.waitMins}m wait) • ${updates.pressureBar} bar • ₹${Number(updates.pricePerKg).toFixed(2)}/kg.`,
        type: updates.status === 'Maintenance' ? 'alert' : 'warning',
        category: 'queue-alert',
        stationId,
      })
    } else {
      notifyAction({
        title: `Telemetry Updated: ${stationName}`,
        message: `₹${Number(updates.pricePerKg).toFixed(2)}/kg • ${updates.pressureBar} bar • ${updates.waitMins}m wait (${updates.status})`,
        type: 'success',
        category: 'telemetry',
        stationId,
      })
    }
  }

  const handleAddStation = (stationInput) => {
    const newStation = {
      id: `cng-custom-${Date.now().toString(36)}`,
      name: stationInput.name,
      operator: stationInput.operator,
      city: stationInput.city,
      address: stationInput.address,
      lat: stationInput.lat,
      lng: stationInput.lng,
      pricePerKg: stationInput.pricePerKg,
      pressureBar: stationInput.pressureBar,
      waitMins: stationInput.waitMins,
      status: stationInput.status,
      activeNozzles: stationInput.activeNozzles,
      hasCommercialLane: Boolean(stationInput.hasCommercialLane),
      payments: stationInput.payments,
      is24x7: Boolean(stationInput.is24x7),
      amenities: ['Air & Nitrogen', 'Drinking Water'],
      lastVerifiedMinsAgo: 0,
      isCustomAdded: true,
    }
    setAddedStations((prev) => [newStation, ...prev])
    setSelectedStationId(newStation.id)
    notifyAction({
      title: `Station Added: ${newStation.name}`,
      message: `${newStation.city} • ₹${newStation.pricePerKg.toFixed(2)}/kg • ${newStation.pressureBar} bar (${newStation.status})`,
      type: 'success',
      category: 'admin',
      stationId: newStation.id,
    })
    return newStation
  }

  const handleRemoveAddedStation = (stationId) => {
    const removed = addedStations.find((s) => s.id === stationId)
    setAddedStations((prev) => prev.filter((s) => s.id !== stationId))
    setStationOverrides((prev) => {
      if (!prev[stationId]) return prev
      const next = { ...prev }
      delete next[stationId]
      return next
    })
    if (selectedStationId === stationId) {
      setSelectedStationId(stationsData[0]?.id ?? null)
    }
    notifyAction({
      title: 'Custom Station Removed',
      message: removed ? `Removed ${removed.name} from live dataset.` : 'Station removed.',
      type: 'info',
      category: 'admin',
    })
  }

  const handleConfirmBooking = ({
    station,
    slotWindow,
    vehicleCategory,
    inputMode,
    targetKg,
    estimatedCost,
    pressureBar,
    fillPercent,
  }) => {
    const uniqueSuffix = Math.floor(100 + Math.random() * 900)
    const timeCode = Date.now().toString(36).toUpperCase().slice(-5)
    const newPass = {
      id: `CNG-${timeCode}-${uniqueSuffix}`,
      stationId: station.id,
      stationName: station.name,
      city: station.city,
      operator: station.operator,
      address: station.address,
      slotWindow,
      vehicleCategory,
      inputMode,
      targetKg,
      estimatedCost,
      pressureBar,
      fillPercent,
      mapsUrl: station.mapsUrl,
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    }
    setBookings((prev) => [newPass, ...prev])
    notifyAction({
      title: `Slot Confirmed (${newPass.id})`,
      message: `${station.name} • ${slotWindow} (${targetKg} kg • ₹${Math.round(estimatedCost)})`,
      type: 'success',
      category: 'booking',
      stationId: station.id,
    })
    return newPass
  }

  const handleCancelBooking = (bookingId) => {
    const targetBooking = bookings.find((b) => b.id === bookingId)
    if (!targetBooking || targetBooking.status === 'Cancelled') return
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'Cancelled' } : b)),
    )
    notifyAction({
      title: `Booking Cancelled (${bookingId})`,
      message: `${targetBooking.stationName} priority slot released.`,
      type: 'warning',
      category: 'booking',
      stationId: targetBooking.stationId ?? null,
    })
  }

  const resetFilters = useCallback(() => {
    setOnlyFullPressure(false)
    setMaxWaitMins('all')
    setSelectedPayments([])
    setOnly24x7(false)
    setOnlyCommercial(false)
  }, [])

  // Restore clean initial demo state: telemetry, custom stations, bookings, alerts, scenarios & auth
  const handleResetDemoData = () => {
    toastTimersRef.current.forEach((timerId) => clearTimeout(timerId))
    toastTimersRef.current.clear()
    setToasts([])
    setStationOverrides({})
    setAddedStations([])
    setBookings([])
    setRegisteredUsers([])
    setCurrentUser(null)
    setActiveDemoScenario('')
    setSelectedCity('All')
    setTankSizeKg(10)
    setGpsLocation(null)
    setGeoStatus({ loading: false, error: '' })
    setSelectedPresetId(defaultPair.start.id)
    setCorridorMode(false)
    setCorridorStartId(defaultPair.start.id)
    setCorridorDestId(defaultPair.destination.id)
    setMaxDetourKm(12)
    setForceShowAllIndia(false)
    setSortBy('score')
    resetFilters()
    setDetailsStationId(null)
    setBookingStationId(null)
    setSelectedStationId(stationsData[0]?.id ?? null)
    setNotifications(getDefaultSmartNotifications())
    setResetNotice('Demo stations, bookings, scenarios, and session restored to initial state.')
    removeStorageKeys(Object.values(STORAGE_KEYS))
    pushToast({
      title: 'Demo Data Reset',
      message: 'Default stations, bookings, alerts, and session restored cleanly.',
      type: 'info',
    })
  }

  const handleCityChange = (city) => {
    setSelectedCity(city)
    setForceShowAllIndia(false)
    const pair = getDefaultPairForCity(city)
    if (!gpsLocation) {
      setSelectedPresetId(pair.start.id)
    }
    setCorridorStartId(pair.start.id)
    setCorridorDestId(pair.destination.id)
  }

  const handleApplyMorningRush = () => {
    const pair = getDefaultPairForCity(MORNING_RUSH_SCENARIO.city)
    setStationOverrides((prev) => ({ ...prev, ...MORNING_RUSH_SCENARIO.overrides }))
    setCorridorMode(false)
    setSelectedCity(MORNING_RUSH_SCENARIO.city)
    setForceShowAllIndia(false)
    setGpsLocation(null)
    setSelectedPresetId(pair.start.id)
    setCorridorStartId(pair.start.id)
    setCorridorDestId(pair.destination.id)
    setSortBy('score')
    resetFilters()
    setSelectedStationId(MORNING_RUSH_SCENARIO.selectedStationId)
    setActiveDemoScenario(MORNING_RUSH_SCENARIO.id)
    setResetNotice(MORNING_RUSH_SCENARIO.notice)
    notifyAction({
      title: 'Morning Rush Scenario Active',
      message: 'Wakdewadi & Sion-BKC flagged <180 bar; Hinjewadi & Hadapsar >=216 bar prioritized.',
      type: 'warning',
      category: 'rush-hour',
      stationId: 'cng-02',
    })
    navigateTo('stations')
  }

  const handleApplyExpressCorridor = () => {
    const pair = getDefaultPairForCity(EXPRESS_CORRIDOR_SCENARIO.corridorCity)
    setStationOverrides((prev) => ({ ...prev, ...EXPRESS_CORRIDOR_SCENARIO.overrides }))
    setSelectedCity(EXPRESS_CORRIDOR_SCENARIO.city)
    setForceShowAllIndia(false)
    setGpsLocation(null)
    setSelectedPresetId(pair.start.id)
    setCorridorStartId(pair.start.id)
    setCorridorDestId(pair.destination.id)
    setMaxDetourKm(EXPRESS_CORRIDOR_SCENARIO.maxDetourKm)
    setCorridorMode(true)
    setSortBy('score')
    resetFilters()
    setSelectedStationId(EXPRESS_CORRIDOR_SCENARIO.selectedStationId)
    setActiveDemoScenario(EXPRESS_CORRIDOR_SCENARIO.id)
    setResetNotice(EXPRESS_CORRIDOR_SCENARIO.notice)
    notifyAction({
      title: 'Express Corridor Enabled',
      message: 'Shivajinagar → Magarpatta route active (+12 km detour radius).',
      type: 'success',
      category: 'corridor',
      stationId: 'cng-04',
    })
    navigateTo('stations')
  }

  const handleApplyProfileDefaults = () => {
    if (!currentUser) return
    if (TANK_SIZES_KG.includes(Number(currentUser.defaultTankSizeKg))) {
      setTankSizeKg(Number(currentUser.defaultTankSizeKg))
    }
    handleCityChange(currentUser.preferredCity || 'All')
  }

  const applySessionUser = (user, nextView = null, isNewRegistration = false) => {
    const clean = sanitizeUser(user)
    setCurrentUser(clean)
    setResetNotice('')
    if (clean && TANK_SIZES_KG.includes(Number(clean.defaultTankSizeKg))) {
      setTankSizeKg(Number(clean.defaultTankSizeKg))
    }
    if (clean?.preferredCity) {
      handleCityChange(clean.preferredCity)
    }
    notifyAction({
      title: isNewRegistration
        ? `Account Registered (${clean.role})`
        : `Signed In: ${clean.name}`,
      message: `Defaults synced: ${clean.preferredCity === 'All' ? 'All India' : clean.preferredCity} • ${clean.defaultTankSizeKg}kg tank`,
      type: 'success',
      category: 'auth',
    })
    navigateTo(nextView ?? (clean?.role === 'admin' ? 'admin' : 'stations'))
  }

  const handleLoginCredentials = (contact, password) => {
    const result = authenticateCredentials(contact, password, registeredUsers)
    if (!result.ok) return result
    applySessionUser(result.user)
    return { ok: true }
  }

  const handleQuickDemoLogin = (role, targetView = null) => {
    const template = DEMO_ACCOUNTS.find((acc) => acc.role === role) ?? DEMO_ACCOUNTS[0]
    applySessionUser(template, targetView ?? (role === 'admin' ? 'admin' : 'stations'))
  }

  const handleRegisterAccount = (payload) => {
    const result = validateAndBuildAccount(payload, registeredUsers)
    if (!result.ok) return result
    setRegisteredUsers((prev) => [...prev, result.record])
    applySessionUser(result.sessionUser, null, true)
    return { ok: true }
  }

  const handleUseMyLocation = () => {
    if (!navigator?.geolocation) {
      setGeoStatus({ loading: false, error: 'Geolocation is not supported in this browser.' })
      return
    }
    setGeoStatus({ loading: true, error: '' })
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsLocation({
          lat: Number(position.coords.latitude.toFixed(5)),
          lng: Number(position.coords.longitude.toFixed(5)),
          label: 'Your GPS Location',
        })
        setSelectedCity('All')
        setForceShowAllIndia(false)
        setCorridorStartId('gps')
        setGeoStatus({ loading: false, error: '' })
      },
      (err) => {
        setGeoStatus({
          loading: false,
          error: err.message || 'Unable to fetch location. Using landmark preset.',
        })
      },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  const handlePresetChange = (presetId) => {
    setGpsLocation(null)
    setGeoStatus({ loading: false, error: '' })
    setForceShowAllIndia(false)
    setSelectedPresetId(presetId)
    setCorridorStartId(presetId)
  }

  const handleCorridorEndpointChange = (setter, nextId) => {
    setter(nextId)
    const nextPreset = LANDMARK_PRESETS.find((p) => p.id === nextId)
    if (nextPreset && selectedCity !== 'All' && nextPreset.city !== selectedCity) {
      setSelectedCity('All')
    }
  }

  const togglePaymentMode = (mode) => {
    setSelectedPayments((prev) =>
      prev.includes(mode) ? prev.filter((item) => item !== mode) : [...prev, mode],
    )
  }

  const activePreset = useMemo(
    () => LANDMARK_PRESETS.find((p) => p.id === selectedPresetId) ?? LANDMARK_PRESETS[0],
    [selectedPresetId],
  )

  const userLocation = gpsLocation ?? activePreset

  const startPoint = useMemo(() => {
    if (!corridorStartId) return null
    if (corridorStartId === 'gps' && gpsLocation) return gpsLocation
    return LANDMARK_PRESETS.find((p) => p.id === corridorStartId) ?? null
  }, [corridorStartId, gpsLocation])

  const destinationPoint = useMemo(
    () => (corridorDestId ? LANDMARK_PRESETS.find((p) => p.id === corridorDestId) ?? null : null),
    [corridorDestId],
  )

  const corridorRouteSummary = useMemo(() => {
    if (!corridorMode) return null
    if (!startPoint || !destinationPoint) {
      return {
        isValid: false,
        reason: 'Select both a Route Start and Destination to calculate corridor detours.',
      }
    }
    const directKm = haversineKm(startPoint, destinationPoint)
    const directEta = estimateRoadEta(directKm)
    return {
      isValid: true,
      isSamePoint: directKm < 0.2,
      directKm,
      directRoadKm: directEta.roadKm,
      directMins: directEta.driveMins,
    }
  }, [corridorMode, startPoint, destinationPoint])

  const priceAverages = useMemo(
    () => computePriceAverages(liveStations, selectedCity),
    [liveStations, selectedCity],
  )

  const baseScoredStations = useMemo(
    () =>
      computeGeoScoredStations(liveStations, {
        origin: corridorMode && startPoint ? startPoint : userLocation,
        corridorEnabled: corridorMode,
        startPoint,
        destinationPoint,
        maxDetourKm,
        allStationsForPricing: liveStations,
      }),
    [liveStations, corridorMode, startPoint, destinationPoint, userLocation, maxDetourKm],
  )

  const isNearbyEligible = selectedCity === 'All' && !corridorMode && Boolean(userLocation)
  const isNearbyFilterActive = isNearbyEligible && !forceShowAllIndia

  const baseProcessedStations = useMemo(
    () =>
      filterAndSortStations(baseScoredStations, {
        selectedCity,
        isNearbyFilterActive,
        corridorMode,
        startPoint,
        destinationPoint,
        onlyFullPressure,
        maxWaitMins,
        only24x7,
        onlyCommercial,
        selectedPayments,
        sortBy,
      }),
    [
      baseScoredStations,
      selectedCity,
      isNearbyFilterActive,
      corridorMode,
      startPoint,
      destinationPoint,
      onlyFullPressure,
      maxWaitMins,
      only24x7,
      onlyCommercial,
      selectedPayments,
      sortBy,
    ],
  )

  const enrichedStations = useMemo(
    () => attachTankEstimates(baseScoredStations, tankSizeKg),
    [baseScoredStations, tankSizeKg],
  )

  const processedStations = useMemo(
    () => attachTankEstimates(baseProcessedStations, tankSizeKg),
    [baseProcessedStations, tankSizeKg],
  )

  const detailsStation = useMemo(
    () =>
      processedStations.find((s) => s.id === detailsStationId) ??
      enrichedStations.find((s) => s.id === detailsStationId) ??
      null,
    [processedStations, enrichedStations, detailsStationId],
  )

  const bookingStation = useMemo(
    () =>
      processedStations.find((s) => s.id === bookingStationId) ??
      enrichedStations.find((s) => s.id === bookingStationId) ??
      null,
    [processedStations, enrichedStations, bookingStationId],
  )

  const handleSelectStationAndSwitch = (stationId) => {
    const inFiltered = processedStations.some((s) => s.id === stationId)
    if (!inFiltered) {
      const target = liveStations.find((s) => s.id === stationId)
      if (target && ((selectedCity !== 'All' && target.city !== selectedCity) || isNearbyFilterActive)) {
        setSelectedCity(target.city)
        setForceShowAllIndia(false)
      }
      if (corridorMode) setCorridorMode(false)
      resetFilters()
    }
    setSelectedStationId(stationId)
    navigateTo('stations')
  }

  const handleOpenDetails = useCallback((station) => setDetailsStationId(station.id), [])
  const handleOpenBookSlot = useCallback((station) => setBookingStationId(station.id), [])
  const handleDisableCorridor = useCallback(() => setCorridorMode(false), [])
  const handleWidenCorridor = useCallback(() => setMaxDetourKm(25), [])
  const handleShowAllIndia = useCallback(() => setForceShowAllIndia(true), [])
  const handleOpenBookings = useCallback(() => setBookingsDrawerOpen(true), [])
  const handleOpenAssistant = useCallback(() => setAssistantOpen(true), [])

  const mapStartPoint = corridorMode ? startPoint : null
  const mapDestinationPoint = corridorMode ? destinationPoint : null

  const activeFilterCount =
    (onlyFullPressure ? 1 : 0) +
    (maxWaitMins !== 'all' ? 1 : 0) +
    selectedPayments.length +
    (only24x7 ? 1 : 0) +
    (onlyCommercial ? 1 : 0)

  const activeBookingCount = bookings.filter((b) => b.status === 'Confirmed').length
  const overrideCount =
    Object.keys(stationOverrides).length +
    addedStations.length +
    bookings.length +
    registeredUsers.length +
    (currentUser ? 1 : 0)

  const avgTankSummary = useMemo(
    () => calculateTankCostAndSavings(priceAverages.cityAvg, tankSizeKg),
    [priceAverages.cityAvg, tankSizeKg],
  )

  return (
    <div className="min-h-screen cng-ambient-bg text-slate-900 flex flex-col">
      <AppHeader
        activeView={activeView}
        onNavigate={navigateTo}
        currentUser={currentUser}
        onSignOut={() => {
          setCurrentUser(null)
          pushToast({ title: 'Signed Out', message: 'Switched back to guest mode.', type: 'info' })
        }}
        selectedCity={selectedCity}
        onCityChange={handleCityChange}
        priceAverages={priceAverages}
        tankSizeKg={tankSizeKg}
        onTankSizeChange={setTankSizeKg}
        avgTankSummary={avgTankSummary}
        onApplyProfileDefaults={handleApplyProfileDefaults}
        activeBookingCount={activeBookingCount}
        onOpenBookings={handleOpenBookings}
        activeDemoScenario={activeDemoScenario}
        onApplyMorningRush={handleApplyMorningRush}
        onApplyExpressCorridor={handleApplyExpressCorridor}
        onResetDemoData={handleResetDemoData}
        overrideCount={overrideCount}
        resetNotice={resetNotice}
        onDismissResetNotice={() => setResetNotice('')}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onLocateStationFromAlert={handleSelectStationAndSwitch}
        gpsLocation={gpsLocation}
        geoStatus={geoStatus}
        onUseMyLocation={handleUseMyLocation}
        selectedPresetId={selectedPresetId}
        onPresetChange={handlePresetChange}
        corridorMode={corridorMode}
        onToggleCorridor={() => setCorridorMode((prev) => !prev)}
        corridorStartId={corridorStartId}
        onCorridorStartChange={(id) => handleCorridorEndpointChange(setCorridorStartId, id)}
        corridorDestId={corridorDestId}
        onCorridorDestChange={(id) => handleCorridorEndpointChange(setCorridorDestId, id)}
        onSwapCorridorEndpoints={() => {
          setCorridorStartId(corridorDestId)
          setCorridorDestId(corridorStartId)
        }}
        maxDetourKm={maxDetourKm}
        onMaxDetourChange={setMaxDetourKm}
        corridorRouteSummary={corridorRouteSummary}
        processedStationCount={processedStations.length}
      />

      {activeView === 'stations' && (
        <StationFiltersBar
          onlyFullPressure={onlyFullPressure}
          onToggleFullPressure={() => setOnlyFullPressure((prev) => !prev)}
          maxWaitMins={maxWaitMins}
          onMaxWaitChange={setMaxWaitMins}
          selectedPayments={selectedPayments}
          onTogglePaymentMode={togglePaymentMode}
          only24x7={only24x7}
          onToggle24x7={() => setOnly24x7((prev) => !prev)}
          onlyCommercial={onlyCommercial}
          onToggleCommercial={() => setOnlyCommercial((prev) => !prev)}
          activeFilterCount={activeFilterCount}
          onResetFilters={resetFilters}
          isNearbyFilterActive={isNearbyFilterActive}
          isNearbyEligible={isNearbyEligible}
          onSetForceShowAllIndia={setForceShowAllIndia}
          totalStationsCount={liveStations.length}
          visibleStationsCount={processedStations.length}
          sortBy={sortBy}
          onSortChange={(next) => {
            setSortBy(next)
            if (next === 'nearest') setForceShowAllIndia(false)
          }}
        />
      )}

      {activeView === 'home' && (
        <main className="flex-1">
          <HomeView
            stations={enrichedStations}
            priceAverages={priceAverages}
            tankSizeKg={tankSizeKg}
            avgTankSummary={avgTankSummary}
            activeBookingCount={activeBookingCount}
            currentUser={currentUser}
            onNavigate={navigateTo}
            onOpenCity={(city) => {
              setCorridorMode(false)
              handleCityChange(city)
              navigateTo('stations')
            }}
            onOpenCorridor={(corridor) => {
              setSelectedCity(corridor.city ?? 'All')
              setForceShowAllIndia(false)
              setCorridorStartId(corridor.startId)
              setCorridorDestId(corridor.destId)
              setMaxDetourKm(corridor.detourKm ?? 12)
              setCorridorMode(true)
              navigateTo('stations')
            }}
            onQuickDemoDriver={() => handleQuickDemoLogin('driver', 'stations')}
            onQuickDemoAdmin={() => handleQuickDemoLogin('admin', 'admin')}
            onOpenAssistant={handleOpenAssistant}
            onOpenBookings={handleOpenBookings}
          />
        </main>
      )}

      {activeView === 'login' && (
        <main className="flex-1">
          <LoginView
            onSubmitCredentials={handleLoginCredentials}
            onQuickDemoDriver={() => handleQuickDemoLogin('driver', 'stations')}
            onQuickDemoAdmin={() => handleQuickDemoLogin('admin', 'admin')}
            onNavigate={navigateTo}
          />
        </main>
      )}

      {activeView === 'register' && (
        <main className="flex-1">
          <RegisterView onRegisterAccount={handleRegisterAccount} onNavigate={navigateTo} />
        </main>
      )}

      {activeView === 'admin' && (
        <main className="flex-1">
          <AdminView
            currentUser={currentUser}
            stations={enrichedStations}
            bookings={bookings}
            overrideCount={Object.keys(stationOverrides).length}
            addedStationsCount={addedStations.length}
            onUpdateTelemetry={handleSubmitStationReport}
            onAddStation={handleAddStation}
            onRemoveAddedStation={handleRemoveAddedStation}
            onCancelBooking={handleCancelBooking}
            onInspectStationInDashboard={handleSelectStationAndSwitch}
            onQuickDemoAdminLogin={() => handleQuickDemoLogin('admin', 'admin')}
            onNavigate={navigateTo}
          />
        </main>
      )}

      {activeView === 'stations' && (
        <main className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row items-start gap-4 sm:gap-5 px-3.5 py-4 sm:p-4 lg:p-6">
          <aside className="w-full lg:w-[300px] shrink-0 lg:sticky lg:top-4 flex flex-col items-center lg:items-start">
            <MapView
              stations={baseProcessedStations}
              selectedStationId={selectedStationId}
              onSelectStation={setSelectedStationId}
              selectedCity={selectedCity}
              corridorMode={corridorMode}
              nearbyMode={isNearbyFilterActive}
              startPoint={mapStartPoint}
              destinationPoint={mapDestinationPoint}
              userLocation={userLocation}
              maxDetourKm={maxDetourKm}
            />
          </aside>

          <section className="flex-1 w-full min-w-0">
            <StationList
              stations={processedStations}
              selectedStationId={selectedStationId}
              onSelectStation={setSelectedStationId}
              onOpenDetails={handleOpenDetails}
              onBookSlot={handleOpenBookSlot}
              tankSizeKg={tankSizeKg}
              corridorMode={corridorMode}
              nearbyMode={isNearbyFilterActive}
              hasOrigin={Boolean(corridorMode ? startPoint : userLocation)}
              isLoading={geoStatus.loading}
              activeFilterCount={activeFilterCount}
              onResetFilters={resetFilters}
              onDisableCorridor={handleDisableCorridor}
              onWidenCorridor={handleWidenCorridor}
              onShowAllIndia={handleShowAllIndia}
            />
          </section>
        </main>
      )}

      {detailsStation && (
        <StationDetail
          station={detailsStation}
          tankSizeKg={tankSizeKg}
          onClose={() => setDetailsStationId(null)}
          onSubmitReport={handleSubmitStationReport}
          onBookSlot={(station) => {
            setDetailsStationId(null)
            setBookingStationId(station.id)
          }}
        />
      )}

      {bookingStation && (
        <BookingModal
          station={bookingStation}
          defaultTankSizeKg={tankSizeKg}
          activeBookingsForStation={activeBookingsByStation[bookingStation.id] ?? []}
          onClose={() => setBookingStationId(null)}
          onConfirmBooking={handleConfirmBooking}
          onOpenMyBookings={() => setBookingsDrawerOpen(true)}
        />
      )}

      <BookingsDrawer
        isOpen={bookingsDrawerOpen}
        onClose={() => setBookingsDrawerOpen(false)}
        bookings={bookings}
        onCancelBooking={handleCancelBooking}
        onSelectStation={(stationId) => {
          handleSelectStationAndSwitch(stationId)
          setBookingsDrawerOpen(false)
        }}
        onCopiedSummary={(meta) => {
          if (meta?.title) {
            pushToast({ title: meta.title, message: meta.message, type: 'success' })
          }
        }}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      <button
        type="button"
        onClick={() => setAssistantOpen((prev) => !prev)}
        aria-expanded={assistantOpen}
        aria-label="Toggle AI Assistant"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 hover:-translate-y-0.5 active:scale-[0.98] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 transition-all duration-200 cursor-pointer"
      >
        <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-100 opacity-80" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="h-4 w-4 text-white shrink-0"
          aria-hidden="true"
        >
          <path d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
        </svg>
        <span>AI Assistant</span>
      </button>

      <AssistantDrawer
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        allStations={liveStations}
        visibleStations={processedStations}
        selectedCity={selectedCity}
        corridorMode={corridorMode}
        nearbyMode={isNearbyFilterActive}
        userLocation={userLocation}
        startPoint={startPoint}
        destinationPoint={destinationPoint}
        maxDetourKm={maxDetourKm}
        tankSizeKg={tankSizeKg}
        priceAverages={priceAverages}
        bookings={bookings}
        onSelectStation={handleSelectStationAndSwitch}
        onOpenDetails={(station) => setDetailsStationId(station.id)}
        onBookSlot={(station) => setBookingStationId(station.id)}
        onOpenBookings={() => {
          setAssistantOpen(false)
          setBookingsDrawerOpen(true)
        }}
      />
    </div>
  )
}
