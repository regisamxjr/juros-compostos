import { useState } from 'react'
import { useEurDropAlert } from '../hooks/useEurDropAlert'

function formatBrl(value: number) {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })
}

function formatPct(value: number) {
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`
}

function formatDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  if (!year || !month || !day) return date
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

export default function EurDropAlert() {
  const { prefs, status, setPrefs, enableBrowserNotifications } = useEurDropAlert()
  const [open, setOpen] = useState(false)
  const notificationsSupported =
    typeof window !== 'undefined' && 'Notification' in window

  const badgeActive = prefs.enabled && status.triggered
  const changeLabel =
    status.changePct !== null ? formatPct(status.changePct) : null

  return (
    <div className="relative z-20 shrink-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="EUR/BRL drop alerts"
        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-sm transition ${
          badgeActive
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
            : prefs.enabled
              ? 'border-[#8da9c4]/bg-white text-[#0b2545] hover:border-[#134074]'
              : 'border-gray-200 bg-white text-gray-500 hover:border-gray-300'
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            badgeActive
              ? 'bg-emerald-500'
              : prefs.enabled
                ? 'bg-[#134074]'
                : 'bg-gray-300'
          }`}
          aria-hidden
        />
        {badgeActive ? 'BRL up vs EUR' : 'EUR alert'}
        {changeLabel ? (
          <span className={badgeActive ? 'text-emerald-700' : 'text-gray-500'}>
            {changeLabel}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-gray-200 bg-white p-4 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-[#0b2545]">
                EUR drop vs BRL
              </h4>
              <p className="mt-0.5 text-xs leading-relaxed text-gray-500">
                Alert when the euro falls against the real (BRL appreciation).
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#0b2545]">
              <input
                type="checkbox"
                checked={prefs.enabled}
                onChange={(e) => setPrefs({ enabled: e.target.checked })}
                className="h-4 w-4 accent-[#134074]"
              />
              On
            </label>
          </div>

          {prefs.enabled ? (
            <div className="mt-3 space-y-3">
              <label className="block text-xs text-gray-600">
                Drop threshold (EUR vs BRL)
                <span className="mt-1 flex items-center gap-1">
                  <input
                    type="number"
                    min={0.5}
                    max={50}
                    step={0.5}
                    value={prefs.thresholdPct}
                    onChange={(e) =>
                      setPrefs({ thresholdPct: Number(e.target.value) || 2 })
                    }
                    className="w-20 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm font-semibold text-[#0b2545] outline-none focus:border-[#134074]"
                  />
                  <span className="font-semibold text-[#0b2545]">%</span>
                </span>
              </label>

              {notificationsSupported ? (
                <button
                  type="button"
                  onClick={() => void enableBrowserNotifications()}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    prefs.browserNotifications
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-[#134074] text-white hover:bg-[#0b2545]'
                  }`}
                >
                  {prefs.browserNotifications
                    ? 'Browser notifications on'
                    : 'Enable browser notifications'}
                </button>
              ) : (
                <p className="text-xs text-gray-500">
                  Browser notifications are not supported here.
                </p>
              )}

              {status.loading ? (
                <p className="text-sm text-[#134074]">Checking EUR/BRL...</p>
              ) : null}

              {status.error ? (
                <p className="text-sm text-red-600">{status.error}</p>
              ) : null}

              {!status.loading && !status.error && status.changePct !== null ? (
                status.triggered ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
                    <p className="font-semibold">Real appreciated vs euro</p>
                    <p className="mt-1">
                      EUR/BRL fell{' '}
                      {Math.abs(status.changePct).toLocaleString('en-US', {
                        minimumFractionDigits: 1,
                        maximumFractionDigits: 1,
                      })}
                      % week over week
                      {status.fromDate && status.toDate
                        ? ` (${formatDate(status.fromDate)} → ${formatDate(status.toDate)})`
                        : ''}
                      .
                    </p>
                    {status.fromValue !== null && status.toValue !== null ? (
                      <p className="mt-1 text-xs">
                        R$ {formatBrl(status.fromValue)} → R${' '}
                        {formatBrl(status.toValue)} per 1 EUR
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">
                    No large EUR drop right now
                    {status.changePct !== null
                      ? ` (latest weekly change: ${formatPct(status.changePct)})`
                      : ''}
                    . Alerts trigger at −{prefs.thresholdPct}% or more.
                  </p>
                )
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
