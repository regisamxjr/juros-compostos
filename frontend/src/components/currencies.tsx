import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react'
import { useCurrencyConverter } from '../hooks/useCurrencyConverter'
import { useFavoriteCurrencies } from '../hooks/useFavoriteCurrencies'
import { useLanguage } from '../language/LanguageContext'
import type { Currency } from '../services/currencies'
import { flagEmoji } from '../utils/currencyFlags'
import { applyCurrencyMask, parseCurrency } from '../utils/utils'

const AMOUNT_SHORTCUTS = [100, 500, 1000, 5000]

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function CurrencyPicker({
  currency,
  currencies,
  onChange,
  selectLabel,
  searchPlaceholder,
  emptyLabel,
  align = 'left',
}: {
  currency: Currency | undefined
  currencies: Currency[]
  onChange: (code: string) => void
  selectLabel: string
  searchPlaceholder: string
  emptyLabel: string
  align?: 'left' | 'right'
}) {
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const filtered = useMemo(() => {
    const q = normalizeSearch(query)
    if (!q) return currencies
    return currencies.filter((item) => {
      const haystack = normalizeSearch(`${item.iso_code} ${item.name}`)
      return haystack.includes(q)
    })
  }, [currencies, query])

  useEffect(() => {
    if (!open) return

    setQuery('')
    setActiveIndex(0)
    const focusTimer = window.setTimeout(() => searchRef.current?.focus(), 0)

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const selectCode = (code: string) => {
    onChange(code)
    setOpen(false)
  }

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
      if (item) selectCode(item.iso_code)
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={selectLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        className="flex min-w-[7rem] cursor-pointer items-center gap-3 rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-[#134074]/40"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-100 text-2xl">
          {currency ? flagEmoji(currency.iso_code) : '💱'}
        </span>
        <span className="flex items-center gap-1 text-xl font-bold text-[#0b2545]">
          {currency?.iso_code ?? '—'}
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5 text-[#8da9c4]" aria-hidden>
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </span>
      </button>

      {open ? (
        <div
          className={`absolute top-full z-40 mt-2 w-[min(18rem,calc(100vw-2.5rem))] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-lg ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="border-b border-gray-100 p-2">
            <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2">
              <svg
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-4 w-4 shrink-0 text-[#8da9c4]"
                aria-hidden
              >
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
                className="min-w-0 flex-1 bg-transparent text-sm text-[#0b2545] outline-none placeholder:text-gray-400"
                aria-autocomplete="list"
                aria-controls={listId}
                aria-activedescendant={
                  filtered[activeIndex] ? `${listId}-${filtered[activeIndex].iso_code}` : undefined
                }
              />
            </div>
          </div>

          <ul
            id={listId}
            role="listbox"
            aria-label={selectLabel}
            className="max-h-64 overflow-y-auto py-1"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-4 text-center text-sm text-gray-500">{emptyLabel}</li>
            ) : (
              filtered.map((item, index) => {
                const selected = item.iso_code === currency?.iso_code
                const active = index === activeIndex
                return (
                  <li key={item.iso_code} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      id={`${listId}-${item.iso_code}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => selectCode(item.iso_code)}
                      className={`flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left transition ${
                        active ? 'bg-gray-50' : 'bg-white'
                      } ${selected ? 'text-[#134074]' : 'text-[#0b2545]'}`}
                    >
                      <span className="text-xl" aria-hidden>
                        {flagEmoji(item.iso_code)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{item.iso_code}</span>
                        <span className="block truncate text-xs text-gray-500">{item.name}</span>
                      </span>
                      {selected ? (
                        <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-[#134074]" aria-hidden>
                          <path
                            fillRule="evenodd"
                            d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                            clipRule="evenodd"
                          />
                        </svg>
                      ) : null}
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function FavoriteShortcuts({
  favorites,
  selectedCode,
  otherCode,
  onSelect,
}: {
  favorites: Currency[]
  selectedCode: string
  otherCode: string
  onSelect: (code: string) => void
}) {
  if (favorites.length === 0) return null

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {favorites.map((item) => {
        const active = item.iso_code === selectedCode
        const disabled = item.iso_code === otherCode && item.iso_code !== selectedCode
        return (
          <button
            key={item.iso_code}
            type="button"
            onClick={() => onSelect(item.iso_code)}
            disabled={disabled}
            aria-pressed={active}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
              active
                ? 'bg-[#134074] text-white'
                : 'bg-gray-50 text-[#0b2545] hover:bg-gray-100'
            }`}
          >
            <span aria-hidden>{flagEmoji(item.iso_code)}</span>
            {item.iso_code}
          </button>
        )
      })}
    </div>
  )
}

export default function Currencies() {
  const { t, locale } = useLanguage()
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

  const { favorites } = useFavoriteCurrencies()
  const [amountMasked, setAmountMasked] = useState(() =>
    applyCurrencyMask('10000', 'pt-BR')
  )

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

  const favoriteCurrencies = useMemo(() => {
    const byCode = new Map(currencies.map((item) => [item.iso_code, item]))
    return favorites.slice(0, 4).map(
      (code): Currency =>
        byCode.get(code) ?? {
          iso_code: code,
          iso_numeric: null,
          name: code === 'SEK' ? 'Swedish Krona' : code,
          symbol: code === 'SEK' ? 'kr' : null,
          type: 'currency',
          start_date: '',
          end_date: '',
        }
    )
  }, [currencies, favorites])

  const handleAmountChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAmountMasked(applyCurrencyMask(e.target.value, locale))
  }

  const applyAmountShortcut = (value: number) => {
    setAmountMasked(applyCurrencyMask(String(Math.round(value * 100)), locale))
  }

  const selectBaseFavorite = (code: string) => {
    if (code === base) return
    if (code === quote) {
      swap()
      return
    }
    setBase(code)
  }

  const selectQuoteFavorite = (code: string) => {
    if (code === quote) return
    if (code === base) {
      swap()
      return
    }
    setQuote(code)
  }

  const formatRate = (value: number) =>
    value.toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    })

  const formatAmount = (value: number) =>
    value.toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })

  if (loadingCurrencies) {
    return (
      <div className="bg-gray-100 px-5 py-8">
        <p className="text-center text-base text-[#134074]">{t('loadingCurrencies')}</p>
      </div>
    )
  }

  if (currenciesError) {
    return (
      <div className="space-y-3 bg-gray-100 px-5 py-8 text-center">
        <p className="font-medium text-red-600">{currenciesError}</p>
        <button
          type="button"
          onClick={reloadCurrencies}
          className="cursor-pointer rounded-xl bg-[#134074] px-5 py-2.5 font-semibold text-white"
        >
          {t('tryAgain')}
        </button>
      </div>
    )
  }

  return (
    <div className="bg-gray-100 px-5 py-6 md:px-8">
      <div className="mx-auto w-full max-w-2xl">
        <section className="rounded-3xl bg-white p-5 shadow-sm md:p-7">
          <div>
            <div className="flex items-center gap-4">
              <CurrencyPicker
                currency={baseCurrency}
                currencies={currencies}
                onChange={setBase}
                selectLabel={t('selectCurrency')}
                searchPlaceholder={t('searchCurrency')}
                emptyLabel={t('noCurrenciesFound')}
              />
              <input
                id="currency-amount"
                type="text"
                inputMode="decimal"
                value={amountMasked}
                onChange={handleAmountChange}
                className="min-w-0 flex-1 bg-transparent text-right text-4xl font-semibold tracking-tight text-[#0b2545] outline-none placeholder:text-[#8da9c4] md:text-5xl"
                placeholder="0,00"
                aria-label={t('amountToConvert')}
              />
            </div>
            <FavoriteShortcuts
              favorites={favoriteCurrencies}
              selectedCode={base}
              otherCode={quote}
              onSelect={selectBaseFavorite}
            />
          </div>

          <div className="my-4 flex items-center justify-between gap-3">
            <p className="min-w-0 flex-1 truncate text-sm text-[#134074]">
              {rateError ? (
                <span className="text-red-600">{rateError}</span>
              ) : rateMatchesPair && rate && baseCurrency && quoteCurrency ? (
                <>
                  1 {baseCurrency.iso_code} = {formatRate(rate.rate)} {quoteCurrency.iso_code}
                </>
              ) : loadingRate ? (
                t('updatingRate')
              ) : (
                t('waitingForRate')
              )}
            </p>
            <button
              type="button"
              onClick={swap}
              aria-label={t('swapCurrencies')}
              className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#134074] text-white transition hover:bg-[#0b2545]"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-5 w-5">
                <path d="M7 7h11l-3-3M17 17H6l3 3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          <div className="border-t border-gray-100 pt-4">
            <div className="flex items-center gap-4">
              <CurrencyPicker
                currency={quoteCurrency}
                currencies={currencies}
                onChange={setQuote}
                selectLabel={t('selectCurrency')}
                searchPlaceholder={t('searchCurrency')}
                emptyLabel={t('noCurrenciesFound')}
              />
              <div className="min-w-0 flex-1 text-right text-4xl font-semibold tracking-tight text-[#134074] md:text-5xl">
                {loadingRate && converted === null
                  ? '...'
                  : converted !== null
                    ? formatAmount(converted)
                    : '—'}
              </div>
            </div>
            <FavoriteShortcuts
              favorites={favoriteCurrencies}
              selectedCode={quote}
              otherCode={base}
              onSelect={selectQuoteFavorite}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-2" aria-label={t('amountShortcuts')}>
            {AMOUNT_SHORTCUTS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => applyAmountShortcut(value)}
                className="cursor-pointer rounded-lg bg-gray-50 px-3.5 py-2 text-sm font-medium text-[#0b2545] transition hover:bg-gray-100"
              >
                {value.toLocaleString(locale)}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
