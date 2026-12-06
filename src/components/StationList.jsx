import { memo } from 'react'
import {
  STATUS_BADGE_CLASSES,
  formatTankSavingsLabel,
  getPressureToneClass,
  getScoreBadgeClasses,
  getWaitToneClass,
} from '../lib/formatting.js'

function StationList({
  stations = [],
  selectedStationId = null,
  onSelectStation,
  onOpenDetails,
  onBookSlot,
  tankSizeKg = 10,
  corridorMode = false,
  nearbyMode = false,
  hasOrigin = true,
  isLoading = false,
  activeFilterCount = 0,
  onResetFilters,
  onDisableCorridor,
  onWidenCorridor,
  onShowAllIndia,
}) {
  if (isLoading) {
    return (
      <div
        className="grid grid-cols-1 md:grid-cols-2 gap-3.5"
        aria-busy="true"
        aria-label="Loading CNG stations"
      >
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-3/4 rounded bg-slate-200" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
              </div>
              <div className="h-10 w-12 rounded-lg bg-slate-200" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[1, 2, 3, 4].map((cell) => (
                <div key={cell} className="h-12 rounded-lg bg-slate-50 border border-slate-200/80" />
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (stations.length === 0) {
    return (
      <div className="rounded-2xl border border-white/80 bg-white/82 backdrop-blur-md p-6 sm:p-8 text-center ring-1 ring-emerald-100/70 shadow-[0_10px_28px_-12px_rgba(15,23,42,0.08)]">
        <p className="text-sm font-semibold text-slate-900">
          No stations match your active filters
        </p>
        <p className="mt-1.5 text-xs text-slate-600">
          {corridorMode
            ? 'No stations fit within the current corridor detour and active filters. Reset filters or widen the max detour slider.'
            : 'Try relaxing pressure, wait time, or payment filters to see nearby stations.'}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              Reset Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </button>
          )}
          {corridorMode && onWidenCorridor && (
            <button
              type="button"
              onClick={onWidenCorridor}
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
            >
              Widen Detour (25 km)
            </button>
          )}
          {corridorMode && onDisableCorridor && (
            <button
              type="button"
              onClick={onDisableCorridor}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Exit Route Corridor
            </button>
          )}
          {nearbyMode && onShowAllIndia && (
            <button
              type="button"
              onClick={onShowAllIndia}
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
            >
              Show All 24 India Stations
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
      {stations.map((station) => {
        const isSelected = station.id === selectedStationId
        const { scoreInfo, eta, corridor, tankEstimate, mapsUrl } = station
        const statusBadge = STATUS_BADGE_CLASSES[station.status] ?? STATUS_BADGE_CLASSES.Available
        const scoreBadge = getScoreBadgeClasses(scoreInfo.score)

        return (
          <article
            key={station.id}
            onClick={() => onSelectStation?.(station.id)}
            className={`cursor-pointer rounded-2xl border bg-white/82 backdrop-blur-md p-4 ring-1 transition-all duration-200 hover:-translate-y-0.5 ${
              isSelected
                ? 'border-emerald-500 ring-emerald-500/30 shadow-[0_12px_30px_-10px_rgba(16,185,129,0.28)]'
                : 'border-white/80 ring-emerald-100/70 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.08)] hover:border-emerald-300 hover:shadow-[0_12px_28px_-10px_rgba(16,185,129,0.2)]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="break-words text-sm font-semibold text-slate-900">
                    {station.name}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusBadge}`}
                  >
                    {station.status === 'Available' && station.pressureBar >= 200 && (
                      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </span>
                    )}
                    {station.status}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {station.city} • {station.operator}
                  {hasOrigin && !corridorMode && eta && (
                    <span className="text-slate-700 font-medium">
                      {' '}
                      • {eta.roadKm} km ({eta.driveMins}m drive)
                    </span>
                  )}
                  {corridorMode && corridor && (
                    <span className="text-emerald-700 font-medium">
                      {' '}
                      • +{corridor.detourKm} km detour (+{corridor.detourMins}m)
                    </span>
                  )}
                </p>
              </div>

              <div
                className={`shrink-0 rounded-lg border px-2.5 py-1 text-center ${scoreBadge}`}
                title="Smart Refuel Score (0–100)"
              >
                <div className="text-sm font-bold leading-none">{scoreInfo.score}</div>
                <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider opacity-85">
                  Score
                </div>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                {scoreInfo.reasonTag}
              </span>
              <span className="text-[11px] text-slate-600">
                {scoreInfo.priceComparison.vsCityLabel}
              </span>
              <span className="ml-auto text-[11px] text-slate-500">
                Verified {station.lastVerifiedMinsAgo}m ago
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50/80 px-2.5 py-2 border border-slate-200/80">
                <span className="block text-[11px] text-slate-500">CNG Price</span>
                <span className="font-semibold text-slate-900">
                  ₹{station.pricePerKg.toFixed(2)}/kg
                </span>
              </div>

              <div className="rounded-lg bg-slate-50/80 px-2.5 py-2 border border-slate-200/80">
                <span className="block text-[11px] text-slate-500">Pressure / Fill</span>
                <span className={`font-semibold ${getPressureToneClass(station.pressureBar)}`}>
                  {station.pressureBar} bar ({scoreInfo.fillInfo.fillPercent}%)
                </span>
              </div>

              <div className="rounded-lg bg-slate-50/80 px-2.5 py-2 border border-slate-200/80">
                <span className="block text-[11px] text-slate-500">Queue + ETA</span>
                <span className={`font-semibold ${getWaitToneClass(station.waitMins)}`}>
                  {station.waitMins}m wait ({scoreInfo.totalTimeMins}m total)
                </span>
              </div>

              <div className="rounded-lg bg-slate-50/80 px-2.5 py-2 border border-slate-200/80">
                <span className="block text-[11px] text-slate-500">{tankSizeKg}kg Tank</span>
                <span className="font-semibold text-emerald-700">
                  ₹{Math.round(tankEstimate.fullTankCost)} • {formatTankSavingsLabel(tankEstimate)}
                </span>
              </div>
            </div>

            <div className="mt-2.5 rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-50/55 via-white to-emerald-50/35 px-2.5 py-2 text-[10px] text-slate-700 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-bold uppercase tracking-wider text-emerald-800">
                  Why This Rank?
                </span>
                <span className="font-semibold text-emerald-700">
                  {scoreInfo.score}/100 • {scoreInfo.reasonTag}
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-emerald-100/90 overflow-hidden">
                <div
                  className="h-full w-full rounded-full bg-gradient-to-r from-emerald-500 to-green-600 cng-progress-fill"
                  style={{ transform: `scaleX(${Math.max(0.04, scoreInfo.score / 100)})` }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  {
                    key: 'time',
                    label: 'ETA+Queue',
                    val: scoreInfo.breakdown.timeScore,
                    max: 30,
                    meta: `${
                      corridorMode && corridor
                        ? `+${corridor.detourMins}m`
                        : hasOrigin && eta
                          ? `${eta.driveMins}m`
                          : '0m'
                    }+${station.waitMins}m`,
                  },
                  {
                    key: 'pressure',
                    label: 'Pressure',
                    val: scoreInfo.breakdown.pressureScore,
                    max: 25,
                    meta: `${station.pressureBar} bar`,
                  },
                  {
                    key: 'price',
                    label: 'Price',
                    val: scoreInfo.breakdown.priceScore,
                    max: 20,
                    meta: `₹${station.pricePerKg.toFixed(0)}/kg`,
                  },
                  {
                    key: 'status',
                    label: 'Status',
                    val: scoreInfo.breakdown.statusScore,
                    max: 15,
                    meta: '',
                  },
                  {
                    key: 'fresh',
                    label: 'Fresh',
                    val: scoreInfo.breakdown.freshnessScore,
                    max: 10,
                    meta: `${station.lastVerifiedMinsAgo}m`,
                  },
                ].map((factor) => (
                  <span
                    key={factor.key}
                    className="inline-flex flex-col gap-0.5 rounded-md border border-slate-200/90 bg-white px-1.5 py-0.5"
                  >
                    <span>
                      {factor.label} <strong>{factor.val}/{factor.max}</strong>
                      {factor.meta ? ` (${factor.meta})` : ''}
                    </span>
                    <span className="block h-0.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <span
                        className="block h-full w-full rounded-full bg-emerald-500 cng-progress-fill"
                        style={{ transform: `scaleX(${Math.max(0.05, factor.val / factor.max)})` }}
                      />
                    </span>
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-slate-700 font-medium">
                  {station.activeNozzles} nozzles
                </span>
                {station.bookedSlotCount > 0 && (
                  <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-amber-700 font-medium">
                    {station.bookedSlotCount} slot{station.bookedSlotCount > 1 ? 's' : ''} booked
                  </span>
                )}
                {station.is24x7 && (
                  <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-emerald-700 font-medium">
                    24x7
                  </span>
                )}
                {station.hasCommercialLane && (
                  <span className="rounded border border-emerald-200 bg-emerald-50/70 px-1.5 py-0.5 text-emerald-700 font-medium">
                    Commercial Lane
                  </span>
                )}
                {station.payments.map((pay) => (
                  <span key={pay} className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-slate-600">
                    {pay}
                  </span>
                ))}
              </div>

              <div className="w-full sm:w-auto sm:ml-auto flex flex-wrap items-center justify-end gap-1.5">
                <button
                  type="button"
                  disabled={station.status === 'Maintenance' || station.activeNozzles === 0}
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelectStation?.(station.id)
                    onBookSlot?.(station)
                  }}
                  className="inline-flex min-h-[40px] sm:min-h-[32px] items-center justify-center rounded-lg bg-emerald-600 px-3 sm:px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 hover:shadow-xs active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
                >
                  Book Slot
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onSelectStation?.(station.id)
                    onOpenDetails?.(station)
                  }}
                  className="inline-flex min-h-[40px] sm:min-h-[32px] items-center justify-center rounded-lg border border-slate-200 bg-white px-3 sm:px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/40 active:scale-[0.98] transition-all duration-200"
                >
                  Details
                </button>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex min-h-[40px] sm:min-h-[32px] items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 sm:px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 active:scale-[0.98] transition-all duration-200"
                >
                  Directions ↗
                </a>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export default memo(StationList)
