import { useEffect, useMemo, useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  getCurrencies,
  getRateHistory,
  type Currency,
  type RateQuote,
} from '../services/currencies'
import EurDropAlert from './eur-drop-alert'

const HISTORY_MONTHS = 6
const DEFAULT_CURRENCY = 'EUR'
const QUICK_PICKS = ['USD', 'EUR', 'SEK', 'GBP', 'JPY'] as const

const COUNTRY_BY_CURRENCY: Record<string, string> = {
  USD: 'US',
  EUR: 'EU',
  BRL: 'BR',
  GBP: 'GB',
  JPY: 'JP',
  CAD: 'CA',
  AUD: 'AU',
  CHF: 'CH',
  CNY: 'CN',
  ARS: 'AR',
  MXN: 'MX',
  CLP: 'CL',
  COP: 'CO',
  PEN: 'PE',
  UYU: 'UY',
  NZD: 'NZ',
  SEK: 'SE',
  NOK: 'NO',
  DKK: 'DK',
  PLN: 'PL',
  TRY: 'TR',
  INR: 'IN',
  ZAR: 'ZA',
  KRW: 'KR',
  SGD: 'SG',
  HKD: 'HK',
  TWD: 'TW',
  THB: 'TH',
  PHP: 'PH',
  IDR: 'ID',
  MYR: 'MY',
  RUB: 'RU',
  AED: 'AE',
  SAR: 'SA',
  ILS: 'IL',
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

function formatAxisDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  if (!year || !month) return date
  return new Date(year, month - 1, day || 1).toLocaleDateString('en-US', {
    month: 'short',
    day: day ? 'numeric' : undefined,
  })
}

function formatTooltipDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  if (!year || !month || !day) return date
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

type TrendSeries = {
  code: string
  points: { date: string; label: string; value: number }[]
  latest: number
  high: number
  low: number
  changePct: number
}

function buildSeries(rates: RateQuote[], code: string): TrendSeries | null {
  const raw = rates
    .filter((rate) => rate.quote === code && Number.isFinite(rate.rate) && rate.rate !== 0)
    .map((rate) => ({
      date: rate.date,
      // API returns BRL → quote; invert to show BRL per 1 foreign unit
      value: 1 / rate.rate,
    }))
    .sort((a, b) => a.date.localeCompare(b.date))

  if (raw.length < 2) return null

  const points = raw.map((point) => ({
    date: point.date,
    label: formatAxisDate(point.date),
    value: point.value,
  }))
  const values = points.map((point) => point.value)
  const first = points[0].value
  const latest = points[points.length - 1].value
  const changePct = first === 0 ? 0 : ((latest - first) / first) * 100

  return {
    code,
    points,
    latest,
    high: Math.max(...values),
    low: Math.min(...values),
    changePct,
  }
}

function ChartTooltip({
  active,
  payload,
  code,
}: {
  active?: boolean
  payload?: Array<{ payload: { date: string; value: number } }>
  code: string
}) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload

  return (
    <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-gray-500">{formatTooltipDate(point.date)}</p>
      <p className="mt-0.5 font-semibold text-[#0b2545]">
        1 {code} = R$ {formatBrl(point.value)}
      </p>
    </div>
  )
}

