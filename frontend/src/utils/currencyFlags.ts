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

export function flagEmoji(isoCode: string) {
  if (isoCode === 'EUR') return '🇪🇺'
  const country = COUNTRY_BY_CURRENCY[isoCode] ?? isoCode.slice(0, 2)
  if (country.length !== 2) return '💱'
  const points = [...country.toUpperCase()].map((c) => 127397 + c.charCodeAt(0))
  return String.fromCodePoint(...points)
}
