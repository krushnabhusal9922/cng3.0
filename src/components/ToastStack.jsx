const TOAST_STYLES = {
  success: {
    container: 'border-emerald-300/80 bg-white/88 backdrop-blur-md ring-1 ring-white/70',
    badge: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    icon: '✓',
  },
  warning: {
    container: 'border-amber-300/80 bg-white/88 backdrop-blur-md ring-1 ring-white/70',
    badge: 'bg-amber-50 border-amber-200 text-amber-800',
    icon: '!',
  },
  alert: {
    container: 'border-rose-300/80 bg-white/88 backdrop-blur-md ring-1 ring-white/70',
    badge: 'bg-rose-50 border-rose-200 text-rose-700',
    icon: '!',
  },
  info: {
    container: 'border-emerald-200/80 bg-white/88 backdrop-blur-md ring-1 ring-white/70',
    badge: 'bg-emerald-50/70 border-emerald-200 text-emerald-700',
    icon: 'i',
  },
}

/**
 * Lightweight, dismissible top-right toast alert stack styled in the green-and-white palette.
 */
export default function ToastStack({ toasts = [], onDismiss }) {
  if (!Array.isArray(toasts) || toasts.length === 0) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 right-4 z-[1100] w-80 max-w-[calc(100vw-2rem)] space-y-2 pointer-events-none"
    >
      {toasts.map((toast) => {
        const tone = TOAST_STYLES[toast.type] ?? TOAST_STYLES.info
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl border ${tone.container} p-3 shadow-lg flex items-start gap-2.5 text-xs cng-animate-toast`}
          >
            <span
              aria-hidden="true"
              className={`shrink-0 inline-flex h-5 w-5 items-center justify-center rounded-full border font-bold text-[11px] ${tone.badge}`}
            >
              {tone.icon}
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-slate-900 leading-snug">{toast.title}</div>
              {toast.message && (
                <p className="mt-0.5 text-[11px] text-slate-600 leading-snug">{toast.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss?.(toast.id)}
              aria-label="Dismiss toast"
              className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )
      })}
    </div>
  )
}
