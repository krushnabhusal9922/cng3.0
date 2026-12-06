import { useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_PETROL_PRICE_PER_LITRE,
  TANK_SIZES_KG,
  calculateAllTankEstimates,
  calculateTankCostAndSavings,
} from '../lib/scoring.js'
import {
  STATUS_BADGE_CLASSES,
  getPressureToneClass,
  getWaitToneClass,
  validateTelemetryInput,
} from '../lib/formatting.js'

const STATUS_OPTIONS = ['Available', 'Low Pressure', 'Maintenance']

function buildRushHourSeries(station) {
  // 6 AM to 11 PM hourly multipliers reflecting typical Indian CNG station rush windows
  const profile = [
    { hour: 6, label: '6a', factor: 0.45 },
    { hour: 7, label: '7a', factor: 0.65 },
    { hour: 8, label: '8a', factor: 1.05 },
    { hour: 9, label: '9a', factor: 1.35 },
    { hour: 10, label: '10a', factor: 1.4 },
    { hour: 11, label: '11a', factor: 1.15 },
    { hour: 12, label: '12p', factor: 0.85 },
    { hour: 13, label: '1p', factor: 0.72 },
    { hour: 14, label: '2p', factor: 0.65 },
    { hour: 15, label: '3p', factor: 0.75 },
    { hour: 16, label: '4p', factor: 0.95 },
    { hour: 17, label: '5p', factor: 1.25 },
    { hour: 18, label: '6p', factor: 1.55 },
    { hour: 19, label: '7p', factor: 1.65 },
    { hour: 20, label: '8p', factor: 1.45 },
    { hour: 21, label: '9p', factor: 1.1 },
    { hour: 22, label: '10p', factor: 0.7 },
    { hour: 23, label: '11p', factor: 0.45 },
  ]

  const baseWait = Math.max(4, station.waitMins || 8)
  const commercialFactor = station.hasCommercialLane ? 0.9 : 1.08

  return profile.map((slot) => {
    const estimatedMins = Math.min(
      45,
      Math.max(2, Math.round(baseWait * slot.factor * commercialFactor)),
    )
    return {
      ...slot,
      mins: estimatedMins,
    }
  })
}

