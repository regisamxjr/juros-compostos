import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { jurosCompostosComAporte } from '../utils/formulas'
import { applyCurrencyMask, parseCurrency } from '../utils/utils'
import { ChartContainer } from './ui/chart'
import { AffixedInput, Field } from './field'
import { useLanguage } from '../language/LanguageContext'
import type { TranslationKey } from '../language/translations'

const APORTES_OPCOES = [100, 300, 500, 1000, 2000, 5000, 10000]

type GoalCurrency = 'BRL' | 'USD' | 'EUR'

const GOAL_CURRENCIES: {
  code: GoalCurrency
  symbol: string
  flag: string
  nameKey: TranslationKey
}[] = [
  { code: 'BRL', symbol: 'R$', flag: '🇧🇷', nameKey: 'currencyBrl' },
  { code: 'USD', symbol: '$', flag: '🇺🇸', nameKey: 'currencyUsd' },
  { code: 'EUR', symbol: '€', flag: '🇪🇺', nameKey: 'currencyEur' },
]

type GoalResult = {
  currency: GoalCurrency
  metaNum: number
  aporteNum: number
  taxaPercent: number
  mesesPessoal: number | null
  opcoes: {
    aporte: number
    meses: number | null
    label: string
    tempo: string
    destaque: boolean
  }[]
  grafico: {
    aporte: number
    meses: number
    destaque: boolean
  }[]
}

