import { memo } from 'react'
import { CITIES, LANDMARK_PRESETS } from '../lib/presets.js'
import { TANK_SIZES_KG } from '../lib/scoring.js'
import NotificationBell from './NotificationBell.jsx'

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'stations', label: 'Stations' },
  { id: 'admin', label: 'Admin' },
]

/**
 * Sticky top header containing brand/view navigation, session indicator,
 * live price & tank selector, demo scenario presets, Reset Demo Data,
 * and (in Stations view) city, location, and Route Corridor controls.
 */
function AppHeader({
  activeView,
  onNavigate,
  currentUser,
  onSignOut,
  selectedCity,
  onCityChange,
  priceAverages,
  tankSizeKg,
  onTankSizeChange,
  avgTankSummary,
  onApplyProfileDefaults,
  activeBookingCount,
  onOpenBookings,
  activeDemoScenario,
  onApplyMorningRush,
  onApplyExpressCorridor,
  onResetDemoData,
  overrideCount,
  resetNotice,
  onDismissResetNotice,
  notifications = [],
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onLocateStationFromAlert,
  // Stations-specific origin & corridor props
  gpsLocation,
  geoStatus,
  onUseMyLocation,
  selectedPresetId,
  onPresetChange,
  corridorMode,
  onToggleCorridor,
  corridorStartId,
  onCorridorStartChange,
  corridorDestId,
  onCorridorDestChange,
  onSwapCorridorEndpoints,
  maxDetourKm,
  onMaxDetourChange,
  corridorRouteSummary,
  processedStationCount,
}) {
  const showProfileDefaultsBtn = Boolean(
    currentUser &&
      (selectedCity !== (currentUser.preferredCity || 'All') ||
        tankSizeKg !== (Number(currentUser.defaultTankSizeKg) || 10)),
  )

  return (
    <header className="relative z-30 border-b border-emerald-100/80 bg-white/80 backdrop-blur-md px-3.5 py-3 sm:px-4 lg:px-6 shadow-[0_8px_24px_-16px_rgba(5,150,105,0.22)]">
      <div className="max-w-7xl mx-auto flex flex-col gap-2.5 sm:gap-3">
        {/* Row 1: Brand Identity + Primary Navigation & Notification Bell */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white font-bold text-sm shadow-xs hover:bg-emerald-700 transition-colors cursor-pointer"
              title="Go to Home"
            >
              CNG
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                  CNG Connect v2
                </h1>
                <span className="hidden sm:inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                  Smart Automation &amp; Productivity
                </span>
              </div>
              <p className="hidden md:block text-xs text-slate-500">
                Live cascade pressure, corridor routing &amp; smart refuel scoring across India
              </p>
            </div>
          </div>

          <nav aria-label="Primary Navigation" className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {NAV_ITEMS.map((navItem) => {
              const isActive = activeView === navItem.id
              return (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => onNavigate(navItem.id)}
                  className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800'
                  }`}
                >
                  {navItem.label}
                </button>
              )
            })}

            {!currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    activeView === 'login'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    activeView === 'register'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50'
                  }`}
                >
                  Register
                </button>
              </>
            ) : (
              <div className="inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-xs">
                <span className="font-semibold text-slate-900">{currentUser.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    currentUser.role === 'admin'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white border border-emerald-200 text-emerald-800'
                  }`}
                >
                  {currentUser.role}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="ml-1 inline-flex min-h-[30px] sm:min-h-0 items-center rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            )}

            <div className="ml-auto sm:ml-0">
              <NotificationBell
                notifications={notifications}
                onMarkRead={onMarkNotificationRead}
                onMarkAllRead={onMarkAllNotificationsRead}
                onLocateStation={onLocateStationFromAlert}
              />
            </div>
          </nav>
        </div>

        {/* Row 2: Live Pricing, Tank Capacity, Bookings & Demo Scenarios */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 pt-2.5 border-t border-emerald-100/75">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-xl border border-emerald-100 bg-emerald-50/50 px-3 py-1.5 text-xs">
              <span className="text-slate-600">
                {selectedCity === 'All' ? 'All India Avg' : `${selectedCity} Avg`}:&nbsp;
              </span>
              <span className="font-bold text-emerald-700">
                ₹{priceAverages.cityAvg.toFixed(2)}/kg
              </span>
              {selectedCity !== 'All' && (
                <span className="hidden sm:inline ml-2 text-slate-500">
                  (India ₹{priceAverages.panIndiaAvg.toFixed(2)})
                </span>
              )}
            </div>

            <div className="flex min-h-[40px] sm:min-h-[34px] items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
              <span className="px-1.5 sm:px-2 text-[11px] font-medium text-slate-600">Tank:</span>
              {TANK_SIZES_KG.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => onTankSizeChange(size)}
                  className={`inline-flex min-h-[32px] sm:min-h-[26px] items-center rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    tankSizeKg === size
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                  }`}
                >
                  {size}kg
                </button>
              ))}
              <span className="hidden md:inline px-2 text-[11px] font-medium text-emerald-700">
                ~₹{Math.round(avgTankSummary.fullTankCost)}{' '}
                {Math.round(avgTankSummary.savingsVsPetrol) > 0
                  ? `(Save ₹${Math.round(avgTankSummary.savingsVsPetrol)})`
                  : '(Petrol parity)'}
              </span>
            </div>

            {showProfileDefaultsBtn && (
              <button
                type="button"
                onClick={onApplyProfileDefaults}
                className="inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                title="Re-apply your logged-in preferred city & default tank capacity"
              >
                Use Profile Defaults (
                {currentUser.preferredCity === 'All' ? 'All India' : currentUser.preferredCity} •{' '}
                {currentUser.defaultTankSizeKg}kg)
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 lg:justify-end">
            <button
              type="button"
              onClick={onOpenBookings}
              className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeBookingCount > 0
                  ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50'
              }`}
            >
              My Bookings{activeBookingCount > 0 ? ` (${activeBookingCount})` : ''}
            </button>

            <button
              type="button"
              onClick={onApplyMorningRush}
              className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeDemoScenario === 'morning-rush'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100'
              }`}
              title="Apply Morning Rush telemetry scenario across busy hubs & alternates"
            >
              Morning Rush
            </button>
            <button
              type="button"
              onClick={onApplyExpressCorridor}
              className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeDemoScenario === 'express-corridor'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100'
              }`}
              title="Activate Express Corridor route scenario with boosted cascade telemetry"
            >
              Express Corridor
            </button>
            <button
              type="button"
              onClick={onResetDemoData}
              className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                overrideCount > 0 || activeDemoScenario
                  ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              title="Clear saved live station reports and bookings, restoring initial demo dataset"
            >
              Reset Demo Data{overrideCount > 0 ? ` (${overrideCount})` : ''}
            </button>
          </div>
        </div>

        {resetNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 flex items-center justify-between gap-2">
            <span>{resetNotice}</span>
            <button
              type="button"
              onClick={onDismissResetNotice}
              className="text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Row 3: City + Location + Corridor Toggle (Stations view) */}
        {activeView === 'stations' && (
          <div className="flex flex-col md:flex-row md:items-center gap-2 sm:gap-2.5 min-w-0 pt-2.5 border-t border-emerald-100/60">
            <div className="w-full md:w-56 shrink-0 min-w-0">
              <label className="sr-only" htmlFor="city-select">
                City Region
              </label>
              <select
                id="city-select"
                value={selectedCity}
                onChange={(e) => onCityChange(e.target.value)}
                className="w-full min-h-[42px] sm:min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city === 'All' ? 'All India (10 Metro Regions)' : city}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 min-w-0 flex flex-wrap sm:flex-nowrap items-center gap-2">
              <button
                type="button"
                onClick={onUseMyLocation}
                disabled={geoStatus.loading}
                className={`shrink-0 whitespace-nowrap inline-flex min-h-[42px] sm:min-h-[38px] items-center rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  gpsLocation
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {geoStatus.loading
                  ? 'Locating...'
                  : gpsLocation
                    ? 'GPS Active'
                    : 'Use My Location'}
              </button>

              <select
                aria-label="City or Landmark Preset"
                value={gpsLocation ? '' : selectedPresetId}
                onChange={(e) => onPresetChange(e.target.value)}
                className="flex-1 min-w-0 w-full min-h-[42px] sm:min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                {gpsLocation && (
                  <option value="">
                    GPS ({gpsLocation.lat.toFixed(3)}, {gpsLocation.lng.toFixed(3)}) — Switch Preset
                  </option>
                )}
                {LANDMARK_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    Preset: {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="shrink-0 flex items-center justify-end">
              <button
                type="button"
                onClick={onToggleCorridor}
                className={`w-full md:w-auto shrink-0 whitespace-nowrap inline-flex min-h-[42px] sm:min-h-[38px] items-center justify-center rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  corridorMode
                    ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50'
                }`}
              >
                {corridorMode ? 'Route Corridor: ON' : 'Route Corridor Mode'}
              </button>
            </div>
          </div>
        )}

        {activeView === 'stations' && geoStatus.error && (
          <p className="text-xs font-medium text-amber-700">{geoStatus.error}</p>
        )}

        {/* Route Corridor Controls */}
        {activeView === 'stations' && corridorMode && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2.5">
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-end">
              <div className="md:col-span-4">
                <label
                  htmlFor="corridor-start-select"
                  className="block text-[11px] font-semibold text-emerald-800 mb-1"
                >
                  Route Start
                </label>
                <select
                  id="corridor-start-select"
                  value={corridorStartId}
                  onChange={(e) => onCorridorStartChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="">Select route start...</option>
                  {gpsLocation && (
                    <option value="gps">
                      Your GPS Location ({gpsLocation.lat.toFixed(3)}, {gpsLocation.lng.toFixed(3)})
                    </option>
                  )}
                  {LANDMARK_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-1 flex items-end justify-center">
                <button
                  type="button"
                  disabled={!corridorStartId || !corridorDestId || corridorStartId === 'gps'}
                  onClick={onSwapCorridorEndpoints}
                  title="Swap Start and Destination"
                  aria-label="Swap Start and Destination"
                  className="w-full md:w-auto rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:border-emerald-300 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  ⇄
                </button>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="corridor-dest-select"
                  className="block text-[11px] font-semibold text-emerald-800 mb-1"
                >
                  Destination
                </label>
                <select
                  id="corridor-dest-select"
                  value={corridorDestId}
                  onChange={(e) => onCorridorDestChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="">Select destination...</option>
                  {LANDMARK_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-800 mb-1">
                  <label htmlFor="max-detour-range">Max Detour</label>
                  <span className="font-bold text-slate-900">{maxDetourKm} km</span>
                </div>
                <input
                  id="max-detour-range"
                  type="range"
                  min={2}
                  max={30}
                  step={1}
                  value={maxDetourKm}
                  onChange={(e) => onMaxDetourChange(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>
            </div>

            {corridorRouteSummary && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                {!corridorRouteSummary.isValid ? (
                  <span className="font-medium text-amber-700">{corridorRouteSummary.reason}</span>
                ) : corridorRouteSummary.isSamePoint ? (
                  <span className="font-medium text-amber-700">
                    Start and Destination match — pick a distinct destination for accurate corridor detours.
                  </span>
                ) : (
                  <span className="font-medium text-emerald-800">
                    Direct corridor: <strong>{corridorRouteSummary.directRoadKm} km</strong> (~
                    {corridorRouteSummary.directMins}m) •{' '}
                    <strong>{processedStationCount}</strong> station
                    {processedStationCount === 1 ? '' : 's'} within +{maxDetourKm} km detour
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}

export default memo(AppHeader)
