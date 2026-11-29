import { useState } from 'react'
import type { FormEvent, ChangeEvent } from 'react'
import {
  jurosComposto,
  jurosCompostosMensal,
  jurosCompostosComAporte,
  jurosCompostosComAporteAnual,
} from '../utils/formulas'
import { parseCurrency, applyCurrencyMask } from '../utils/utils'
import Currencies from './currencies'
import Meta from './meta'
import { AffixedInput, Field } from './field'

export type SimulatorTab = 'calcular' | 'meta' | 'moedas'

interface FormProps {
  abaAtiva: SimulatorTab
  onAbaChange: (aba: SimulatorTab) => void
  onCalculate: (data: {
    resultado: number
    capital: number
    taxa: number
    tempo: number
    unidadeTempo: 'anos' | 'meses'
    aporteMensal: number
  }) => void
}

export const Form = ({ abaAtiva, onAbaChange, onCalculate }: FormProps) => {
  const [capital, setCapital] = useState('10,000.00')
  const [aporteMensal, setAporteMensal] = useState('2,400.00')
  const [taxa, setTaxa] = useState('10')
  const [periodoTaxa, setPeriodoTaxa] = useState<'anual' | 'mensal'>('anual')
  const [tempo, setTempo] = useState('24')
  const [unidadeTempo, setUnidadeTempo] = useState<'anos' | 'meses'>('meses')

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const capitalNum = parseCurrency(capital)
    const aporteNum = parseCurrency(aporteMensal)
    const taxaClean = taxa.replace(/\s/g, '').replace(',', '.')
    const tempoClean = tempo.replace(/\s/g, '').replace(',', '.')

    const taxaInformada = parseFloat(taxaClean) / 100
    const tempoNum = parseFloat(tempoClean)

    if (isNaN(capitalNum) || capitalNum < 0) {
      alert('Please enter a valid initial amount')
      return
    }

    if (isNaN(taxaInformada) || taxaInformada <= 0) {
      alert('Please enter a valid interest rate greater than zero')
      return
    }

    if (isNaN(tempoNum) || tempoNum <= 0) {
      alert('Please enter a valid period greater than zero')
      return
    }

    if (isNaN(aporteNum) || aporteNum < 0) {
      alert('Please enter a valid monthly contribution')
      return
    }

    // Formulas expect an annual rate in decimal form
    const taxaAnual = periodoTaxa === 'anual' ? taxaInformada : taxaInformada * 12

    let calculo: number

    if (unidadeTempo === 'anos') {
      if (aporteNum > 0) {
        calculo = jurosCompostosComAporteAnual(capitalNum, taxaAnual, tempoNum, aporteNum * 12)
      } else {
        calculo = jurosComposto(capitalNum, taxaAnual, tempoNum)
      }
    } else if (aporteNum > 0) {
      calculo = jurosCompostosComAporte(capitalNum, taxaAnual, tempoNum, aporteNum)
    } else {
      calculo = jurosCompostosMensal(capitalNum, taxaAnual, tempoNum)
    }

    if (isNaN(calculo) || !isFinite(calculo)) {
      alert('Calculation error. Please check the values entered.')
      return
    }

    onCalculate({
      resultado: calculo,
      capital: capitalNum,
      taxa: parseFloat(taxaClean),
      tempo: tempoNum,
      unidadeTempo,
      aporteMensal: aporteNum,
    })
  }

  const handleCapitalChange = (e: ChangeEvent<HTMLInputElement>) => {
    setCapital(applyCurrencyMask(e.target.value))
  }

  const handleAporteChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAporteMensal(applyCurrencyMask(e.target.value))
  }

  const handleClear = () => {
    setCapital('')
    setAporteMensal('')
    setTaxa('')
    setTempo('')
    setPeriodoTaxa('anual')
    setUnidadeTempo('meses')
  }

  const tabClass = (ativa: boolean) =>
    `flex-1 px-4 sm:px-6 py-4 font-semibold transition-colors ${
      ativa ? 'bg-[#134074] text-white' : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
    }`

  return (
    <div className="w-full">
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-[#0b2545] mb-2">
          See your future in investments
        </h1>
        <h2 className="text-2xl md:text-3xl font-semibold text-[#134074]">
          Compound Interest Calculator
        </h2>
      </div>

      <div className="bg-gray-100 rounded-lg shadow-lg overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button
            type="button"
            onClick={() => onAbaChange('calcular')}
            className={tabClass(abaAtiva === 'calcular')}
          >
            Compound Interest
          </button>
          <button
            type="button"
            onClick={() => onAbaChange('meta')}
            className={tabClass(abaAtiva === 'meta')}
          >
            Goal
          </button>
          <button
            type="button"
            onClick={() => onAbaChange('moedas')}
            className={tabClass(abaAtiva === 'moedas')}
          >
            Currencies
          </button>
        </div>

        {abaAtiva === 'calcular' ? (
          <form onSubmit={handleSubmit} className="bg-gray-100 p-6 md:p-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6 mb-8">
              <Field id="capital" label="Initial amount">
                <AffixedInput
                  id="capital"
                  prefix="R$"
                  placeholder="0.00"
                  value={capital}
                  onChange={handleCapitalChange}
                />
              </Field>

              <Field id="aporte-mensal" label="Monthly contribution">
                <AffixedInput
                  id="aporte-mensal"
                  prefix="R$"
                  placeholder="0.00"
                  value={aporteMensal}
                  onChange={handleAporteChange}
                />
              </Field>

              <Field id="taxa" label="Interest rate">
                <AffixedInput
                  id="taxa"
                  prefix="%"
                  placeholder="10"
                  value={taxa}
                  onChange={(e) => setTaxa(e.target.value)}
                  required
                  suffixSelect={{
                    id: 'periodo-taxa',
                    value: periodoTaxa,
                    onChange: (value) => setPeriodoTaxa(value as 'anual' | 'mensal'),
                    options: [
                      { value: 'anual', label: 'annual' },
                      { value: 'mensal', label: 'monthly' },
                    ],
                  }}
                />
              </Field>

              <Field id="tempo" label="Period">
                <AffixedInput
                  id="tempo"
                  placeholder="24"
                  value={tempo}
                  onChange={(e) => setTempo(e.target.value)}
                  required
                  suffixSelect={{
                    id: 'unidade-tempo',
                    value: unidadeTempo,
                    onChange: (value) => setUnidadeTempo(value as 'anos' | 'meses'),
                    options: [
                      { value: 'meses', label: 'month(s)' },
                      { value: 'anos', label: 'year(s)' },
                    ],
                  }}
                />
              </Field>
            </div>

            <div className="flex flex-col items-center gap-3">
              <button
                type="submit"
                className="cursor-pointer rounded-lg bg-[#134074] px-10 py-3 font-semibold text-white shadow-sm transition hover:bg-[#0b2545]"
              >
                Calculate
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="cursor-pointer text-sm font-medium text-[#334155] transition hover:text-[#0b2545]"
              >
                Clear
              </button>
            </div>
          </form>
        ) : abaAtiva === 'moedas' ? (
          <Currencies />
        ) : (
          <Meta />
        )}
      </div>
    </div>
  )
}
