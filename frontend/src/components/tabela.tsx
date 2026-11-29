import { useMemo } from 'react'
import { jurosComposto, jurosCompostosMensal, jurosCompostosComAporte, jurosCompostosComAporteAnual } from '../utils/formulas'

interface TabelaProps {
    capital: number
    taxa: number
    tempo: number
    unidadeTempo: 'anos' | 'meses'
    aporteMensal: number
}

export default function Tabela({ capital, taxa, tempo, unidadeTempo, aporteMensal }: TabelaProps) {
    const dados = useMemo(() => {
        const linhas = []
        const taxaDecimal = taxa / 100
        const totalPeriodos = Math.ceil(tempo)
        
        for (let i = 0; i <= totalPeriodos; i++) {
            let valorAnterior: number
            let valorAtual: number
            let aportePeriodo: number = 0
            
            if (unidadeTempo === 'anos') {
                if (aporteMensal > 0) {
                    const aporteAnual = aporteMensal * 12
                    valorAnterior = i === 0 ? capital : jurosCompostosComAporteAnual(capital, taxaDecimal, i - 1, aporteAnual)
                    valorAtual = jurosCompostosComAporteAnual(capital, taxaDecimal, i, aporteAnual)
                    aportePeriodo = i > 0 ? aporteAnual : 0
                } else {
                    valorAnterior = i === 0 ? capital : jurosComposto(capital, taxaDecimal, i - 1)
                    valorAtual = jurosComposto(capital, taxaDecimal, i)
                }
            } else {
                if (aporteMensal > 0) {
                    valorAnterior = i === 0 ? capital : jurosCompostosComAporte(capital, taxaDecimal, i - 1, aporteMensal)
                    valorAtual = jurosCompostosComAporte(capital, taxaDecimal, i, aporteMensal)
                    aportePeriodo = i > 0 ? aporteMensal : 0
                } else {
                    valorAnterior = i === 0 ? capital : jurosCompostosMensal(capital, taxaDecimal, i - 1)
                    valorAtual = jurosCompostosMensal(capital, taxaDecimal, i)
                }
            }
            
            const juros = valorAtual - valorAnterior - aportePeriodo
            
            linhas.push({
                periodo: i,
                capitalInicial: Number(valorAnterior.toFixed(2)),
                aporte: Number(aportePeriodo.toFixed(2)),
                juros: Number(juros.toFixed(2)),
                total: Number(valorAtual.toFixed(2))
            })
        }
        
        return linhas
    }, [capital, taxa, tempo, unidadeTempo, aporteMensal])

    return (
        <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse border border-gray-300">
                <thead>
                    <tr className="bg-gray-100">
                        <th className="border border-gray-300 px-4 py-2 text-left">
                            {unidadeTempo === 'anos' ? 'Year' : 'Month'}
                        </th>
                        <th className="border border-gray-300 px-4 py-2 text-right">Starting Capital</th>
                        <th className="border border-gray-300 px-4 py-2 text-right">
                            {unidadeTempo === 'anos' ? 'Annual' : 'Monthly'} Contribution
                        </th>
                        <th className="border border-gray-300 px-4 py-2 text-right">Interest</th>
                        <th className="border border-gray-300 px-4 py-2 text-right">Total</th>
                    </tr>
                </thead>
                <tbody>
                    {dados.map((linha) => (
                        <tr key={linha.periodo} className="hover:bg-gray-50">
                            <td className="border border-gray-300 px-4 py-2">
                                {linha.periodo}
                            </td>
                            <td className="border border-gray-300 px-4 py-2 text-right">
                                R$ {linha.capitalInicial.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="border border-gray-300 px-4 py-2 text-right">
                                R$ {linha.aporte.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="border border-gray-300 px-4 py-2 text-right">
                                R$ {linha.juros.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="border border-gray-300 px-4 py-2 text-right font-semibold">
                                R$ {linha.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}