export default function Meta() {
  const { t, locale } = useLanguage()
  const [currency, setCurrency] = useState<GoalCurrency>('BRL')
  const [valorMeta, setValorMeta] = useState(() => applyCurrencyMask('10000000', 'pt-BR'))
  const [aporteMensal, setAporteMensal] = useState(() =>
    applyCurrencyMask('100000', 'pt-BR')
  )
  const [taxaAnual, setTaxaAnual] = useState('10')
  const [dados, setDados] = useState<GoalResult | null>(null)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedCurrency = useMemo(
    () => GOAL_CURRENCIES.find((item) => item.code === currency) ?? GOAL_CURRENCIES[0],
    [currency]
  )

  const moneySymbol = selectedCurrency.symbol

  const formatTime = (months: number | null) => {
    if (months === null) return t('notReached')
    if (months === 0) return t('alreadyReached')
    if (months === 1) return `1 ${t('monthSingular')}`
    if (months < 12) return `${months} ${t('monthsPlural')}`

    const years = Math.floor(months / 12)
    const remainder = months % 12
    if (remainder === 0) {
      return years === 1 ? `1 ${t('yearSingular')}` : `${years} ${t('yearsPlural')}`
    }
    const yearsTxt =
      years === 1 ? `1 ${t('yearSingular')}` : `${years} ${t('yearsPlural')}`
    const monthsTxt =
      remainder === 1
        ? `1 ${t('monthSingular')}`
        : `${remainder} ${t('monthsPlural')}`
    return `${yearsTxt} ${t('and')} ${monthsTxt}`
  }

  const formatMoney = (value: number) =>
    value.toLocaleString(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })

  const moneyLabel = (value: number, symbol = moneySymbol) =>
    `${symbol} ${formatMoney(value)}`

  const buildResult = (
    metaNum: number,
    aporteNum: number,
    taxaPercent: number,
    selected: GoalCurrency
  ): GoalResult => {
    const taxaDecimal = taxaPercent / 100
    const maxMeses = 12 * 200
    const symbol =
      GOAL_CURRENCIES.find((item) => item.code === selected)?.symbol ?? 'R$'

    const calcularMeses = (aporte: number) => {
      for (let meses = 1; meses <= maxMeses; meses++) {
        const valor = jurosCompostosComAporte(0, taxaDecimal, meses, aporte)
        if (valor >= metaNum) return meses
      }
      return null
    }

    const mesesPessoal = calcularMeses(aporteNum)
    const aportesLista = [...new Set([...APORTES_OPCOES, Math.round(aporteNum)])].sort(
      (a, b) => a - b
    )

    const opcoes = aportesLista.map((aporte) => {
      const meses = calcularMeses(aporte)
      return {
        aporte,
        meses,
        label: moneyLabel(aporte, symbol),
        tempo: formatTime(meses),
        destaque: aporte === Math.round(aporteNum),
      }
    })

    const grafico = opcoes
      .filter((o) => o.meses !== null)
      .map((o) => ({
        aporte: o.aporte,
        meses: o.meses as number,
        destaque: o.destaque,
      }))

    return {
      currency: selected,
      metaNum,
      aporteNum,
      taxaPercent,
      mesesPessoal,
      opcoes,
      grafico,
    }
  }

  const handleSearch = (e?: FormEvent) => {
    e?.preventDefault()

    const metaNum = parseCurrency(valorMeta)
    const aporteNum = parseCurrency(aporteMensal)
    const taxaPercent = Number(String(taxaAnual).replace(',', '.'))

    if (
      !Number.isFinite(metaNum) ||
      metaNum <= 0 ||
      !Number.isFinite(aporteNum) ||
      aporteNum <= 0 ||
      !Number.isFinite(taxaPercent) ||
      taxaPercent <= 0
    ) {
      setDados(null)
      setSearched(true)
      setError(t('goalInvalid'))
      return
    }

    setError(null)
    setDados(buildResult(metaNum, aporteNum, taxaPercent, currency))
    setSearched(true)
  }

  const handleCurrencyChange = (code: GoalCurrency) => {
    setCurrency(code)
    setDados(null)
    setSearched(false)
    setError(null)
  }

  const handleMetaChange = (e: ChangeEvent<HTMLInputElement>) => {
    setValorMeta(applyCurrencyMask(e.target.value, locale))
  }

  const handleAporteChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAporteMensal(applyCurrencyMask(e.target.value, locale))
  }

  const handleOptionSelect = (aporte: number) => {
    const masked = applyCurrencyMask(String(aporte * 100), locale)
    setAporteMensal(masked)

    if (!dados) return

    setDados(buildResult(dados.metaNum, aporte, dados.taxaPercent, currency))
  }

  const resultSymbol =
    GOAL_CURRENCIES.find((item) => item.code === dados?.currency)?.symbol ?? moneySymbol

  return (
    <div className="space-y-6 bg-gray-100 p-6 md:p-8">
      <div className="space-y-1 text-center">
        <h3 className="text-2xl font-bold text-[#0b2545]">{t('goalTitle')}</h3>
        <p className="text-sm text-gray-600">{t('goalSubtitle')}</p>
      </div>

      <form onSubmit={handleSearch} className="space-y-6">
        <div className="space-y-2">
          <p className="text-sm font-medium text-[#334155]">{t('goalCurrency')}</p>
          <div className="flex flex-wrap gap-2">
            {GOAL_CURRENCIES.map((item) => {
              const active = item.code === currency
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleCurrencyChange(item.code)}
                  aria-pressed={active}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? 'border-[#134074] bg-[#134074] text-white'
                      : 'border-gray-200 bg-white text-[#0b2545] hover:border-[#8da9c4]'
                  }`}
                >
                  <span aria-hidden>{item.flag}</span>
                  <span>{item.code}</span>
                  <span className={active ? 'text-white/90' : 'text-gray-500'}>
                    {item.symbol}
                  </span>
                </button>
              )
            })}
          </div>
          <p className="text-xs text-gray-500">
            {t('goalCurrencyHint')} · {t(selectedCurrency.nameKey)}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Field id="meta-valor" label={t('goalAmount')} hint={t('goalAmountHint')}>
            <AffixedInput
              id="meta-valor"
              prefix={moneySymbol}
              value={valorMeta}
              onChange={handleMetaChange}
              placeholder="0.00"
            />
          </Field>

          <Field
            id="meta-aporte"
            label={t('yourMonthlyContribution')}
            hint={t('yourMonthlyContributionHint')}
          >
            <AffixedInput
              id="meta-aporte"
              prefix={moneySymbol}
              value={aporteMensal}
              onChange={handleAporteChange}
              placeholder="0.00"
            />
          </Field>

          <Field id="meta-taxa" label={t('interestRate')} hint={t('rateHint')}>
            <AffixedInput
              id="meta-taxa"
              suffix={t('rateSuffix')}
              value={taxaAnual}
              onChange={(e) => setTaxaAnual(e.target.value)}
              placeholder="10"
            />
          </Field>
        </div>

        <div className="flex justify-center">
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#134074] px-10 py-3 font-semibold text-white shadow-sm transition hover:bg-[#0b2545]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              className="h-5 w-5"
              aria-hidden
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
            </svg>
            {t('search')}
          </button>
        </div>
      </form>

      {!searched ? (
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6 text-center text-gray-600">
          {t('goalEmpty')}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-600">
          {error}
        </div>
      ) : dados ? (
        <>
          <div className="space-y-2 rounded-2xl bg-[#0b2545] p-6 text-center text-white shadow-lg md:p-8">
            <p className="text-sm uppercase tracking-wide text-[#8da9c4]">
              {t('result')} · {dados.currency}
            </p>
            <p className="text-xl font-semibold leading-snug md:text-2xl">
              {t('youNeed')}{' '}
              <span className="text-[#8da9c4]">
                {moneyLabel(dados.aporteNum, resultSymbol)}
              </span>{' '}
              {t('for')}{' '}
              <span className="text-[#8da9c4]">
                {dados.mesesPessoal === null
                  ? t('moreThan200Years')
                  : `${dados.mesesPessoal} ${
                      dados.mesesPessoal === 1 ? t('monthSingular') : t('monthsPlural')
                    }`}
              </span>
            </p>
            <p className="text-sm text-[#c5d4e3]">
              {t('toReach')} {moneyLabel(dados.metaNum, resultSymbol)} {t('atRate')}{' '}
              {dados.taxaPercent.toLocaleString(locale)}
              {t('rateSuffix')}
              {dados.mesesPessoal !== null ? ` (${formatTime(dados.mesesPessoal)})` : ''}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 md:p-6">
              <h4 className="mb-4 text-base font-semibold text-[#0b2545]">
                {t('allOptions')}
              </h4>
              <ul className="space-y-2">
                {dados.opcoes.map((opcao) => (
                  <li key={opcao.aporte}>
                    <button
                      type="button"
                      onClick={() => handleOptionSelect(opcao.aporte)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition-colors ${
                        opcao.destaque
                          ? 'bg-[#134074] text-white'
                          : 'bg-gray-100 text-[#0b2545] hover:bg-gray-200'
                      }`}
                    >
                      <span className="font-semibold">
                        {opcao.label}
                        {t('perMonth')}
                      </span>
                      <span className={opcao.destaque ? 'text-white/90' : 'text-gray-600'}>
                        {opcao.tempo}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 md:p-6">
              <h4 className="mb-4 text-base font-semibold text-[#0b2545]">
                {t('timeComparison')}
              </h4>
              <ChartContainer className="h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dados.grafico} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200" />
                    <XAxis
                      dataKey="aporte"
                      tickFormatter={(v) =>
                        `${resultSymbol} ${Number(v).toLocaleString(locale)}`
                      }
                      className="text-xs"
                    />
                    <YAxis className="text-xs" unit=" m" width={40} />
                    <Tooltip
                      formatter={(value) => {
                        const months = typeof value === 'number' ? value : Number(value)
                        return [`${months} ${t('monthsUnit')}`, t('time')]
                      }}
                      labelFormatter={(label) =>
                        `${t('contribution')} ${resultSymbol} ${Number(label).toLocaleString(locale)}`
                      }
                    />
                    <Bar dataKey="meses" radius={[8, 8, 0, 0]}>
                      {dados.grafico.map((item) => (
                        <Cell
                          key={item.aporte}
                          fill={item.destaque ? '#8da9c4' : '#134074'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