function DetailChart({
  points,
  positive,
  code,
}: {
  points: { date: string; label: string; value: number }[]
  positive: boolean
  code: string
}) {
  const values = points.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = max === min ? max * 0.01 || 0.01 : (max - min) * 0.12
  const stroke = positive ? '#059669' : '#dc2626'
  const tickEvery = Math.max(1, Math.ceil(points.length / 6))

  return (
    <div className="h-52 w-full sm:h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#6b7280', fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
            interval={0}
            ticks={points
              .filter((_, index) => index % tickEvery === 0 || index === points.length - 1)
              .map((point) => point.label)}
          />
          <YAxis
            domain={[min - pad, max + pad]}
            tick={{ fill: '#6b7280', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={52}
            tickFormatter={(value: number) =>
              value.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            }
          />
          <Tooltip content={<ChartTooltip code={code} />} />
          <Line
            type="monotone"
            dataKey="value"
            stroke={stroke}
            strokeWidth={2.25}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0, fill: stroke }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function CurrencyTrends() {
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [selected, setSelected] = useState(DEFAULT_CURRENCY)
  const [rates, setRates] = useState<RateQuote[]>([])
  const [loadingCurrencies, setLoadingCurrencies] = useState(true)
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadCurrencies() {
      setLoadingCurrencies(true)
      try {
        const list = await getCurrencies('currency', controller.signal)
        if (controller.signal.aborted) return

        const sorted = [...list]
          .filter((item) => item.iso_code !== 'BRL')
          .sort((a, b) => a.iso_code.localeCompare(b.iso_code))

        setCurrencies(sorted)

        const codes = new Set(sorted.map((item) => item.iso_code))
        if (!codes.has(selected) && sorted.length > 0) {
          setSelected(
            sorted.find((item) => item.iso_code === DEFAULT_CURRENCY)?.iso_code ??
              sorted[0].iso_code
          )
        }
      } catch (err) {
        if (controller.signal.aborted) return
        setCurrencies([])
        setError(err instanceof Error ? err.message : 'Could not load currencies')
      } finally {
        if (!controller.signal.aborted) setLoadingCurrencies(false)
      }
    }

    void loadCurrencies()
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bootstrap list once
  }, [])

  useEffect(() => {
    if (!selected) return

    const controller = new AbortController()

    async function loadHistory() {
      setLoadingHistory(true)
      setError(null)

      try {
        const history = await getRateHistory(
          {
            base: 'BRL',
            quotes: selected,
            months: HISTORY_MONTHS,
            group: 'week',
          },
          controller.signal
        )
        if (controller.signal.aborted) return
        setRates(history.rates ?? [])
      } catch (err) {
        if (controller.signal.aborted) return
        setRates([])
        setError(err instanceof Error ? err.message : 'Could not load currency history')
      } finally {
        if (!controller.signal.aborted) setLoadingHistory(false)
      }
    }

    void loadHistory()
    return () => controller.abort()
  }, [selected])

  const selectedCurrency = useMemo(
    () => currencies.find((item) => item.iso_code === selected),
    [currencies, selected]
  )

  const series = useMemo(() => buildSeries(rates, selected), [rates, selected])

  const quickPicks = useMemo(() => {
    const codes = new Set(currencies.map((item) => item.iso_code))
    return QUICK_PICKS.filter((code) => codes.has(code))
  }, [currencies])

  const up = series ? series.changePct >= 0 : false

  return (
    <section
      className="relative rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
      aria-label="Currency history"
    >
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold text-gray-700">Currency history</h2>
          <p className="mt-1 text-sm text-gray-500">
            Choose a currency to compare against BRL over the last {HISTORY_MONTHS} months
          </p>
        </div>
        <EurDropAlert />
      </div>

      <div className="mb-4 space-y-3">
        <label className="block text-sm font-semibold text-[#0b2545]">
          Currency
          <span className="relative mt-1.5 flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-lg shadow-sm">
              {flagEmoji(selected)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-[#0b2545]">{selected}</span>
              <span className="block truncate text-xs text-gray-500">
                {selectedCurrency?.name ?? 'Select a currency'}
              </span>
            </span>
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-4 w-4 shrink-0 text-[#8da9c4]"
              aria-hidden
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              disabled={loadingCurrencies || currencies.length === 0}
              className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-wait"
              aria-label="Select currency for historical comparison"
            >
              {currencies.map((item) => (
                <option key={item.iso_code} value={item.iso_code}>
                  {item.iso_code} — {item.name}
                </option>
              ))}
            </select>
          </span>
        </label>

        {quickPicks.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500">Quick picks:</span>
            {quickPicks.map((code) => {
              const active = code === selected
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setSelected(code)}
                  aria-pressed={active}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? 'border-[#134074] bg-[#134074] text-white'
                      : 'border-gray-200 bg-white text-[#0b2545] hover:border-[#8da9c4]'
                  }`}
                >
                  <span aria-hidden>{flagEmoji(code)}</span>
                  {code}
                </button>
              )
            })}
          </div>
        ) : null}
      </div>

      {loadingCurrencies || loadingHistory ? (
        <p className="text-center text-sm text-[#134074]">Loading history...</p>
      ) : error ? (
        <p className="text-center text-sm text-red-600">{error}</p>
      ) : !series ? (
        <p className="text-center text-sm text-gray-500">
          No history available for {selected} right now.
        </p>
      ) : (
        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-lg shadow-sm">
                {flagEmoji(series.code)}
              </span>
              <div>
                <p className="text-base font-bold text-[#0b2545]">
                  {series.code}
                  <span className="ml-2 text-sm font-medium text-gray-500">
                    vs BRL
                  </span>
                </p>
                <p className="text-sm text-gray-600">
                  R$ {formatBrl(series.latest)}
                  <span className="text-gray-400"> per 1 {series.code}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-right">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-400">
                  High / Low
                </p>
                <p className="text-xs font-medium text-gray-600">
                  R$ {formatBrl(series.high)} / {formatBrl(series.low)}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
                  up ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                }`}
              >
                {formatPercent(series.changePct)}
              </span>
            </div>
          </div>

          <DetailChart points={series.points} positive={up} code={series.code} />
        </div>
      )}
    </section>
  )
}
