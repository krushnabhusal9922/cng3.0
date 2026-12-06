import { memo } from 'react'
import { DEFAULT_NEARBY_RADIUS_KM } from '../lib/routing.js'

const PAYMENT_MODES = ['UPI', 'FASTag', 'Cash', 'Fleet Card']

const SORT_OPTIONS = [
  { value: 'score', label: 'Smart Refuel Score' },
  { value: 'fastest', label: 'Fastest Total Time' },
  { value: 'price', label: 'Lowest Price' },
  { value: 'pressure', label: 'Highest Pressure' },
  { value: 'nearest', label: 'Nearest' },
]

/**
 * Stations view filter pills (pressure, queue wait, payments, 24x7, commercial lane),
 * nearby/all-India toggle, and sort selector.
 */
function StationFiltersBar({
  onlyFullPressure,
  onToggleFullPressure,
  maxWaitMins,
  onMaxWaitChange,
  selectedPayments,
  onTogglePaymentMode,
  only24x7,
  onToggle24x7,
  onlyCommercial,
  onToggleCommercial,
  activeFilterCount,
  onResetFilters,
  isNearbyFilterActive,
  isNearbyEligible,
  onSetForceShowAllIndia,
  totalStationsCount,
  visibleStationsCount,
  sortBy,
  onSortChange,
}) {
  return (
    <section className="relative z-20 border-b border-emerald-100/80 bg-white/75 backdrop-blur-md px-3.5 py-2.5 sm:px-4 lg:px-6">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:overflow-visible sm:flex-wrap">
          <button
            type="button"
            onClick={onToggleFullPressure}
            className={`shrink-0 whitespace-nowrap inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              onlyFullPressure
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold'
                : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/40'
            }`}
          >
            &ge;200 bar Only
          </button>

          <select
            aria-label="Max wait time"
            value={maxWaitMins}
            onChange={(e) => onMaxWaitChange(e.target.value)}
            className="shrink-0 min-h-[40px] sm:min-h-[34px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">Max Wait: Any</option>
            <option value="10">Wait &le; 10 min</option>
            <option value="15">Wait &le; 15 min</option>
            <option value="25">Wait &le; 25 min</option>
          </select>

          {PAYMENT_MODES.map((mode) => {
            const active = selectedPayments.includes(mode)
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onTogglePaymentMode(mode)}
                className={`shrink-0 whitespace-nowrap inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/40'
                }`}
              >
                {mode}
              </button>
            )
          })}

          <button
            type="button"
            onClick={onToggle24x7}
            className={`shrink-0 whitespace-nowrap inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              only24x7
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold'
                : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/40'
            }`}
          >
            24x7
          </button>

          <button
            type="button"
            onClick={onToggleCommercial}
            className={`shrink-0 whitespace-nowrap inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              onlyCommercial
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold'
                : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/40'
            }`}
          >
            Commercial Lane
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="shrink-0 whitespace-nowrap inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Reset Filters ({activeFilterCount})
            </button>
          )}
        </div>

        <div className="w-full lg:w-auto shrink-0 flex flex-wrap items-center justify-between lg:justify-end gap-2">
          {isNearbyFilterActive && (
            <div className="inline-flex min-h-[40px] sm:min-h-[34px] flex-wrap items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-800">
              <span>Showing nearby stations (&le;{DEFAULT_NEARBY_RADIUS_KM} km)</span>
              <button
                type="button"
                onClick={() => onSetForceShowAllIndia(true)}
                className="inline-flex min-h-[28px] sm:min-h-0 items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                Show All {totalStationsCount} India Stations
              </button>
            </div>
          )}

          {!isNearbyFilterActive && isNearbyEligible && (
            <button
              type="button"
              onClick={() => onSetForceShowAllIndia(false)}
              className="inline-flex min-h-[40px] sm:min-h-[34px] items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              Show Nearby (&le;{DEFAULT_NEARBY_RADIUS_KM} km)
            </button>
          )}

          <div className="flex items-center gap-2 ml-auto lg:ml-0">
            <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
              {visibleStationsCount} stations
            </span>
            <select
              aria-label="Sort stations"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              className="min-h-[40px] sm:min-h-[34px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-emerald-500 focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </section>
  )
}

export default memo(StationFiltersBar)
