import type { Config, Context } from '@netlify/functions'
import { createCache } from './_shared/cache'
import {
  fetchCurrencies,
  fetchRates,
  isValidCurrencyCodeFormat,
  json,
  normalizeCurrencyCode,
  type FrankfurterError,
} from './_shared/frankfurter'

const CURRENCIES_TTL_MS = 60 * 60 * 1000
const HISTORY_TTL_MS = 60 * 60 * 1000
const DEFAULT_MONTHS = 6
const MAX_MONTHS = 24
const cache = createCache()
let currencyCodesPromise: Promise<Set<string>> | null = null

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

function monthsAgo(months: number) {
  const date = new Date()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() - months)
  return date
}

export default async (req: Request, _context: Context) => {
  if (req.method === 'OPTIONS') {
    return json(204, null)
  }

  if (req.method !== 'GET') {
    return json(405, { error: 'Method not allowed' })
  }

  try {
    const url = new URL(req.url)
    const base = normalizeCurrencyCode(url.searchParams.get('base')) || 'BRL'
    const quotesRaw = url.searchParams.get('quotes') || 'USD,EUR,SEK'
    const quotes = quotesRaw
      .split(',')
      .map(normalizeCurrencyCode)
      .filter(Boolean)
    const monthsRaw = Number(url.searchParams.get('months') || DEFAULT_MONTHS)
    const months = Number.isFinite(monthsRaw)
      ? Math.min(MAX_MONTHS, Math.max(1, Math.round(monthsRaw)))
      : DEFAULT_MONTHS
    const groupRaw = (url.searchParams.get('group') || 'month').toLowerCase()
    const group = groupRaw === 'week' ? 'week' : 'month'

    if (!isValidCurrencyCodeFormat(base)) {
      return json(400, {
        error: 'Invalid base parameter. Use a valid currency code (e.g. BRL).',
      })
    }

    if (quotes.length === 0) {
      return json(400, {
        error: 'The quotes parameter is required (e.g. quotes=USD,EUR,SEK).',
      })
    }

    for (const quote of quotes) {
      if (!isValidCurrencyCodeFormat(quote)) {
        return json(400, {
          error: `Invalid currency code in quotes: ${quote}`,
        })
      }
    }

    const knownCodes = await getCurrencyCodeSet()
    const unknown = [base, ...quotes].filter((code) => !knownCodes.has(code))
    if (unknown.length > 0) {
      return json(400, {
        error: `Unsupported currency code(s): ${unknown.join(', ')}`,
      })
    }

    const sortedQuotes = [...quotes].sort()
    const from = isoDate(monthsAgo(months))
    const to = isoDate(new Date())
    const cacheKey = `history:${base}:${sortedQuotes.join(',')}:${months}:${group}:${from}`
    const cached = cache.get<{
      source: string
      cached: boolean
      base: string
      months: number
      group: string
      from: string
      to: string
      rates: unknown[]
    }>(cacheKey)

    if (cached) {
      return json(200, { ...cached, cached: true }, { 'X-Cache': 'HIT' })
    }

    const rates = await fetchRates(base, sortedQuotes, {
      from,
      to,
      group,
    })

    const payload = {
      source: 'https://api.frankfurter.dev/v2/rates',
      cached: false,
      base,
      months,
      group,
      from,
      to,
      rates,
    }

    cache.set(cacheKey, payload, HISTORY_TTL_MS)
    return json(200, payload, { 'X-Cache': 'MISS' })
  } catch (error) {
    const err = error as FrankfurterError
    console.error('[api/history]', err)
    return json(err.status && err.status < 500 ? err.status : 502, {
      error: err.message || 'Internal error fetching rate history',
    })
  }
}

async function getAllCurrencies() {
  const cacheKey = 'currencies:raw'
  const cached = cache.get<Array<{ iso_code: string }>>(cacheKey)
  if (cached) return cached

  const currencies = await fetchCurrencies()
  cache.set(cacheKey, currencies, CURRENCIES_TTL_MS)
  return currencies
}

async function getCurrencyCodeSet() {
  if (!currencyCodesPromise) {
    currencyCodesPromise = getAllCurrencies()
      .then((list) => new Set(list.map((c) => c.iso_code)))
      .catch((err) => {
        currencyCodesPromise = null
        throw err
      })
  }

  return currencyCodesPromise
}

export const config: Config = {
  path: '/api/history',
  method: ['GET', 'OPTIONS'],
}