export default function StationDetail({
  station,
  tankSizeKg = 10,
  onClose,
  onSubmitReport,
  onBookSlot,
}) {
  // Interactive calculator state
  const [calcTankKg, setCalcTankKg] = useState(tankSizeKg)
  const [petrolPrice, setPetrolPrice] = useState(DEFAULT_PETROL_PRICE_PER_LITRE)
  const [adjustForPressure, setAdjustForPressure] = useState(true)

  // Live report form state
  const [reportPrice, setReportPrice] = useState(String(station?.pricePerKg ?? ''))
  const [reportPressure, setReportPressure] = useState(String(station?.pressureBar ?? ''))
  const [reportWait, setReportWait] = useState(String(station?.baseWaitMins ?? station?.waitMins ?? ''))
  const [reportStatus, setReportStatus] = useState(station?.status ?? 'Available')
  const [reportFeedback, setReportFeedback] = useState({ type: '', text: '' })

  useEffect(() => {
    setCalcTankKg(tankSizeKg)
  }, [tankSizeKg])

  useEffect(() => {
    if (!station) return
    setReportPrice(String(station.pricePerKg))
    setReportPressure(String(station.pressureBar))
    setReportWait(String(station.baseWaitMins ?? station.waitMins))
    setReportStatus(station.status)
    setReportFeedback({ type: '', text: '' })
  }, [station?.id, station?.pricePerKg, station?.pressureBar, station?.baseWaitMins, station?.waitMins, station?.status])

  const rushSeries = useMemo(() => (station ? buildRushHourSeries(station) : []), [station])
  const maxRushMins = useMemo(
    () => Math.max(15, ...rushSeries.map((item) => item.mins)),
    [rushSeries],
  )
  const bestWindow = useMemo(() => {
    if (rushSeries.length === 0) return null
    return rushSeries.reduce((best, curr) => (curr.mins < best.mins ? curr : best), rushSeries[0])
  }, [rushSeries])

  const calcResult = useMemo(() => {
    if (!station) return null
    return calculateTankCostAndSavings(station.pricePerKg, calcTankKg, {
      pressureBar: adjustForPressure ? station.pressureBar : 200,
      petrolPricePerLitre: petrolPrice,
    })
  }, [station, calcTankKg, adjustForPressure, petrolPrice])

  const standardTankRows = useMemo(() => {
    if (!station) return []
    return calculateAllTankEstimates(station.pricePerKg, {
      pressureBar: station.pressureBar,
      petrolPricePerLitre: petrolPrice,
    })
  }, [station, petrolPrice])

  useEffect(() => {
    if (!station) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [station, onClose])

  if (!station) return null

  const statusBadge = STATUS_BADGE_CLASSES[station.status] ?? STATUS_BADGE_CLASSES.Available

  const handleReportSubmit = (e) => {
    e.preventDefault()
    const validation = validateTelemetryInput({
      price: reportPrice,
      pressure: reportPressure,
      wait: reportWait,
    })
    if (!validation.ok) {
      setReportFeedback({
        type: 'error',
        text: validation.error,
      })
      return
    }

    onSubmitReport?.(station.id, {
      ...validation.values,
      status: reportStatus,
    })
    setReportFeedback({
      type: 'success',
      text: 'Live report saved — scores & map pins updated.',
    })
  }

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/35 p-3 sm:p-4 cng-animate-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl border border-white/80 ring-1 ring-emerald-100/80 bg-white/90 backdrop-blur-lg p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto text-slate-900 cng-animate-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header & Specs */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">{station.name}</h2>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadge}`}>
                {station.status === 'Available' && station.pressureBar >= 200 && (
                  <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                )}
                {station.status}
              </span>
              {station.isReported && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  Live Reported
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">{station.address}</p>
            <p className="text-xs text-slate-600 mt-1">
              {station.city} • {station.operator} • {station.lat.toFixed(4)}, {station.lng.toFixed(4)} • Verified{' '}
              {station.lastVerifiedMinsAgo === 0 ? 'just now' : `${station.lastVerifiedMinsAgo}m ago`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={station.status === 'Maintenance' || station.activeNozzles === 0}
              onClick={() => onBookSlot?.(station)}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
            >
              Book Slot{station.bookedSlotCount > 0 ? ` (${station.bookedSlotCount} booked)` : ''}
            </button>
            <a
              href={station.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 active:scale-[0.98] transition-all duration-200"
            >
              Directions ↗
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all duration-200"
            >
              Close
            </button>
          </div>
        </div>

        {/* Key Specs Grid */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <span className="text-slate-500 block">Price / kg</span>
            <span className="text-base font-bold text-slate-900">₹{station.pricePerKg.toFixed(2)}</span>
            <span className="block text-[11px] text-emerald-700 mt-0.5">
              {station.scoreInfo.priceComparison.vsCityLabel}
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <span className="text-slate-500 block">Cascade Pressure</span>
            <span className={`text-base font-bold ${getPressureToneClass(station.pressureBar)}`}>
              {station.pressureBar} bar
            </span>
            <span className="block text-[11px] text-slate-600 mt-0.5">
              {station.scoreInfo.fillInfo.label} ({station.scoreInfo.fillInfo.fillPercent}%)
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <span className="text-slate-500 block">Queue &amp; Total ETA</span>
            <span className={`text-base font-bold ${getWaitToneClass(station.waitMins)}`}>
              {station.waitMins} min wait
            </span>
            <span className="block text-[11px] text-slate-600 mt-0.5">
              {station.scoreInfo.totalTimeMins} min total stop
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <span className="text-slate-500 block">Dispensers &amp; Hours</span>
            <span className="text-base font-bold text-slate-900">{station.activeNozzles} active</span>
            <span className="block text-[11px] text-slate-600 mt-0.5">
              {station.is24x7 ? 'Open 24x7' : 'Daytime Ops'} •{' '}
              {station.hasCommercialLane ? 'Commercial Lane' : 'Standard Lanes'}
            </span>
          </div>
        </div>

        {/* Payments & Amenities */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
          {station.payments.map((pay) => (
            <span
              key={pay}
              className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700"
            >
              {pay}
            </span>
          ))}
          {station.amenities.map((amenity) => (
            <span
              key={amenity}
              className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-slate-700"
            >
              {amenity}
            </span>
          ))}
        </div>

        {/* Smart Refuel Score Breakdown ("Why This Rank?") */}
        <div className="mt-4 rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-50/50 via-white to-slate-50 p-3.5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-emerald-800 font-bold">
                Why This Rank? — Smart Refuel Score
              </span>
              <div className="text-sm font-semibold text-emerald-700">
                {station.scoreInfo.reasonTag} • {station.scoreInfo.priceComparison.vsPanIndiaLabel}
              </div>
            </div>
            <div className="text-2xl font-extrabold text-emerald-700">
              {station.scoreInfo.score}/100
            </div>
          </div>

          <div className="mt-2.5 h-2 w-full rounded-full bg-emerald-100/90 overflow-hidden">
            <div
              className="h-full w-full rounded-full bg-gradient-to-r from-emerald-500 to-green-600 cng-progress-fill"
              style={{ transform: `scaleX(${Math.max(0.03, station.scoreInfo.score / 100)})` }}
            />
          </div>

          <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-[11px]">
            {[
              [
                'Drive + Wait',
                station.scoreInfo.breakdown.timeScore,
                30,
                `${station.eta?.driveMins ?? 0}m + ${station.waitMins}m`,
              ],
              [
                'Pressure',
                station.scoreInfo.breakdown.pressureScore,
                25,
                `${station.pressureBar} bar`,
              ],
              [
                'CNG Price',
                station.scoreInfo.breakdown.priceScore,
                20,
                `₹${station.pricePerKg.toFixed(2)}/kg`,
              ],
              [
                'Status',
                station.scoreInfo.breakdown.statusScore,
                15,
                station.status,
              ],
              [
                'Freshness',
                station.scoreInfo.breakdown.freshnessScore,
                10,
                `${station.lastVerifiedMinsAgo}m ago`,
              ],
            ].map(([label, val, max, sub]) => (
              <div key={label} className="rounded-lg border border-slate-200 bg-white p-2 flex flex-col justify-between gap-1">
                <div>
                  <span className="block text-slate-500">{label}</span>
                  <span className="font-bold text-slate-900 block">
                    {val}/{max}
                  </span>
                  <span className="block text-[10px] text-emerald-700 font-medium mt-0.5 truncate">
                    {sub}
                  </span>
                </div>
                <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full w-full rounded-full bg-emerald-500 cng-progress-fill"
                    style={{ transform: `scaleX(${Math.max(0.04, val / max)})` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Rush-Hour Bar Chart */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                Rush-Hour Wait Profile (6 AM – 11 PM)
              </h3>
              <p className="text-[11px] text-slate-500">
                Estimated queue duration by hour based on station throughput &amp; current wait
              </p>
            </div>
            {bestWindow && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                Best window: {bestWindow.label} (~{bestWindow.mins}m wait)
              </span>
            )}
          </div>

          <div className="flex items-end gap-1 sm:gap-1.5 h-32 pt-4">
            {rushSeries.map((slot) => {
              const heightPct = Math.max(12, Math.round((slot.mins / maxRushMins) * 100))
              const barColor =
                slot.mins <= 10
                  ? 'bg-emerald-500 hover:bg-emerald-600'
                  : slot.mins <= 20
                    ? 'bg-amber-500 hover:bg-amber-600'
                    : 'bg-rose-500 hover:bg-rose-600'

              return (
                <div
                  key={slot.hour}
                  className="flex-1 flex flex-col items-center justify-end h-full group"
                  title={`${slot.label}: ~${slot.mins} min wait`}
                >
                  <span className="text-[9px] font-medium text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity mb-1">
                    {slot.mins}m
                  </span>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-t transition-all ${barColor}`}
                  />
                  <span className="mt-1 text-[9px] text-slate-500">{slot.label}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Interactive Full-Tank Cost & Savings Calculator */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
              Interactive Full-Tank Cost &amp; Savings Calculator
            </h3>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={adjustForPressure}
                onChange={(e) => setAdjustForPressure(e.target.checked)}
                className="rounded border-slate-300 bg-white text-emerald-600"
              />
              Adjust for {station.pressureBar} bar ({station.scoreInfo.fillInfo.fillPercent}% fill)
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-700 mb-1.5">
                <span>Tank Capacity</span>
                <span className="font-bold text-slate-900">{calcTankKg} kg</span>
              </div>
              <div className="flex items-center gap-1.5 mb-2">
                {TANK_SIZES_KG.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setCalcTankKg(size)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${calcTankKg === size
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                  >
                    {size} kg
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={5}
                max={24}
                step={1}
                value={calcTankKg}
                onChange={(e) => setCalcTankKg(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-700 mb-1.5">
                <label htmlFor="calc-petrol-price">Benchmark Petrol Price</label>
                <span className="font-bold text-slate-900">₹{petrolPrice.toFixed(2)}/L</span>
              </div>
              <input
                id="calc-petrol-price"
                type="range"
                min={90}
                max={120}
                step={0.5}
                value={petrolPrice}
                onChange={(e) => setPetrolPrice(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer mt-2"
              />
            </div>
          </div>

          {calcResult && (
            <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                <span className="block text-[11px] text-slate-500">
                  CNG Fill ({calcResult.actualFillKg} kg)
                </span>
                <span className="text-base font-bold text-slate-900">
                  ₹{calcResult.pressureAdjustedCost.toFixed(0)}
                </span>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                <span className="block text-[11px] text-slate-500">Petrol Equivalent</span>
                <span className="text-base font-bold text-slate-700">
                  ₹{calcResult.actualPetrolEquivalentCost.toFixed(0)}
                </span>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5">
                <span className="block text-[11px] text-emerald-700 font-medium">Net Savings</span>
                <span className="text-base font-bold text-emerald-700">
                  {Math.round(calcResult.actualSavingsVsPetrol) > 0
                    ? `₹${Math.round(calcResult.actualSavingsVsPetrol)} (${calcResult.savingsPercent}%)`
                    : '₹0 (0%)'}
                </span>
              </div>
            </div>
          )}

          <div className="mt-3 grid grid-cols-3 gap-2 text-[11px] text-slate-600">
            {standardTankRows.map((row) => (
              <div key={row.tankKg} className="rounded border border-slate-200 bg-white px-2.5 py-1.5">
                <span className="font-semibold text-slate-900">{row.tankKg}kg:</span> ₹
                {row.fullTankCost.toFixed(0)}{' '}
                {Math.round(row.savingsVsPetrol) > 0
                  ? `(Save ₹${Math.round(row.savingsVsPetrol)})`
                  : '(Parity)'}
              </div>
            ))}
          </div>
        </div>

        {/* Live Telemetry Report Form */}
        <form
          onSubmit={handleReportSubmit}
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                Report Live Station Update
              </h3>
              <p className="text-[11px] text-slate-600">
                Updates persist in localStorage and recalculate Smart Refuel Scores &amp; map pins immediately.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label htmlFor="report-price" className="block text-[11px] font-medium text-slate-700 mb-1">
                Price (₹/kg)
              </label>
              <input
                id="report-price"
                type="number"
                step="0.01"
                min="40"
                max="200"
                value={reportPrice}
                onChange={(e) => setReportPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="report-pressure" className="block text-[11px] font-medium text-slate-700 mb-1">
                Pressure (bar)
              </label>
              <input
                id="report-pressure"
                type="number"
                step="1"
                min="100"
                max="260"
                value={reportPressure}
                onChange={(e) => setReportPressure(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="report-wait" className="block text-[11px] font-medium text-slate-700 mb-1">
                Wait (mins)
              </label>
              <input
                id="report-wait"
                type="number"
                step="1"
                min="0"
                max="90"
                value={reportWait}
                onChange={(e) => setReportWait(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="report-status" className="block text-[11px] font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                id="report-status"
                value={reportStatus}
                onChange={(e) => setReportStatus(e.target.value)}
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

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`text-xs font-medium ${reportFeedback.type === 'error' ? 'text-rose-700' : 'text-emerald-700'
                }`}
            >
              {reportFeedback.text}
            </span>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              Submit Live Report
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
