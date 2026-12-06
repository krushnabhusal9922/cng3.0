import { memo, useEffect, useRef, useState } from 'react'
import { formatNotificationAge } from '../lib/notifications.js'

const ALERT_BADGES = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  tip: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  alert: 'border-rose-200 bg-rose-50 text-rose-700',
  info: 'border-slate-200 bg-slate-50 text-slate-700',
}

/**
 * Header Notification Bell button with unread count badge and dropdown smart-alerts panel.
 */
function NotificationBell({
  notifications = [],
  onMarkRead,
  onMarkAllRead,
  onLocateStation,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  const unreadCount = notifications.filter((item) => !item.read).length

  useEffect(() => {
    if (!isOpen) return undefined

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        className={`relative inline-flex min-h-[40px] sm:min-h-[34px] items-center justify-center rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-[0.97] cursor-pointer ${
          isOpen
            ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
            : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800'
        }`}
        title="Smart Alerts & Activity"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className="h-4 w-4 shrink-0"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
          />
        </svg>
        {unreadCount > 0 && (
          <span
            className={`ml-1 inline-flex min-w-4 h-4 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none ${
              isOpen ? 'bg-white text-emerald-700' : 'bg-emerald-600 text-white'
            }`}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Notification Center"
          className="absolute right-0 mt-2 w-[min(calc(100vw-1.5rem),24rem)] sm:w-96 z-[980] rounded-2xl border border-white/80 ring-1 ring-emerald-100/80 bg-white/90 backdrop-blur-lg shadow-[0_18px_42px_-12px_rgba(15,23,42,0.18)] text-slate-900 overflow-hidden cng-animate-dropdown"
        >
          <div className="border-b border-emerald-100 bg-emerald-50/50 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-900">
                Smart Alerts &amp; Activity ({notifications.length})
              </h3>
              <p className="text-[11px] text-slate-500">
                {unreadCount > 0 ? `${unreadCount} unread alert${unreadCount > 1 ? 's' : ''}` : 'All caught up'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={unreadCount === 0}
                onClick={() => onMarkAllRead?.()}
                className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                Mark all read
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500">
                No alerts right now. Telemetry &amp; booking updates appear here.
              </div>
            ) : (
              notifications.map((item) => {
                const badgeClass = ALERT_BADGES[item.type] ?? ALERT_BADGES.info
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (!item.read) onMarkRead?.(item.id)
                    }}
                    className={`p-3 text-xs transition-colors ${
                      item.read ? 'bg-white' : 'bg-emerald-50/45 hover:bg-emerald-50/70 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {!item.read && (
                          <span
                            aria-label="Unread"
                            className="h-2 w-2 rounded-full bg-emerald-600 shrink-0"
                          />
                        )}
                        <span className="font-bold text-slate-900 truncate">{item.title}</span>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold capitalize ${badgeClass}`}
                      >
                        {item.type}
                      </span>
                    </div>

                    <p className="mt-1 text-[11px] text-slate-600 leading-snug">{item.message}</p>

                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-500">
                      <span>{formatNotificationAge(item.createdAt)}</span>
                      <div className="flex items-center gap-2">
                        {item.stationId && onLocateStation && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (!item.read) onMarkRead?.(item.id)
                              onLocateStation(item.stationId)
                              setIsOpen(false)
                            }}
                            className="font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                          >
                            Locate Station &rarr;
                          </button>
                        )}
                        {!item.read && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              onMarkRead?.(item.id)
                            }}
                            className="font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default memo(NotificationBell)
