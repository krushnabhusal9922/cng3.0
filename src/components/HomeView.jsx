import { memo, useMemo } from 'react'
import { CITIES } from '../lib/presets.js'

const FEATURED_CORRIDORS = [
  {
    id: 'corridor-pune',
    title: 'Pune: Shivajinagar → Magarpatta',
    subtitle: 'Cross-city office & IT corridor with high-pressure MNGL hubs',
    city: 'All',
    startId: 'pune-shivajinagar',
    destId: 'pune-magarpatta',
    detourKm: 10,
  },
  {
    id: 'corridor-mumbai',
    title: 'Mumbai: BKC → Vashi Navi Mumbai',
    subtitle: 'Eastern Freeway & Sion-Panvel expressway fleet route',
    city: 'All',
    startId: 'mumbai-bkc',
    destId: 'mumbai-vashi',
    detourKm: 12,
  },
  {
    id: 'corridor-delhi',
    title: 'Delhi NCR: Connaught Place → Noida Sec 62',
    subtitle: 'Central Delhi to Noida NH-24 daily commuter stretch',
    city: 'All',
    startId: 'delhi-cp',
    destId: 'delhi-noida62',
    detourKm: 12,
  },
  {
    id: 'corridor-blr',
    title: 'Bengaluru: MG Road → Electronic City',
    subtitle: 'Hosur Road high-demand cab & LCV refueling corridor',
    city: 'All',
    startId: 'blr-mgroad',
    destId: 'blr-ecity',
    detourKm: 14,
  },
]

const CAPABILITIES = [
  {
    badge: '0–100 Ranking',
    title: 'Smart Refuel Score',
    description:
      'Ranks pumps by drive ETA, queue wait time, cascade bar pressure (>=200 bar), live ₹/kg rate, and telemetry freshness.',
  },
  {
    badge: 'En-Route Detour',
    title: 'Route Corridor Mode',
    description:
      'Calculates extra +km and +min detour along any Start to Destination route with interactive Leaflet corridor pins.',
  },
  {
    badge: 'Tank Math',
    title: 'Full-Tank Savings Engine',
    description:
      'Computes exact fill kg, full-tank rupee cost, and savings vs petrol across 8kg, 10kg, and 14kg cylinder sizes.',
  },
  {
    badge: 'Zero Surprise',
    title: 'Live Crowd & Admin Telemetry',
    description:
      'Update dispenser pressure, queue minutes, prices, or station availability in real time—instantly syncing map markers.',
  },
  {
    badge: 'Priority Pass',
    title: 'Express Slot Booking',
    description:
      'Reserve 30-minute refueling windows to avoid peak cascade bottlenecks with persistent passes and Google Maps links.',
  },
  {
    badge: 'EN / HI / MR',
    title: 'Multilingual Voice AI',
    description:
      'Ask in English, Hindi, or Marathi by typing or Push-to-Talk for top stations, cheapest pumps, bookings, or route stops.',
  },
]

