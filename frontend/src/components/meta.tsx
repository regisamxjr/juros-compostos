import { useMemo, useState, type ChangeEvent } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { jurosCompostosComAporte } from '../utils/formulas'
import { applyCurrencyMask, parseCurrency } from '../utils/utils'
import { ChartContainer } from './ui/chart'
import { AffixedInput, Field } from './field'

const APORTES_OPCOES = [100, 300, 500, 1000, 2000, 5000, 10000]

function formatTime(months: number | null) {
  if (months === null) return 'Not reached within the simulated period'
  if (months === 0) return 'already reached'
  if (months === 1) return '1 month'
  if (months < 12) return `${months} months`

  const years = Math.floor(months / 12)
  const remainder = months % 12
  if (remainder === 0) return years === 1 ? '1 year' : `${years} years`
  const yearsTxt = years === 1 ? '1 year' : `${years} years`
  const monthsTxt = remainder === 1 ? '1 month' : `${remainder} months`
  return `${yearsTxt} and ${monthsTxt}`
}

function formatMoney(value: number) {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}

export default function Meta() {
  const [valorMeta, setValorMeta] = useState('100,000.00')
  const [aporteMensal, setAporteMensal] = useState('1,000.00')
  const [taxaAnual, setTaxaAnual] = useState('10')

  const dados = useMemo(() => {
    const metaNum = parseCurrency(valorMeta)
    const aporteNum = parseCurrency(aporteMensal)
    const taxaPercent = Number(String(taxaAnual).replace(',', '.'))

    if (!Number.isFinite(metaNum) || metaNum <= 0) return null
    if (!Number.isFinite(aporteNum) || aporteNum <= 0) return null
    if (!Number.isFinite(taxaPercent) || taxaPercent <= 0) return null

    const taxaDecimal = taxaPercent / 100
    const maxMeses = 12 * 200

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
        label: `R$ ${formatMoney(aporte)}`,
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
      metaNum,
      aporteNum,
      taxaPercent,
      mesesPessoal,
      opcoes,
      grafico,
    }
  }, [aporteMensal, taxaAnual, valorMeta])

  const handleMetaChange = (e: ChangeEvent<HTMLInputElement>) => {
    setValorMeta(applyCurrencyMask(e.target.value))
  }

  const handleAporteChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAporteMensal(applyCurrencyMask(e.target.value))
  }

  return (
    <div className="bg-gray-100 p-6 md:p-8 space-y-6">
      <div className="text-center space-y-1">
        <h3 className="text-2xl font-bold text-[#0b2545]">Your personal goal</h3>
        <p className="text-sm text-gray-600">
          Find out how much to invest each month to get there
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field id="meta-valor" label="Goal amount" hint="How much you want to save">
          <AffixedInput
            id="meta-valor"
            prefix="R$"
            value={valorMeta}
            onChange={handleMetaChange}
            placeholder="0.00"
          />
        </Field>

        <Field id="meta-aporte" label="Your monthly contribution" hint="How much you can save per month">
          <AffixedInput
            id="meta-aporte"
            prefix="R$"
            value={aporteMensal}
            onChange={handleAporteChange}
            placeholder="0.00"
          />
        </Field>

        <Field id="meta-taxa" label="Interest rate" hint="Estimated annual return">
          <AffixedInput
            id="meta-taxa"
            suffix="% p.a."
            value={taxaAnual}
            onChange={(e) => setTaxaAnual(e.target.value)}
            placeholder="10"
          />
        </Field>
      </div>

      {dados ? (
        <>
          <div className="rounded-2xl bg-[#0b2545] text-white p-6 md:p-8 text-center space-y-2 shadow-lg">
            <p className="text-sm uppercase tracking-wide text-[#8da9c4]">Result</p>
            <p className="text-xl md:text-2xl font-semibold leading-snug">
              You need{' '}
              <span className="text-[#f97316]">R$ {formatMoney(dados.aporteNum)}</span>
              {' '}for{' '}
              <span className="text-[#f97316]">
                {dados.mesesPessoal === null
                  ? 'more than 200 years'
                  : `${dados.mesesPessoal} ${dados.mesesPessoal === 1 ? 'month' : 'months'}`}
              </span>
            </p>
            <p className="text-sm text-[#c5d4e3]">
              to reach R$ {formatMoney(dados.metaNum)} at {dados.taxaPercent.toLocaleString('en-US')}% p.a.
              {dados.mesesPessoal !== null ? ` (${formatTime(dados.mesesPessoal)})` : ''}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-gray-50 rounded-2xl border border-gray-200 p-5 md:p-6">
              <h4 className="text-base font-semibold text-[#0b2545] mb-4">All options</h4>
              <ul className="space-y-2">
                {dados.opcoes.map((opcao) => (
                  <li key={opcao.aporte}>
                    <button
                      type="button"
                      onClick={() => setAporteMensal(applyCurrencyMask(String(opcao.aporte * 100)))}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition-colors ${
                        opcao.destaque
                          ? 'bg-[#134074] text-white'
                          : 'bg-gray-100 text-[#0b2545] hover:bg-gray-200'
                      }`}
                    >
                      <span className="font-semibold">{opcao.label}/month</span>
                      <span className={opcao.destaque ? 'text-white/90' : 'text-gray-600'}>
                        {opcao.tempo}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-gray-50 rounded-2xl border border-gray-200 p-5 md:p-6">
              <h4 className="text-base font-semibold text-[#0b2545] mb-4">Time comparison</h4>
              <ChartContainer className="h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dados.grafico} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200" />
                    <XAxis
                      dataKey="aporte"
                      tickFormatter={(v) => `R$ ${Number(v).toLocaleString('en-US')}`}
                      className="text-xs"
                    />
                    <YAxis className="text-xs" unit=" m" width={40} />
                    <Tooltip
                      formatter={(value) => {
                        const months = typeof value === 'number' ? value : Number(value)
                        return [`${months} month(s)`, 'Time']
                      }}
                      labelFormatter={(label) => `Contribution R$ ${Number(label).toLocaleString('en-US')}`}
                    />
                    <Bar dataKey="meses" radius={[8, 8, 0, 0]}>
                      {dados.grafico.map((item) => (
                        <Cell
                          key={item.aporte}
                          fill={item.destaque ? '#f97316' : '#134074'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-2xl bg-gray-50 border border-gray-200 p-6 text-center text-gray-600">
          Enter a goal, contribution, and rate to see the result.
        </div>
      )}
    </div>
  )
}
