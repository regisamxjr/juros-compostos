import { useMemo, useState, type ChangeEvent } from 'react'
import { useCurrencyConverter } from '../hooks/useCurrencyConverter'
import { useFavoriteCurrencies } from '../hooks/useFavoriteCurrencies'
import { applyCurrencyMask, parseCurrency } from '../utils/utils'
import type { Currency } from '../services/currencies'
import CurrencyTrends from './currency-trends'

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

function formatRate(rate: number) {
  return rate.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })
}

function formatAmount(value: number) {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatUpdatedAt(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  if (!year || !month || !day) return date
  return new Date(year, month - 1, day).toLocaleDateString('en-US')
}

function CurrencySide({
  id,
  currency,
  currencies,
  onChange,
  isFavorite,
  onToggleFavorite,
}: {
  id: string
  currency: Currency | undefined
  currencies: Currency[]
  onChange: (code: string) => void
  isFavorite: boolean
  onToggleFavorite: () => void
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <label className="relative flex min-w-0 flex-1 items-center gap-3 cursor-pointer">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xl">
          {currency ? flagEmoji(currency.iso_code) : '💱'}
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1 text-base font-bold text-[#0b2545]">
            {currency?.iso_code ?? '—'}
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-[#8da9c4]" aria-hidden>
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <span className="block truncate text-sm text-gray-500">
            {currency?.name ?? 'Select'}
          </span>
        </span>
        <select
          id={id}
          value={currency?.iso_code ?? ''}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
          aria-label="Select currency"
        >
          {currencies.map((item) => (
            <option key={item.iso_code} value={item.iso_code}>
              {item.iso_code} — {item.name}
            </option>
          ))}
        </select>
      </label>

      {currency ? (
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-label={isFavorite ? `Remove ${currency.iso_code} from shortcuts` : `Save ${currency.iso_code} to shortcuts`}
          aria-pressed={isFavorite}
          title={isFavorite ? 'Remove from shortcuts' : 'Save to shortcuts'}
          className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition ${
            isFavorite
              ? 'bg-[#f97316]/15 text-[#f97316]'
              : 'bg-gray-100 text-[#8da9c4] hover:text-[#134074]'
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill={isFavorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27z"
            />
          </svg>
        </button>
      ) : null}
    </div>
  )
}

function FavoriteShortcuts({
  favorites,
  currencies,
  selectedCode,
  onSelect,
  onRemove,
}: {
  favorites: string[]
  currencies: Currency[]
  selectedCode: string
  onSelect: (code: string) => void
  onRemove: (code: string) => void
}) {
  const available = useMemo(() => {
    const byCode = new Map(currencies.map((c) => [c.iso_code, c]))
    return favorites
      .map((code) => byCode.get(code))
      .filter((c): c is Currency => Boolean(c))
  }, [currencies, favorites])

  if (available.length === 0) return null

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-gray-500">Shortcuts:</span>
      {available.map((item) => {
        const active = item.iso_code === selectedCode
        return (
          <div key={item.iso_code} className="inline-flex items-center">
            <button
              type="button"
              onClick={() => onSelect(item.iso_code)}
              aria-pressed={active}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-l-full border px-2.5 py-1 text-xs font-semibold transition ${
                active
                  ? 'border-[#134074] bg-[#134074] text-white'
                  : 'border-gray-200 bg-white text-[#0b2545] hover:border-[#8da9c4]'
              }`}
            >
              <span aria-hidden>{flagEmoji(item.iso_code)}</span>
              {item.iso_code}
            </button>
            <button
              type="button"
              onClick={() => onRemove(item.iso_code)}
              aria-label={`Remove ${item.iso_code} shortcut`}
              className={`inline-flex h-[26px] w-6 cursor-pointer items-center justify-center rounded-r-full border border-l-0 text-[11px] transition ${
                active
                  ? 'border-[#134074] bg-[#0b2545] text-white/80 hover:text-white'
                  : 'border-gray-200 bg-white text-gray-400 hover:text-red-500'
              }`}
            >
              ×
            </button>
          </div>
        )
      })}
    </div>
  )
}

export default function Currencies() {
  const {
    currencies,
    loadingCurrencies,
    loadingRate,
    currenciesError,
    rateError,
    rate,
    base,
    quote,
    setBase,
    setQuote,
    swap,
    reloadCurrencies,
  } = useCurrencyConverter('USD', 'BRL')

  const { favorites, isFavorite, toggleFavorite, removeFavorite } = useFavoriteCurrencies()

  const [amountMasked, setAmountMasked] = useState('100.00')

  const amount = useMemo(() => parseCurrency(amountMasked), [amountMasked])

  const baseCurrency = useMemo(
    () => currencies.find((c) => c.iso_code === base),
    [base, currencies]
  )
  const quoteCurrency = useMemo(
    () => currencies.find((c) => c.iso_code === quote),
    [currencies, quote]
  )

  const rateMatchesPair = Boolean(rate && rate.base === base && rate.quote === quote)

  const converted = useMemo(() => {
    if (!rateMatchesPair || !rate || !Number.isFinite(amount)) return null
    return amount * rate.rate
  }, [amount, rate, rateMatchesPair])

  const handleAmountChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAmountMasked(applyCurrencyMask(e.target.value))
  }

  return (
    <div className="bg-gray-100 p-5 md:p-8">
      <div className="mx-auto w-full max-w-xl space-y-4">
        <div>
          <h3 className="text-2xl font-bold text-[#134074]">Convert</h3>
        </div>

        <CurrencyTrends />

        {loadingCurrencies ? (
          <div className="rounded-2xl bg-gray-50 p-8 text-center text-[#134074] shadow-sm">
            Loading currencies...
          </div>
        ) : currenciesError ? (
          <div className="space-y-3 rounded-2xl bg-gray-50 p-6 text-center shadow-sm">
            <p className="font-medium text-red-600">{currenciesError}</p>
            <button
              type="button"
              onClick={reloadCurrencies}
              className="cursor-pointer rounded-xl bg-[#134074] px-4 py-2 font-semibold text-white"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="relative space-y-3">
            <section className="rounded-2xl bg-gray-50 p-4 shadow-sm">
              <p className="mb-3 text-sm font-semibold text-[#0b2545]">Amount</p>
              <div className="flex items-center gap-3">
                <CurrencySide
                  id="currency-base"
                  currency={baseCurrency}
                  currencies={currencies}
                  onChange={setBase}
                  isFavorite={isFavorite(base)}
                  onToggleFavorite={() => toggleFavorite(base)}
                />
                <input
                  id="currency-amount"
                  type="text"
                  inputMode="decimal"
                  value={amountMasked}
                  onChange={handleAmountChange}
                  className="w-[42%] min-w-[7.5rem] bg-transparent text-right text-3xl font-semibold text-[#0b2545] outline-none placeholder:text-[#8da9c4]"
                  placeholder="0.00"
                  aria-label="Amount to convert"
                />
              </div>
              <FavoriteShortcuts
                favorites={favorites}
                currencies={currencies}
                selectedCode={base}
                onSelect={setBase}
                onRemove={removeFavorite}
              />
            </section>

            <div className="relative z-10 -my-1 flex flex-col items-center gap-2">
              {rateError ? (
                <p className="max-w-[90%] text-center text-xs text-red-600">{rateError}</p>
              ) : rateMatchesPair && rate && baseCurrency && quoteCurrency ? (
                <p className="max-w-[90%] text-center text-xs leading-relaxed text-[#134074]">
                  1 {baseCurrency.iso_code} ({baseCurrency.name}) = {formatRate(rate.rate)}{' '}
                  {quoteCurrency.iso_code} ({quoteCurrency.name})
                </p>
              ) : loadingRate ? (
                <p className="text-center text-xs text-gray-500">Updating rate...</p>
              ) : null}

              <button
                type="button"
                onClick={swap}
                aria-label="Swap currencies"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#134074] text-white shadow-lg transition hover:bg-[#0b2545]"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-5 w-5">
                  <path d="M7 7h11l-3-3M17 17H6l3 3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            <section className="rounded-2xl bg-gray-50 p-4 shadow-sm">
              <p className="mb-3 text-sm font-semibold text-[#0b2545]">Converted</p>
              <div className="flex items-center gap-3">
                <CurrencySide
                  id="currency-quote"
                  currency={quoteCurrency}
                  currencies={currencies}
                  onChange={setQuote}
                  isFavorite={isFavorite(quote)}
                  onToggleFavorite={() => toggleFavorite(quote)}
                />
                <div className="w-[42%] min-w-[7.5rem] text-right">
                  {loadingRate && converted === null ? (
                    <span className="text-lg text-[#134074]">...</span>
                  ) : (
                    <span className="text-3xl font-semibold text-[#134074]">
                      {converted !== null ? formatAmount(converted) : '—'}
                    </span>
                  )}
                </div>
              </div>
              <FavoriteShortcuts
                favorites={favorites}
                currencies={currencies}
                selectedCode={quote}
                onSelect={setQuote}
                onRemove={removeFavorite}
              />

              <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-gray-500">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-600">
                  ↑
                </span>
                {rateMatchesPair && rate ? (
                  <>Updated: {formatUpdatedAt(rate.date)}</>
                ) : loadingRate ? (
                  <>Updating rate...</>
                ) : (
                  <>Waiting for rate</>
                )}
              </p>
            </section>
          </div>
        )}

        <p className="text-center text-xs text-gray-500">
          Reference rates (Frankfurter), not real-time market quotes.
          Use the star to save currencies as shortcuts.
        </p>
      </div>
    </div>
  )
}
