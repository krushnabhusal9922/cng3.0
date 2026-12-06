import { useEffect, useState } from 'react'

function formatBookingPassSummary(booking) {
  if (!booking) return ''
  return [
    `CNG Connect Pass: ${booking.id}`,
    `Station: ${booking.stationName} (${booking.city} • ${booking.operator})`,
    `Slot: ${booking.slotWindow} | Status: ${booking.status}`,
    `Vehicle: ${booking.vehicleCategory} | Fill: ${booking.targetKg} kg (~₹${Math.round(booking.estimatedCost)})`,
    `Pressure: ${booking.pressureBar} bar (${booking.fillPercent}% fill)`,
    booking.address ? `Address: ${booking.address}` : null,
    booking.mapsUrl ? `Directions: ${booking.mapsUrl}` : null,
  ]
    .filter(Boolean)
    .join('\n')
}

export default function BookingsDrawer({
  isOpen,
  onClose,
  bookings = [],
  onCancelBooking,
  onSelectStation,
  onCopiedSummary,
}) {
  const [copiedKey, setCopiedKey] = useState('')

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const confirmedBookings = bookings.filter((b) => b.status === 'Confirmed')
  const confirmedCount = confirmedBookings.length

  const copySummaryText = async (text, key, notifyMeta) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.setAttribute('readonly', '')
        textarea.style.position = 'absolute'
        textarea.style.left = '-9999px'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand?.('copy')
        document.body.removeChild(textarea)
      }
      setCopiedKey(key)
      onCopiedSummary?.(notifyMeta)
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? '' : prev))
      }, 2200)
    } catch {
      setCopiedKey(key)
      onCopiedSummary?.(notifyMeta)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[1060] flex justify-end bg-slate-900/35 cng-animate-backdrop"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md h-full bg-white/90 backdrop-blur-lg border-l border-white/80 ring-1 ring-emerald-100/70 shadow-2xl flex flex-col text-slate-900 cng-animate-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-emerald-100 px-4 py-3.5 bg-emerald-50/40 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              My CNG Bookings ({confirmedCount} active)
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Booking passes persist in localStorage and update station queue counts live
            </p>
            {confirmedCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  copySummaryText(
                    confirmedBookings.map(formatBookingPassSummary).join('\n\n---\n\n'),
                    'ALL_CONFIRMED',
                    {
                      title: 'Booking Summary Copied',
                      message: `Copied ${confirmedCount} confirmed booking pass${confirmedCount > 1 ? 'es' : ''} to clipboard.`,
                    },
                  )
                }
                className="mt-2 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
              >
                {copiedKey === 'ALL_CONFIRMED'
                  ? `Copied ${confirmedCount} Active Pass${confirmedCount > 1 ? 'es' : ''}`
                  : `Copy Active Summary (${confirmedCount})`}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-emerald-50/20">
          {bookings.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
              <p className="text-sm font-semibold text-slate-900">No slot bookings yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Click &ldquo;Book Slot&rdquo; on any available station card or detail view to generate a booking pass.
              </p>
            </div>
          ) : (
            bookings.map((booking) => {
              const isConfirmed = booking.status === 'Confirmed'
              const isCopied = copiedKey === booking.id
              return (
                <div
                  key={booking.id}
                  className={`rounded-xl border bg-white p-3.5 text-xs shadow-sm ${
                    isConfirmed
                      ? 'border-emerald-200'
                      : 'border-slate-200 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold tracking-wide text-emerald-700">
                        {booking.id}
                      </div>
                      <h3 className="font-semibold text-sm text-slate-900 mt-0.5">
                        {booking.stationName}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {booking.city} • {booking.operator}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                        isConfirmed
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-rose-200 bg-rose-50 text-rose-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                      <span className="block text-slate-500">Slot Window</span>
                      <span className="font-semibold text-slate-900">{booking.slotWindow}</span>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                      <span className="block text-slate-500">Vehicle</span>
                      <span className="font-semibold text-slate-900">{booking.vehicleCategory}</span>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                      <span className="block text-slate-500">Target &amp; Cost</span>
                      <span className="font-semibold text-emerald-700">
                        {booking.targetKg} kg • ₹{Math.round(booking.estimatedCost)}
                      </span>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                      <span className="block text-slate-500">Pressure Fill</span>
                      <span className="font-semibold text-emerald-700">
                        {booking.pressureBar} bar ({booking.fillPercent}%)
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 rounded-lg border border-emerald-200/80 bg-emerald-50/40 px-2.5 py-1.5 text-[11px] text-slate-700 flex items-center justify-between gap-2">
                    <span className="font-mono truncate select-all">
                      {booking.id} | {booking.slotWindow} | {booking.targetKg}kg (₹
                      {Math.round(booking.estimatedCost)})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copySummaryText(formatBookingPassSummary(booking), booking.id, {
                          title: 'Booking Pass Copied',
                          message: `${booking.id} • ${booking.stationName} (${booking.slotWindow})`,
                        })
                      }
                      className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                        isCopied
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50'
                      }`}
                    >
                      {isCopied ? 'Copied' : 'Copy Pass'}
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <a
                      href={booking.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                    >
                      Directions ↗
                    </a>
                    <button
                      type="button"
                      onClick={() => onSelectStation?.(booking.stationId)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Locate
                    </button>
                    {isConfirmed && (
                      <button
                        type="button"
                        onClick={() => onCancelBooking?.(booking.id)}
                        className="ml-auto rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </aside>
    </div>
  )
}
