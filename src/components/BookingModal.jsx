import { useEffect, useMemo, useState } from 'react'
import {
  calculateTankCostAndSavings,
  calculateTankFillByPressure,
} from '../lib/scoring.js'

const TIME_SLOTS = [
  { id: 'next-15', label: 'Next 15 mins', note: 'Express arrival' },
  { id: '15-30', label: '15–30 mins', note: 'Standard queue' },
  { id: '30-45', label: '30–45 mins', note: 'Planned stop' },
  { id: 'evening-peak', label: 'Evening / Peak (6–9 PM)', note: 'Reserved peak slot' },
]

const VEHICLE_CATEGORIES = [
  { id: 'hatchback-sedan', label: 'Hatchback / Sedan', defaultKg: 10 },
  { id: 'auto-3w', label: 'Auto / 3-Wheeler', defaultKg: 5 },
  { id: 'suv-mpv', label: 'SUV / MPV', defaultKg: 14 },
  { id: 'commercial-lcv', label: 'Commercial / LCV', defaultKg: 16 },
]

export default function BookingModal({
  station,
  defaultTankSizeKg = 10,
  activeBookingsForStation = [],
  onClose,
  onConfirmBooking,
  onOpenMyBookings,
}) {
  const [slotWindow, setSlotWindow] = useState(TIME_SLOTS[0].label)
  const [vehicleCategory, setVehicleCategory] = useState(VEHICLE_CATEGORIES[0].label)
  const [inputMode, setInputMode] = useState('kg') // 'kg' | 'inr'
  const [targetKg, setTargetKg] = useState(defaultTankSizeKg)
  const [targetInr, setTargetInr] = useState(Math.round(defaultTankSizeKg * (station?.pricePerKg || 100)))
  const [confirmedPass, setConfirmedPass] = useState(null)

  useEffect(() => {
    setConfirmedPass(null)
    setSlotWindow(TIME_SLOTS[0].label)
    setVehicleCategory(VEHICLE_CATEGORIES[0].label)
    setInputMode('kg')
    setTargetKg(defaultTankSizeKg)
    if (station) {
      setTargetInr(Math.round(defaultTankSizeKg * station.pricePerKg))
    }
  }, [station?.id, defaultTankSizeKg])

  const slotCounts = useMemo(() => {
    const map = {}
    activeBookingsForStation.forEach((b) => {
      map[b.slotWindow] = (map[b.slotWindow] || 0) + 1
    })
    return map
  }, [activeBookingsForStation])

  const estimate = useMemo(() => {
    if (!station) return null
    const safePrice = Math.max(1, Number(station.pricePerKg) || 100)
    const fillInfo = calculateTankFillByPressure(station.pressureBar)
    const rawKg =
      inputMode === 'kg'
        ? Math.max(1, Number(targetKg) || 1)
        : Math.max(1, (Number(targetInr) || 0) / safePrice)

    const clampedKg = Number(Math.min(30, rawKg).toFixed(2))
    const tankMath = calculateTankCostAndSavings(safePrice, clampedKg, {
      pressureBar: station.pressureBar,
    })

    const estimatedCost =
      inputMode === 'inr'
        ? Number((clampedKg * safePrice).toFixed(2))
        : tankMath.fullTankCost

    return {
      targetKg: clampedKg,
      estimatedCost,
      pressureAdjustedKg: tankMath.actualFillKg,
      pressureAdjustedCost: tankMath.pressureAdjustedCost,
      savingsVsPetrol: tankMath.savingsVsPetrol,
      fillInfo,
    }
  }, [station, inputMode, targetKg, targetInr])

  useEffect(() => {
    if (!station) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [station, onClose])

  if (!station || !estimate) return null

  const handleVehicleChange = (nextLabel) => {
    setVehicleCategory(nextLabel)
    const found = VEHICLE_CATEGORIES.find((v) => v.label === nextLabel)
    if (found) {
      setTargetKg(found.defaultKg)
      setTargetInr(Math.round(found.defaultKg * station.pricePerKg))
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const created = onConfirmBooking?.({
      station,
      slotWindow,
      vehicleCategory,
      inputMode,
      targetKg: estimate.targetKg,
      estimatedCost: estimate.estimatedCost,
      pressureBar: station.pressureBar,
      fillPercent: estimate.fillInfo.fillPercent,
    })
    if (created) {
      setConfirmedPass(created)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[1020] flex items-center justify-center bg-slate-900/35 p-3 sm:p-4 cng-animate-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-white/80 ring-1 ring-emerald-100/80 bg-white/90 backdrop-blur-lg p-4 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto text-slate-900 cng-animate-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
              Online CNG Slot Booking
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
              {station.name}
            </h2>
            <p className="text-xs text-slate-500">
              {station.city} • {station.operator} • ₹{station.pricePerKg.toFixed(2)}/kg •{' '}
              {station.pressureBar} bar ({estimate.fillInfo.fillPercent}% fill)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
        </div>

        {confirmedPass ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-emerald-700 font-semibold">
                    Booking Pass Confirmed
                  </div>
                  <div className="text-lg font-extrabold tracking-wide text-slate-900 mt-0.5">
                    {confirmedPass.id}
                  </div>
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  {confirmedPass.status}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                  <span className="block text-slate-500">Slot Window</span>
                  <span className="font-semibold text-slate-900">{confirmedPass.slotWindow}</span>
                </div>
                <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                  <span className="block text-slate-500">Vehicle Category</span>
                  <span className="font-semibold text-slate-900">{confirmedPass.vehicleCategory}</span>
                </div>
                <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                  <span className="block text-slate-500">Target Fill &amp; Cost</span>
                  <span className="font-semibold text-emerald-700">
                    {confirmedPass.targetKg} kg • ₹{Math.round(confirmedPass.estimatedCost)}
                  </span>
                </div>
                <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                  <span className="block text-slate-500">Pressure Fill Info</span>
                  <span className="font-semibold text-emerald-700">
                    {confirmedPass.pressureBar} bar ({confirmedPass.fillPercent}%)
                  </span>
                </div>
              </div>

              <p className="mt-3 text-[11px] text-slate-600">
                Station queue &amp; slot count updated live. Show Booking ID{' '}
                <strong className="text-slate-900">{confirmedPass.id}</strong> at the dispenser lane.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose?.()
                  onOpenMyBookings?.()
                }}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                View My Bookings
              </button>
              <a
                href={confirmedPass.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Directions ↗
              </a>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {/* Time Slot Selection */}
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-2">
                <span>Select Arrival Time Slot</span>
                <span className="text-[11px] text-slate-500">
                  Current queue: {station.waitMins} min • {activeBookingsForStation.length} online booked
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TIME_SLOTS.map((slot) => {
                  const selected = slotWindow === slot.label
                  const count = slotCounts[slot.label] || 0
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSlotWindow(slot.label)}
                      className={`text-left rounded-xl border p-2.5 transition-colors ${
                        selected
                          ? 'border-emerald-500 bg-emerald-50 text-slate-900'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{slot.label}</span>
                        <span className="text-[10px] rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                          {count} booked
                        </span>
                      </div>
                      <span className="block text-[11px] text-slate-500 mt-0.5">{slot.note}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Vehicle Category */}
            <div>
              <label
                htmlFor="booking-vehicle-category"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Vehicle Category
              </label>
              <select
                id="booking-vehicle-category"
                value={vehicleCategory}
                onChange={(e) => handleVehicleChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                {VEHICLE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.label}>
                    {cat.label} (Typical {cat.defaultKg} kg)
                  </option>
                ))}
              </select>
            </div>

            {/* Target CNG kg or ₹ Amount */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-700">Refuel Target</span>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setInputMode('kg')}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      inputMode === 'kg' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                    }`}
                  >
                    By kg
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputMode('inr')}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      inputMode === 'inr' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                    }`}
                  >
                    By ₹ Amount
                  </button>
                </div>
              </div>

              {inputMode === 'kg' ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {[6, 8, 10, 14].map((kg) => (
                      <button
                        key={kg}
                        type="button"
                        onClick={() => setTargetKg(kg)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                          Number(targetKg) === kg
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-emerald-50'
                        }`}
                      >
                        {kg} kg
                      </button>
                    ))}
                    <input
                      type="number"
                      min="1"
                      max="30"
                      step="0.5"
                      value={targetKg}
                      onChange={(e) => setTargetKg(e.target.value)}
                      className="ml-auto w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {[300, 500, 800, 1200].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTargetInr(amt)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                        Number(targetInr) === amt
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-emerald-50'
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                  <input
                    type="number"
                    min="100"
                    max="3500"
                    step="50"
                    value={targetInr}
                    onChange={(e) => setTargetInr(e.target.value)}
                    className="ml-auto w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Estimated Cost & Pressure Fill Summary */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 grid grid-cols-3 gap-2.5 text-center text-xs">
              <div>
                <span className="block text-[11px] text-slate-500">Estimated Cost</span>
                <span className="text-sm font-bold text-slate-900">
                  ₹{Math.round(estimate.estimatedCost)}
                </span>
                <span className="block text-[10px] text-slate-500">
                  ({estimate.targetKg} kg @ ₹{station.pricePerKg.toFixed(2)})
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-slate-500">Pressure Fill</span>
                <span className="text-sm font-bold text-emerald-700">
                  {estimate.fillInfo.fillPercent}% ({station.pressureBar} bar)
                </span>
                <span className="block text-[10px] text-slate-500">
                  ~{estimate.pressureAdjustedKg} kg actual
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-slate-500">Vs Petrol</span>
                <span className="text-sm font-bold text-emerald-700">
                  Save ₹{Math.round(estimate.savingsVsPetrol)}
                </span>
                <span className="block text-[10px] text-slate-500">
                  {estimate.fillInfo.label}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
              >
                Confirm Booking Pass
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