function HomeView({
  stations = [],
  priceAverages,
  tankSizeKg = 10,
  avgTankSummary,
  activeBookingCount = 0,
  currentUser = null,
  onNavigate,
  onOpenCity,
  onOpenCorridor,
  onQuickDemoDriver,
  onQuickDemoAdmin,
  onOpenAssistant,
  onOpenBookings,
}) {
  const { openStations, fullPressureCount, customCount } = useMemo(() => {
    const open = stations.filter((s) => s.status !== 'Maintenance' && s.activeNozzles > 0)
    return {
      openStations: open,
      fullPressureCount: open.filter((s) => s.pressureBar >= 200).length,
      customCount: stations.filter((s) => s.isCustomAdded).length,
    }
  }, [stations])

  return (
    <div className="max-w-7xl w-full mx-auto px-3.5 py-4 sm:px-4 sm:py-6 lg:px-6 space-y-5 sm:space-y-7">
      {/* Hero Card */}
      <section className="rounded-2xl border border-white/80 bg-white/82 backdrop-blur-lg p-4 sm:p-7 lg:p-8 shadow-[0_14px_38px_-14px_rgba(5,150,105,0.2)] ring-1 ring-emerald-100/70">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                Smart Automation &amp; Productivity • CNG Connect v2
              </span>
              {currentUser && (
                <span className="rounded-full border border-emerald-300 bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                  Signed in: {currentUser.name} ({currentUser.role === 'admin' ? 'Admin' : 'Driver'})
                </span>
              )}
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
              Never queue blindly at a low-pressure CNG pump again.
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              Drivers waste productive hours guessing queue lengths, fuel prices, and cascade bar
              pressure (where &lt;180 bar underfills your tank). CNG Connect v2 unifies live
              dispenser telemetry, corridor routing, express slot booking, and a multilingual AI
              co-pilot across 10 Indian metro regions.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('stations')}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                Explore Live Stations
              </button>

              {!currentUser ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('register')}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/50 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                  >
                    Create Account
                  </button>
                </>
              ) : (
                <>
                  {currentUser.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => onNavigate('admin')}
                      className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                    >
                      Open Admin Panel
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenBookings}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/50 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                  >
                    My Bookings ({activeBookingCount})
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={onOpenAssistant}
                className="rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                Ask AI Assistant
              </button>
            </div>

            {!currentUser && (
              <div className="pt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold text-slate-700">Instant 1-Click Demo:</span>
                <button
                  type="button"
                  onClick={onQuickDemoDriver}
                  className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1 font-semibold text-emerald-800 hover:bg-emerald-100 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                >
                  Quick Demo Driver Login
                </button>
                <button
                  type="button"
                  onClick={onQuickDemoAdmin}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1 font-semibold text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
                >
                  Quick Demo Admin Login
                </button>
              </div>
            )}
          </div>

          {/* Live Telemetry Snapshot Panel */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                Live Stations
              </span>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {openStations.length}/{stations.length}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Open right now{customCount > 0 ? ` (${customCount} added by Admin)` : ' across 10 cities'}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                Full Pressure
              </span>
              <div className="mt-1 text-2xl font-extrabold text-emerald-700">
                {fullPressureCount} pumps
              </div>
              <p className="mt-1 text-xs text-slate-600">
                &ge;200 bar cascade for 95–100% tank fill
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {tankSizeKg}kg Savings vs Petrol
              </span>
              <div className="mt-1 text-2xl font-extrabold text-emerald-700">
                ~₹{Math.max(0, Math.round(avgTankSummary?.savingsVsPetrol ?? 0))}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Avg CNG ₹{(priceAverages?.cityAvg ?? priceAverages?.panIndiaAvg ?? 0).toFixed(2)}/kg (~
                {Math.max(0, avgTankSummary?.savingsPercent ?? 0)}% saved)
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Active Slot Passes
              </span>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                {activeBookingCount}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Synced with local station queue times
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">Platform Capabilities</h3>
            <p className="text-xs text-slate-600">
              End-to-end automation from pressure-aware discovery to priority slot confirmation
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('stations')}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
          >
            Jump to Live Map &amp; Grid &rarr;
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {CAPABILITIES.map((cap) => (
            <div
              key={cap.title}
              className="rounded-2xl border border-white/80 bg-white/82 backdrop-blur-md p-4 ring-1 ring-emerald-100/70 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] hover:border-emerald-300 hover:shadow-[0_12px_28px_-10px_rgba(16,185,129,0.2)] hover:-translate-y-0.5 transition-all duration-200"
            >
              <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                {cap.badge}
              </span>
              <h4 className="mt-2 text-sm font-bold text-slate-900">{cap.title}</h4>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">{cap.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Quick City & Corridor Shortcuts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl border border-white/80 bg-white/82 backdrop-blur-md p-5 ring-1 ring-emerald-100/70 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Quick Metro Region Shortcuts</h3>
            <p className="text-xs text-slate-500">
              Open the station dashboard pre-focused on any supported metro region
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => onOpenCity(city)}
                className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-600 hover:text-white hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                {city === 'All' ? 'All India (Nearby <=50km)' : city}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-white/80 bg-white/82 backdrop-blur-md p-5 ring-1 ring-emerald-100/70 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Quick Route Corridor Presets</h3>
            <p className="text-xs text-slate-500">
              Launch Route Corridor Mode with calculated detour km &amp; extra minutes along your trip
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {FEATURED_CORRIDORS.map((corridor) => (
              <button
                key={corridor.id}
                type="button"
                onClick={() => onOpenCorridor(corridor)}
                className="text-left rounded-xl border border-slate-200 bg-emerald-50/35 p-3 hover:border-emerald-400 hover:bg-emerald-50 hover:shadow-sm hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 cursor-pointer"
              >
                <div className="text-xs font-bold text-emerald-800">{corridor.title}</div>
                <div className="mt-0.5 text-[11px] text-slate-600">{corridor.subtitle}</div>
                <div className="mt-1.5 text-[11px] font-semibold text-emerald-700">
                  Max +{corridor.detourKm} km detour &rarr;
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

export default memo(HomeView)
