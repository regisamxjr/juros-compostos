export interface Currency {
  iso_code: string
  iso_numeric: string | null
  name: string
  symbol: string | null
  type: 'currency' | 'crypto' | 'metal' | string
  start_date: string
  end_date: string
}

export interface RateQuote {
  date: string
  base: string
  quote: string
  rate: number
}

interface CurrenciesResponse {
  source: string
  count: number
  currencies: Currency[]
}

interface RatesResponse {
  source: string
  cached: boolean
  rates: RateQuote[]
}

interface HistoryResponse {
  source: string
  cached: boolean
  base: string
  months: number
  group?: 'week' | 'month'
  from: string
  to: string
  rates: RateQuote[]
}

async function parseError(response: Response): Promise<string> {
  try {
    const data = await response.json()
    if (data?.error) return String(data.error)
    if (data?.message) return String(data.message)
  } catch {
    // ignore
  }
  return `API error (${response.status})`
}

export async function getCurrencies(
  type: 'currency' | 'all' = 'currency',
  signal?: AbortSignal
): Promise<Currency[]> {
  const params = type === 'all' ? '' : `?type=${type}`
  const response = await fetch(`/api/currencies${params}`, { signal })

  if (!response.ok) {
    throw new Error(await parseError(response))
  }

  const data = (await response.json()) as CurrenciesResponse
  return data.currencies ?? []
}

export async function getRates(
  base: string,
  quotes: string | string[],
  signal?: AbortSignal
): Promise<RateQuote[]> {
  const quotesParam = Array.isArray(quotes) ? quotes.join(',') : quotes
  const params = new URLSearchParams({
    base,
    quotes: quotesParam,
  })

  const response = await fetch(`/api/rates?${params}`, { signal })

  if (!response.ok) {
    throw new Error(await parseError(response))
  }

  const data = (await response.json()) as RatesResponse
  return data.rates ?? []
}

export async function getRateHistory(
  options: {
    base?: string
    quotes?: string | string[]
    months?: number
    group?: 'week' | 'month'
  } = {},
  signal?: AbortSignal
): Promise<HistoryResponse> {
  const quotesParam = Array.isArray(options.quotes)
    ? options.quotes.join(',')
    : options.quotes || 'USD,EUR,SEK'

  const params = new URLSearchParams({
    base: options.base || 'BRL',
    quotes: quotesParam,
    months: String(options.months ?? 6),
    group: options.group || 'month',
  })

  const response = await fetch(`/api/history?${params}`, { signal })

  if (!response.ok) {
    throw new Error(await parseError(response))
  }

  return (await response.json()) as HistoryResponse
}
