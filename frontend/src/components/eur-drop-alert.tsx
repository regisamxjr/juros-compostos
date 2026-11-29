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
  const notificationsSupported =
    typeof window !== 'undefined' && 'Notification' in window

  return (
    <section className="rounded-2xl bg-gray-50 p-4 shadow-sm space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-[#0b2545]">EUR drop alerts</h4>
          <p className="text-xs text-gray-500">
            Warn when the euro falls sharply against the Brazilian real (week over week).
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
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs text-gray-600">
            Drop threshold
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
        </div>
      ) : null}

      {prefs.enabled && status.loading ? (
        <p className="text-sm text-[#134074]">Checking EUR/BRL...</p>
      ) : null}

      {prefs.enabled && status.error ? (
        <p className="text-sm text-red-600">{status.error}</p>
      ) : null}

      {prefs.enabled && !status.loading && !status.error && status.changePct !== null ? (
        status.triggered ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700">
            <p className="font-semibold">Large EUR drop detected</p>
            <p className="mt-1">
              EUR/BRL moved {formatPct(status.changePct)} week over week
              {status.fromDate && status.toDate
                ? ` (${formatDate(status.fromDate)} → ${formatDate(status.toDate)})`
                : ''}
              .
            </p>
            {status.fromValue !== null && status.toValue !== null ? (
              <p className="mt-1 text-xs">
                R$ {formatBrl(status.fromValue)} → R$ {formatBrl(status.toValue)} per 1 EUR
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-xs text-gray-500">
            No large drop right now
            {status.changePct !== null ? ` (latest weekly change: ${formatPct(status.changePct)})` : ''}.
            Alerts trigger at −{prefs.thresholdPct}% or more.
          </p>
        )
      ) : null}
    </section>
  )
}
