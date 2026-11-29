import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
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
import { useLanguage } from '../language/LanguageContext'
import { flagEmoji } from '../utils/currencyFlags'
import type { TranslationKey } from '../language/translations'

const DEFAULT_CODES = ['USD', 'EUR'] as const
type PeriodKey = '1m' | '3m' | '6m' | '1y'

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function CurrencySearchPicker({
  currencies,
  onSelect,
  onClose,
  selectLabel,
  searchPlaceholder,
  emptyLabel,
}: {
  currencies: Currency[]
  onSelect: (code: string) => void
  onClose: () => void
  selectLabel: string
  searchPlaceholder: string
  emptyLabel: string
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const filtered = useMemo(() => {
    const q = normalizeSearch(query)
    if (!q) return currencies
    return currencies.filter((item) =>
      normalizeSearch(`${item.iso_code} ${item.name}`).includes(q)
    )
  }, [currencies, query])

  useEffect(() => {
    searchRef.current?.focus()
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) onClose()
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => Math.min(index + 1, Math.max(filtered.length - 1, 0)))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const item = filtered[activeIndex]
      if (item) onSelect(item.iso_code)
    }
  }

  return (
    <div ref={rootRef} className="relative ml-auto">
      <div className="absolute right-0 top-0 z-30 w-[min(18rem,calc(100vw-2.5rem))] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-lg">
        <div className="border-b border-gray-100 p-2">
          <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2">
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0 text-[#8da9c4]" aria-hidden>
              <path
                fillRule="evenodd"
                d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
                clipRule="evenodd"
              />
            </svg>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onSearchKeyDown}
              placeholder={searchPlaceholder}
              aria-label={selectLabel}
              className="min-w-0 flex-1 bg-transparent text-sm text-[#0b2545] outline-none placeholder:text-gray-400"
            />
          </div>
        </div>
        <ul role="listbox" aria-label={selectLabel} className="max-h-64 overflow-y-auto py-1">
          {filtered.length === 0 ? (
            <li className="px-3 py-4 text-center text-sm text-gray-500">{emptyLabel}</li>
          ) : (
            filtered.map((item, index) => (
              <li key={item.iso_code} role="option">
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => onSelect(item.iso_code)}
                  className={`flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left transition ${
                    index === activeIndex ? 'bg-gray-50' : 'bg-white'
                  }`}
                >
                  <span className="text-xl" aria-hidden>
                    {flagEmoji(item.iso_code)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-[#0b2545]">{item.iso_code}</span>
                    <span className="block truncate text-xs text-gray-500">{item.name}</span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  )
}

const PERIODS: { key: PeriodKey; months: number; labelKey: TranslationKey }[] = [
  { key: '1m', months: 1, labelKey: 'period1m' },
  { key: '3m', months: 3, labelKey: 'period3m' },
  { key: '6m', months: 6, labelKey: 'period6m' },
  { key: '1y', months: 12, labelKey: 'period1y' },
]

type TrendSeries = {
  code: string
  points: { date: string; label: string; value: number }[]
  latest: number
  high: number
  low: number
  changePct: number
}

function buildSeries(rates: RateQuote[], code: string, locale: string): TrendSeries | null {
  const raw = rates
    .filter((rate) => rate.quote === code && Number.isFinite(rate.rate) && rate.rate !== 0)
    .map((rate) => ({ date: rate.date, value: 1 / rate.rate }))
    .sort((a, b) => a.date.localeCompare(b.date))

  if (raw.length < 2) return null

  const points = raw.map((point) => {
    const [year, month, day] = point.date.split('-').map(Number)
    const label =
      year && month
        ? new Date(year, month - 1, day || 1).toLocaleDateString(locale, {
            month: 'short',
            day: day ? 'numeric' : undefined,
          })
        : point.date
    return { date: point.date, label, value: point.value }
  })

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
  locale,
}: {
  active?: boolean
  payload?: Array<{ payload: { date: string; value: number } }>
  code: string
  locale: string
}) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload
  const [year, month, day] = point.date.split('-').map(Number)
  const dateLabel =
    year && month && day
      ? new Date(year, month - 1, day).toLocaleDateString(locale, {
          month: 'short',
          day: 'numeric',
        })
      : point.date

  return (
    <div className="rounded-lg bg-white px-2.5 py-1.5 text-xs shadow-md ring-1 ring-gray-100">
      <p className="text-gray-500">{dateLabel}</p>
      <p className="font-semibold text-[#0b2545]">
        R${' '}
        {point.value.toLocaleString(locale, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 4,
        })}
        <span className="ml-1 font-medium text-gray-400">/{code}</span>
      </p>
    </div>
  )
}

function MiniChart({
  points,
  positive,
  code,
  locale,
}: {
  points: { date: string; label: string; value: number }[]
  positive: boolean
  code: string
  locale: string
}) {
  const values = points.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = max === min ? max * 0.01 || 0.01 : (max - min) * 0.1
  const stroke = positive ? '#059669' : '#dc2626'
  const tickEvery = Math.max(1, Math.ceil(points.length / 5))

  return (
    <div className="h-48 w-full sm:h-56">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#9ca3af', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            interval={0}
            ticks={points
              .filter((_, index) => index % tickEvery === 0 || index === points.length - 1)
              .map((point) => point.label)}
          />
          <YAxis
            domain={[min - pad, max + pad]}
            width={52}
            tick={{ fill: '#9ca3af', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) =>
              value.toLocaleString(locale, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            }
          />
          <Tooltip content={<ChartTooltip code={code} locale={locale} />} />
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

function MarketCard({
  series,
  locale,
  onRemove,
  removable,
}: {
  series: TrendSeries
  locale: string
  onRemove?: () => void
  removable?: boolean
}) {
  const { t } = useLanguage()
  const up = series.changePct >= 0

  const formatBrl = (value: number) =>
    value.toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    })

  const formatPercent = (value: number) => {
    const sign = value > 0 ? '+' : ''
    return `${sign}${value.toLocaleString(locale, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}%`
  }

  return (
    <article className="rounded-3xl bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-xl" aria-hidden>
          {flagEmoji(series.code)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold text-[#0b2545]">
            {series.code}
            <span className="ml-1.5 font-medium text-gray-400">{t('vsBrl')}</span>
          </p>
          <p className="text-xl font-semibold text-[#0b2545]">
            R$ {formatBrl(series.latest)}
            <span className="ml-2 text-sm font-medium text-gray-400">
              {t('highLow')} {formatBrl(series.high)}/{formatBrl(series.low)}
            </span>
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-sm font-semibold ${
            up ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {formatPercent(series.changePct)}
        </span>
        {removable && onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            className="cursor-pointer text-sm text-gray-400 hover:text-red-500"
            aria-label={t('removeCurrency')}
          >
            ×
          </button>
        ) : null}
      </div>

      <MiniChart
        points={series.points}
        positive={up}
        code={series.code}
        locale={locale}
      />
    </article>
  )
}

export default function CurrencyTrends() {
  const { t, locale } = useLanguage()
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [extraCode, setExtraCode] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [period, setPeriod] = useState<PeriodKey>('6m')
  const [rates, setRates] = useState<RateQuote[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const quoteCodes = useMemo(() => {
    const codes: string[] = [...DEFAULT_CODES]
    if (extraCode && !codes.includes(extraCode)) codes.push(extraCode)
    return codes
  }, [extraCode])

  const months = PERIODS.find((item) => item.key === period)?.months ?? 6

  useEffect(() => {
    const controller = new AbortController()

    async function loadCurrencies() {
      try {
        const list = await getCurrencies('currency', controller.signal)
        if (controller.signal.aborted) return
        setCurrencies(
          [...list]
            .filter((item) => item.iso_code !== 'BRL')
            .sort((a, b) => a.iso_code.localeCompare(b.iso_code))
        )
      } catch {
        if (!controller.signal.aborted) setCurrencies([])
      }
    }

    void loadCurrencies()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadHistory() {
      setLoading(true)
      setError(null)

      try {
        const history = await getRateHistory(
          {
            base: 'BRL',
            quotes: quoteCodes,
            months,
            group: 'week',
          },
          controller.signal
        )
        if (controller.signal.aborted) return
        setRates(history.rates ?? [])
      } catch (err) {
        if (controller.signal.aborted) return
        setRates([])
        setError(err instanceof Error ? err.message : t('couldNotLoadHistory'))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadHistory()
    return () => controller.abort()
  }, [months, quoteCodes, t])

  const otherCurrencies = useMemo(
    () => currencies.filter((item) => !DEFAULT_CODES.includes(item.iso_code as 'USD' | 'EUR')),
    [currencies]
  )

  const seriesList = useMemo(
    () =>
      quoteCodes
        .map((code) => buildSeries(rates, code, locale))
        .filter((item): item is TrendSeries => Boolean(item)),
    [locale, quoteCodes, rates]
  )

  return (
    <section className="space-y-4" aria-label={t('currencyMarket')}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-[#0b2545]">{t('currencyMarket')}</h2>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {PERIODS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setPeriod(item.key)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              period === item.key
                ? 'bg-[#134074] text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            {t(item.labelKey)}
          </button>
        ))}

        {!pickerOpen ? (
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            disabled={otherCurrencies.length === 0}
            className="ml-auto cursor-pointer rounded-full bg-[#134074] px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-[#0b2545] disabled:opacity-50"
          >
            {t('viewOtherCurrency')}
          </button>
        ) : (
          <CurrencySearchPicker
            currencies={otherCurrencies}
            onSelect={(code) => {
              setExtraCode(code)
              setPickerOpen(false)
            }}
            onClose={() => setPickerOpen(false)}
            selectLabel={t('selectCurrencyHistory')}
            searchPlaceholder={t('searchCurrency')}
            emptyLabel={t('noCurrenciesFound')}
          />
        )}
      </div>

      {loading && seriesList.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#134074]">{t('loadingHistory')}</p>
      ) : error && seriesList.length === 0 ? (
        <p className="py-6 text-center text-sm text-red-600">{error}</p>
      ) : seriesList.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">
          {t('noHistoryFor', { code: 'USD/EUR' })}
        </p>
      ) : (
        <ul className="space-y-4">
          {seriesList.map((series) => (
            <li key={series.code}>
              <MarketCard
                series={series}
                locale={locale}
                removable={extraCode === series.code}
                onRemove={extraCode === series.code ? () => setExtraCode(null) : undefined}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
