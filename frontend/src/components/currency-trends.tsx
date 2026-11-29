import { useEffect, useMemo, useState } from 'react'
import { Line, LineChart, ResponsiveContainer, YAxis } from 'recharts'
import { getRateHistory, type RateQuote } from '../services/currencies'

const MAIN_CURRENCIES = ['USD', 'EUR', 'SEK'] as const
const HISTORY_MONTHS = 6

const COUNTRY_BY_CURRENCY: Record<string, string> = {
  USD: 'US',
  EUR: 'EU',
  SEK: 'SE',
}

function flagEmoji(isoCode: string) {
  if (isoCode === 'EUR') return '🇪🇺'
  const country = COUNTRY_BY_CURRENCY[isoCode] ?? isoCode.slice(0, 2)
  if (country.length !== 2) return '💱'
  const points = [...country.toUpperCase()].map((c) => 127397 + c.charCodeAt(0))
  return String.fromCodePoint(...points)
}

function formatBrl(value: number) {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })
}

function formatPercent(value: number) {
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`
}

function formatMonthLabel(date: string) {
  const [year, month] = date.split('-').map(Number)
  if (!year || !month) return date
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
  })
}

type TrendSeries = {
  code: string
  points: { date: string; label: string; value: number }[]
  latest: number
  changePct: number
}

function buildSeries(rates: RateQuote[], codes: string[]): TrendSeries[] {
  const byQuote = new Map<string, { date: string; value: number }[]>()

  for (const rate of rates) {
    if (!codes.includes(rate.quote) || !Number.isFinite(rate.rate) || rate.rate === 0) {
      continue
    }

    // API returns BRL → quote; invert to show BRL per 1 foreign unit
    const value = 1 / rate.rate
    const list = byQuote.get(rate.quote) ?? []
    list.push({ date: rate.date, value })
    byQuote.set(rate.quote, list)
  }

  return codes
    .map((code) => {
      const raw = (byQuote.get(code) ?? []).sort((a, b) => a.date.localeCompare(b.date))
      if (raw.length < 2) return null

      const points = raw.map((point) => ({
        date: point.date,
        label: formatMonthLabel(point.date),
        value: point.value,
      }))
      const first = points[0].value
      const latest = points[points.length - 1].value
      const changePct = first === 0 ? 0 : ((latest - first) / first) * 100

      return { code, points, latest, changePct }
    })
    .filter((item): item is TrendSeries => Boolean(item))
}

function Sparkline({
  points,
  positive,
}: {
  points: { value: number }[]
  positive: boolean
}) {
  const values = points.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = max === min ? max * 0.01 || 0.01 : (max - min) * 0.08

  return (
    <div className="h-10 w-24 shrink-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 4, right: 0, left: 0, bottom: 4 }}>
          <YAxis domain={[min - pad, max + pad]} hide />
          <Line
            type="monotone"
            dataKey="value"
            stroke={positive ? '#059669' : '#dc2626'}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function CurrencyTrends() {
  const [rates, setRates] = useState<RateQuote[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const history = await getRateHistory(
          {
            base: 'BRL',
            quotes: [...MAIN_CURRENCIES],
            months: HISTORY_MONTHS,
          },
          controller.signal
        )
        if (controller.signal.aborted) return
        setRates(history.rates ?? [])
      } catch (err) {
        if (controller.signal.aborted) return
        setRates([])
        setError(err instanceof Error ? err.message : 'Could not load currency trends')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void load()
    return () => controller.abort()
  }, [])

  const series = useMemo(
    () => buildSeries(rates, [...MAIN_CURRENCIES]),
    [rates]
  )

  return (
    <section
      className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
      aria-label="Main currency trends"
    >
      <div className="mb-4 text-center">
        <h2 className="text-2xl font-bold text-gray-700">Currency history</h2>
        <p className="mt-1 text-sm text-gray-500">
          Main currencies vs BRL over the last {HISTORY_MONTHS} months
        </p>
      </div>

      {loading ? (
        <p className="text-center text-sm text-[#134074]">Loading trends...</p>
      ) : error ? (
        <p className="text-center text-sm text-red-600">{error}</p>
      ) : series.length === 0 ? (
        <p className="text-center text-sm text-gray-500">No history available right now.</p>
      ) : (
        <ul className="space-y-2">
          {series.map((item) => {
            const up = item.changePct >= 0
            return (
              <li
                key={item.code}
                className="flex items-center gap-3 rounded-xl bg-gray-50 px-3 py-2.5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-lg">
                  {flagEmoji(item.code)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#0b2545]">{item.code}</p>
                  <p className="text-xs text-gray-500">
                    R$ {formatBrl(item.latest)}
                  </p>
                </div>
                <Sparkline points={item.points} positive={up} />
                <span
                  className={`min-w-[4.25rem] text-right text-sm font-semibold ${
                    up ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {formatPercent(item.changePct)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
