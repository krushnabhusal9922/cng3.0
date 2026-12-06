import { memo, useEffect, useMemo, useState } from 'react'
import { CITIES } from '../lib/presets.js'
import { CITY_DEFAULT_COORDS } from '../lib/auth.js'
import {
  STATUS_BADGE_CLASSES,
  getPressureToneClass,
  validateTelemetryInput,
} from '../lib/formatting.js'

const STATUS_OPTIONS = ['Available', 'Low Pressure', 'Maintenance']
const ALL_PAYMENT_MODES = ['UPI', 'FASTag', 'Cash', 'Fleet Card']
const METRO_CITIES = CITIES.filter((c) => c !== 'All')

function AdminView({
  currentUser = null,
  stations = [],
  bookings = [],
  overrideCount = 0,
  addedStationsCount = 0,
  onUpdateTelemetry,
  onAddStation,
  onRemoveAddedStation,
  onCancelBooking,
  onInspectStationInDashboard,
  onQuickDemoAdminLogin,
  onNavigate,
}) {
  const [cityFilter, setCityFilter] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')
  const [editingId, setEditingId] = useState(stations[0]?.id ?? null)

  // Inline telemetry editor form state
  const [editPrice, setEditPrice] = useState('')
  const [editPressure, setEditPressure] = useState('')
  const [editWait, setEditWait] = useState('')
  const [editStatus, setEditStatus] = useState('Available')
  const [editFeedback, setEditFeedback] = useState({ type: '', text: '' })

  // Add new station form state
  const [newName, setNewName] = useState('')
  const [newOperator, setNewOperator] = useState('MNGL')
  const [newCity, setNewCity] = useState('Pune & PCMC')
  const [newAddress, setNewAddress] = useState('')
  const [newLat, setNewLat] = useState(String(CITY_DEFAULT_COORDS['Pune & PCMC'].lat))
  const [newLng, setNewLng] = useState(String(CITY_DEFAULT_COORDS['Pune & PCMC'].lng))
  const [newPrice, setNewPrice] = useState('98.50')
  const [newPressure, setNewPressure] = useState('210')
  const [newWait, setNewWait] = useState('6')
  const [newStatus, setNewStatus] = useState('Available')
  const [newNozzles, setNewNozzles] = useState('6')
  const [newIs24x7, setNewIs24x7] = useState(true)
  const [newCommercial, setNewCommercial] = useState(false)
  const [newPayments, setNewPayments] = useState(['UPI', 'FASTag', 'Cash'])
  const [addFeedback, setAddFeedback] = useState({ type: '', text: '' })

  const editingStation = useMemo(
    () => stations.find((s) => s.id === editingId) ?? stations[0] ?? null,
    [stations, editingId],
  )

  useEffect(() => {
    if (!editingStation) return
    setEditPrice(String(editingStation.pricePerKg))
    setEditPressure(String(editingStation.pressureBar))
    setEditWait(String(editingStation.baseWaitMins ?? editingStation.waitMins))
    setEditStatus(editingStation.status)
    setEditFeedback({ type: '', text: '' })
  }, [
    editingStation?.id,
    editingStation?.pricePerKg,
    editingStation?.pressureBar,
    editingStation?.baseWaitMins,
    editingStation?.waitMins,
    editingStation?.status,
  ])

  const filteredStations = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return stations.filter((s) => {
      if (cityFilter !== 'All' && s.city !== cityFilter) return false
      if (!query) return true
      return (
        s.name.toLowerCase().includes(query) ||
        s.operator.toLowerCase().includes(query) ||
        s.address.toLowerCase().includes(query) ||
        s.city.toLowerCase().includes(query)
      )
    })
  }, [stations, cityFilter, searchTerm])

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-xl w-full mx-auto px-4 py-10 cng-animate-modal">
        <div className="rounded-2xl border border-white/80 bg-white/82 backdrop-blur-lg p-6 ring-1 ring-emerald-100/70 shadow-[0_14px_38px_-14px_rgba(5,150,105,0.2)] space-y-4">
          <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-semibold text-amber-800">
            Admin Authorization Required
          </span>
          <h2 className="text-xl font-bold text-slate-900">Station Operations &amp; Admin Console</h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {currentUser
              ? `You are currently signed in as ${currentUser.name} (${currentUser.role}). Sign in with an Admin or Station Operator account to edit live telemetry, add CNG stations, and manage active bookings.`
              : 'Sign in with an Admin account or use the instant Quick Demo Admin Login below to edit station telemetry, add new CNG pumps, and oversee bookings.'}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onQuickDemoAdminLogin}
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              Quick Demo Admin Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              Sign In Page
            </button>
            <button
              type="button"
              onClick={() => onNavigate('stations')}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Back to Stations
            </button>
          </div>
        </div>
      </div>
    )
  }

  const openStationsCount = stations.filter(
    (s) => s.status !== 'Maintenance' && s.activeNozzles > 0,
  ).length
  const fullPressureCount = stations.filter(
    (s) => s.status !== 'Maintenance' && s.pressureBar >= 200,
  ).length
  const confirmedBookingsCount = bookings.filter((b) => b.status === 'Confirmed').length

  const handleSaveTelemetry = (e) => {
    e.preventDefault()
    if (!editingStation) return

    const validation = validateTelemetryInput({
      price: editPrice,
      pressure: editPressure,
      wait: editWait,
    })
    if (!validation.ok) {
      setEditFeedback({ type: 'error', text: validation.error })
      return
    }

    onUpdateTelemetry(editingStation.id, {
      ...validation.values,
      status: editStatus,
    })

    setEditFeedback({
      type: 'success',
      text: `Saved telemetry for ${editingStation.name} — Smart Refuel Scores & map pins updated.`,
    })
  }

  const handleCitySelectionForNew = (city) => {
    setNewCity(city)
    const fallback = CITY_DEFAULT_COORDS[city]
    if (fallback) {
      setNewLat(String(fallback.lat))
      setNewLng(String(fallback.lng))
    }
  }

  const toggleNewPayment = (mode) => {
    setNewPayments((prev) =>
      prev.includes(mode) ? prev.filter((item) => item !== mode) : [...prev, mode],
    )
  }

  const handleCreateStation = (e) => {
    e.preventDefault()
    const trimmedName = newName.trim()
    const trimmedAddress = newAddress.trim() || `${newCity} Main Corridor`
    const trimmedOperator = newOperator.trim() || 'CNG Partner'
    const lat = Number(newLat)
    const lng = Number(newLng)
    const pricePerKg = Number(newPrice)
    const pressureBar = Math.round(Number(newPressure))
    const waitMins = Math.round(Number(newWait))
    const activeNozzles = Math.max(0, Math.min(16, Math.round(Number(newNozzles) || 6)))

    if (trimmedName.length < 3) {
      setAddFeedback({ type: 'error', text: 'Station name must be at least 3 characters.' })
      return
    }
    if (
      !Number.isFinite(lat) ||
      lat < -90 ||
      lat > 90 ||
      !Number.isFinite(lng) ||
      lng < -180 ||
      lng > 180
    ) {
      setAddFeedback({
        type: 'error',
        text: 'Please provide valid coordinates (Lat -90..90, Lng -180..180).',
      })
      return
    }
    const validation = validateTelemetryInput({
      price: newPrice,
      pressure: newPressure,
      wait: newWait,
    })
    if (!validation.ok) {
      setAddFeedback({ type: 'error', text: validation.error })
      return
    }

    const created = onAddStation({
      name: trimmedName,
      operator: trimmedOperator,
      city: newCity,
      address: trimmedAddress,
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      ...validation.values,
      status: newStatus,
      activeNozzles: newStatus === 'Maintenance' ? 0 : activeNozzles,
      is24x7: newIs24x7,
      hasCommercialLane: newCommercial,
      payments: newPayments.length > 0 ? newPayments : ['UPI', 'Cash'],
    })

    setEditingId(created.id)
    setNewName('')
    setNewAddress('')
    setAddFeedback({
      type: 'success',
      text: `Added "${created.name}" to ${created.city} — now live in Stations, Map & AI Assistant.`,
    })
  }

  return (
    <div className="max-w-7xl w-full mx-auto px-4 py-5 lg:px-6 space-y-5 cng-animate-backdrop">
      {/* Header & Summary */}
      <div className="rounded-2xl border border-white/80 bg-white/82 backdrop-blur-md p-5 ring-1 ring-emerald-100/70 shadow-[0_10px_30px_-12px_rgba(5,150,105,0.16)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
              Admin Console • {currentUser.name}
            </span>
            <h2 className="mt-1.5 text-lg sm:text-xl font-bold text-slate-900">
              Station Telemetry, Inventory &amp; Bookings Management
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('stations')}
              className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              View Live Dashboard &amp; Map
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl border border-emerald-100 bg-white p-3 shadow-2xs hover:border-emerald-300 transition-colors">
            <span className="text-slate-500 block">Total Network Stations</span>
            <span className="text-xl font-extrabold text-slate-900">{stations.length}</span>
            <span className="block text-[11px] text-emerald-700 mt-0.5">
              {openStationsCount} open • {addedStationsCount} admin-added
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-emerald-50/40 p-3">
            <span className="text-slate-500 block">Full Cascade (&ge;200 bar)</span>
            <span className="text-xl font-extrabold text-emerald-700">{fullPressureCount}</span>
            <span className="block text-[11px] text-slate-600 mt-0.5">Optimal tank fill ready</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-emerald-50/40 p-3">
            <span className="text-slate-500 block">Live Telemetry Edits</span>
            <span className="text-xl font-extrabold text-slate-900">{overrideCount}</span>
            <span className="block text-[11px] text-slate-600 mt-0.5">Persisted in localStorage</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-emerald-50/40 p-3">
            <span className="text-slate-500 block">Slot Bookings</span>
            <span className="text-xl font-extrabold text-emerald-700">{confirmedBookingsCount}</span>
            <span className="block text-[11px] text-slate-600 mt-0.5">
              {bookings.length} total passes recorded
            </span>
          </div>
        </div>
      </div>

      {/* Editor + Add Station Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Telemetry Editor + Add Station */}
        <div className="lg:col-span-5 space-y-5">
          {/* Edit Existing Station Telemetry */}
          <div className="rounded-2xl border border-white/80 bg-white/82 backdrop-blur-md p-5 ring-1 ring-emerald-100/70 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Edit Station Telemetry</h3>
                <p className="text-xs text-slate-500">
                  Update live price, bar pressure, wait time, or dispenser status
                </p>
              </div>
              {editingStation && (
                <span className="shrink-0 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                  Score {editingStation.scoreInfo?.score ?? '--'}
                </span>
              )}
            </div>

            <div>
              <label htmlFor="admin-edit-select" className="block text-[11px] font-semibold text-slate-700 mb-1">
                Select Station to Edit
              </label>
              <select
                id="admin-edit-select"
                value={editingStation?.id ?? ''}
                onChange={(e) => setEditingId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                {stations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
            </div>

            {editingStation && (
              <form onSubmit={handleSaveTelemetry} className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="admin-edit-price" className="block text-[11px] font-semibold text-slate-700 mb-1">
                      CNG Price (₹/kg)
                    </label>
                    <input
                      id="admin-edit-price"
                      type="number"
                      step="0.01"
                      min="40"
                      max="200"
                      value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-edit-pressure" className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Pressure (bar)
                    </label>
                    <input
                      id="admin-edit-pressure"
                      type="number"
                      step="1"
                      min="100"
                      max="260"
                      value={editPressure}
                      onChange={(e) => setEditPressure(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-edit-wait" className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Queue Wait (mins)
                    </label>
                    <input
                      id="admin-edit-wait"
                      type="number"
                      step="1"
                      min="0"
                      max="90"
                      value={editWait}
                      onChange={(e) => setEditWait(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-edit-status" className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Availability Status
                    </label>
                    <select
                      id="admin-edit-status"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {editFeedback.text && (
                  <p
                    className={`text-xs font-medium ${
                      editFeedback.type === 'error' ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    {editFeedback.text}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                  >
                    Update Station Telemetry
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectStationInDashboard(editingStation.id)}
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                  >
                    Inspect on Stations Map
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Add New CNG Station */}
          <div className="rounded-2xl border border-white/80 bg-white/82 backdrop-blur-md p-5 ring-1 ring-emerald-100/70 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] space-y-3.5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Add New CNG Station</h3>
              <p className="text-xs text-slate-500">
                Publish a new station to the live dataset, map markers, and AI search
              </p>
            </div>

            <form onSubmit={handleCreateStation} className="space-y-3">
              <div>
                <label htmlFor="new-station-name" className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Station Name
                </label>
                <input
                  id="new-station-name"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. MNGL Baner Express CNG Pump"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="new-station-city" className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Metro City
                  </label>
                  <select
                    id="new-station-city"
                    value={newCity}
                    onChange={(e) => handleCitySelectionForNew(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                  >
                    {METRO_CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="new-station-operator" className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Operator
                  </label>
                  <input
                    id="new-station-operator"
                    type="text"
                    value={newOperator}
                    onChange={(e) => setNewOperator(e.target.value)}
                    placeholder="e.g. MNGL / MGL / IGL"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="new-station-address" className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Area / Address
                </label>
                <input
                  id="new-station-address"
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="e.g. Baner Highway Link Rd"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="new-station-lat" className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Latitude
                  </label>
                  <input
                    id="new-station-lat"
                    type="number"
                    step="0.0001"
                    value={newLat}
                    onChange={(e) => setNewLat(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="new-station-lng" className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Longitude
                  </label>
                  <input
                    id="new-station-lng"
                    type="number"
                    step="0.0001"
                    value={newLng}
                    onChange={(e) => setNewLng(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label htmlFor="new-station-price" className="block text-[11px] font-semibold text-slate-700 mb-1">
                    ₹/kg
                  </label>
                  <input
                    id="new-station-price"
                    type="number"
                    step="0.01"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="new-station-pressure" className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Bar
                  </label>
                  <input
                    id="new-station-pressure"
                    type="number"
                    step="1"
                    value={newPressure}
                    onChange={(e) => setNewPressure(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="new-station-wait" className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Wait (m)
                  </label>
                  <input
                    id="new-station-wait"
                    type="number"
                    step="1"
                    value={newWait}
                    onChange={(e) => setNewWait(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="new-station-nozzles" className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Nozzles
                  </label>
                  <input
                    id="new-station-nozzles"
                    type="number"
                    min="0"
                    max="16"
                    value={newNozzles}
                    onChange={(e) => setNewNozzles(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
                <div>
                  <label htmlFor="new-station-status" className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Initial Status
                  </label>
                  <select
                    id="new-station-status"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-4 text-xs text-slate-700">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newIs24x7}
                      onChange={(e) => setNewIs24x7(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    24x7 Ops
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCommercial}
                      onChange={(e) => setNewCommercial(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    Commercial Lane
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {ALL_PAYMENT_MODES.map((mode) => {
                  const checked = newPayments.includes(mode)
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => toggleNewPayment(mode)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        checked
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {mode}
                    </button>
                  )
                })}
              </div>

              {addFeedback.text && (
                <p
                  className={`text-xs font-medium ${
                    addFeedback.type === 'error' ? 'text-rose-700' : 'text-emerald-700'
                  }`}
                >
                  {addFeedback.text}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                + Add Station to Live Dataset
              </button>
            </form>
          </div>
        </div>

        {/* Right: Station Directory + Slot Bookings Monitor */}
        <div className="lg:col-span-7 space-y-5">
          {/* Station Directory */}
          <div className="rounded-2xl border border-white/80 bg-white/82 backdrop-blur-md p-5 ring-1 ring-emerald-100/70 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Live Station Fleet ({filteredStations.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Click any station to load it into the telemetry editor
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search station or city..."
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                />
                <select
                  aria-label="Filter stations by city"
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                >
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city === 'All' ? 'All Cities' : city}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-100 pr-1">
              {filteredStations.map((station) => {
                const isSelected = editingStation?.id === station.id
                const statusBadge =
                  STATUS_BADGE_CLASSES[station.status] ?? STATUS_BADGE_CLASSES.Available
                return (
                  <div
                    key={station.id}
                    className={`py-3 px-2.5 rounded-xl flex flex-wrap items-center justify-between gap-3 transition-colors ${
                      isSelected ? 'bg-emerald-50/70 border border-emerald-200' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900">{station.name}</span>
                        {station.isCustomAdded && (
                          <span className="rounded border border-emerald-300 bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                            Added
                          </span>
                        )}
                        {station.isReported && (
                          <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Edited
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {station.city} • {station.operator} • Score{' '}
                        <strong className="text-emerald-700">{station.scoreInfo?.score ?? '--'}</strong>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-semibold text-slate-800">
                          ₹{station.pricePerKg.toFixed(2)}/kg
                        </span>
                        <span className={`font-semibold ${getPressureToneClass(station.pressureBar)}`}>
                          {station.pressureBar} bar
                        </span>
                        <span className="text-slate-600">{station.waitMins}m wait</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadge}`}>
                          {station.status}
                        </span>
                        {station.bookedSlotCount > 0 && (
                          <span className="text-amber-700 font-semibold">
                            • {station.bookedSlotCount} slot booked
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingId(station.id)}
                        className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onInspectStationInDashboard(station.id)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Map
                      </button>
                      {station.isCustomAdded && (
                        <button
                          type="button"
                          onClick={() => onRemoveAddedStation(station.id)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Slot Bookings Monitor */}
          <div className="rounded-2xl border border-white/80 bg-white/82 backdrop-blur-md p-5 ring-1 ring-emerald-100/70 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Slot Bookings Overview ({bookings.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Monitor driver priority passes or cancel an active slot
                </p>
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                {confirmedBookingsCount} Confirmed
              </span>
            </div>

            {bookings.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                No slot bookings recorded yet. Drivers can book express slots from any station card
                or via the AI Assistant.
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {bookings.map((b) => {
                  const isConfirmed = b.status === 'Confirmed'
                  return (
                    <div
                      key={b.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">{b.stationName}</span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              isConfirmed
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-slate-300 bg-slate-100 text-slate-600'
                            }`}
                          >
                            {b.status}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          Pass <strong>{b.id}</strong> • {b.slotWindow} • {b.vehicleCategory} •{' '}
                          {b.targetKg}kg (~₹{Math.round(b.estimatedCost)})
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onInspectStationInDashboard(b.stationId)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          Station
                        </button>
                        {isConfirmed && (
                          <button
                            type="button"
                            onClick={() => onCancelBooking(b.id)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            Cancel Slot
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default memo(AdminView)
