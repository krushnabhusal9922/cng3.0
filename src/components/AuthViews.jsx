import { useState } from 'react'
import { CITIES } from '../lib/presets.js'
import { DEMO_ACCOUNTS } from '../lib/auth.js'
import { TANK_SIZES_KG } from '../lib/scoring.js'

export function LoginView({
  onSubmitCredentials,
  onQuickDemoDriver,
  onQuickDemoAdmin,
  onNavigate,
}) {
  const [contact, setContact] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    const result = onSubmitCredentials(contact, password)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError('')
  }

  return (
    <div className="max-w-lg w-full mx-auto px-4 py-8 cng-animate-modal">
      <div className="rounded-2xl border border-white/80 bg-white/82 backdrop-blur-lg p-6 ring-1 ring-emerald-100/70 shadow-[0_14px_38px_-14px_rgba(5,150,105,0.2)] space-y-5">
        <div>
          <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
            Client-Side Session
          </span>
          <h2 className="mt-2 text-xl font-bold text-slate-900">Sign In to CNG Connect v2</h2>
          <p className="mt-1 text-xs text-slate-600">
            Access personalized tank &amp; city preferences, or manage live telemetry as an admin.
          </p>
        </div>

        {/* One-Click Demo Login Shortcuts */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-2.5">
          <div className="text-xs font-bold text-emerald-900">One-Click Demo Access</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onQuickDemoDriver}
              className="rounded-xl bg-emerald-600 px-3 py-2.5 text-left text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              <span className="block font-bold">Quick Demo Driver Login</span>
              <span className="block text-[11px] font-normal text-emerald-100 mt-0.5">
                {DEMO_ACCOUNTS[0].name} • 10kg • Pune
              </span>
            </button>
            <button
              type="button"
              onClick={onQuickDemoAdmin}
              className="rounded-xl border border-emerald-600 bg-white px-3 py-2.5 text-left text-xs font-semibold text-emerald-800 shadow-xs hover:bg-emerald-50 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              <span className="block font-bold">Quick Demo Admin Login</span>
              <span className="block text-[11px] font-normal text-slate-600 mt-0.5">
                {DEMO_ACCOUNTS[1].name} • Station Ops
              </span>
            </button>
          </div>
          <p className="text-[11px] text-slate-600">
            Demo credentials: <code>driver@cngconnect.in</code> / <code>driver123</code> or{' '}
            <code>admin@cngconnect.in</code> / <code>admin123</code>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="login-contact" className="block text-xs font-semibold text-slate-700 mb-1">
              Email or Phone Number
            </label>
            <input
              id="login-contact"
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="e.g. driver@cngconnect.in or 9876543210"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            Sign In with Credentials
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs">
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
          >
            Need an account? Register &rarr;
          </button>
          <button
            type="button"
            onClick={() => onNavigate('stations')}
            className="font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Continue to Stations without signing in
          </button>
        </div>
      </div>
    </div>
  )
}

export function RegisterView({ onRegisterAccount, onNavigate }) {
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('driver')
  const [preferredCity, setPreferredCity] = useState('Pune & PCMC')
  const [defaultTankSizeKg, setDefaultTankSizeKg] = useState(10)
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    const result = onRegisterAccount({
      name,
      contact,
      password,
      role,
      preferredCity,
      defaultTankSizeKg,
    })
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError('')
  }

  return (
    <div className="max-w-lg w-full mx-auto px-4 py-8 cng-animate-modal">
      <div className="rounded-2xl border border-white/80 bg-white/82 backdrop-blur-lg p-6 ring-1 ring-emerald-100/70 shadow-[0_14px_38px_-14px_rgba(5,150,105,0.2)] space-y-5">
        <div>
          <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
            LocalStorage Account Setup
          </span>
          <h2 className="mt-2 text-xl font-bold text-slate-900">Create CNG Connect Account</h2>
          <p className="mt-1 text-xs text-slate-600">
            Save your role, preferred metro region, and default tank capacity locally and sign in automatically.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rohan Patil"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-contact" className="block text-xs font-semibold text-slate-700 mb-1">
              Email or Mobile Number
            </label>
            <input
              id="reg-contact"
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="e.g. rohan@fleet.in or 9822011223"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700 mb-1">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 4 characters"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">Account Role</span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'driver', title: 'Driver / Fleet', desc: 'Find pumps & book slots' },
                { id: 'admin', title: 'Station Operator / Admin', desc: 'Manage telemetry & pumps' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRole(opt.id)}
                  className={`rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                    role === opt.id
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'
                  }`}
                >
                  <div className="text-xs font-bold">{opt.title}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-city" className="block text-xs font-semibold text-slate-700 mb-1">
                Preferred City
              </label>
              <select
                id="reg-city"
                value={preferredCity}
                onChange={(e) => setPreferredCity(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city === 'All' ? 'All India' : city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1">
                Default Tank Capacity
              </span>
              <div className="flex items-center gap-1.5">
                {TANK_SIZES_KG.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setDefaultTankSizeKg(size)}
                    className={`flex-1 rounded-lg border py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      defaultTankSizeKg === size
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50'
                    }`}
                  >
                    {size}kg
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
          >
            Create Account &amp; Sign In
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
          >
            Already have an account? Sign In &rarr;
          </button>
          <button
            type="button"
            onClick={() => onNavigate('stations')}
            className="font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Back to Stations
          </button>
        </div>
      </div>
    </div>
  )
}
