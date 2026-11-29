import { useCallback, useState } from 'react'

const STORAGE_KEY = 'planinvest:favorite-currencies'
export const DEFAULT_FAVORITE_CURRENCIES = ['USD', 'EUR', 'SEK'] as const

function readFavorites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return [...DEFAULT_FAVORITE_CURRENCIES]

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...DEFAULT_FAVORITE_CURRENCIES]

    const codes = parsed
      .filter((code): code is string => typeof code === 'string')
      .map((code) => code.toUpperCase())
      .filter((code, index, list) => /^[A-Z]{3}$/.test(code) && list.indexOf(code) === index)

    return codes.length > 0 ? codes : [...DEFAULT_FAVORITE_CURRENCIES]
  } catch {
    return [...DEFAULT_FAVORITE_CURRENCIES]
  }
}

function writeFavorites(codes: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(codes))
  } catch {
    // ignore quota / private mode
  }
}

export function useFavoriteCurrencies() {
  const [favorites, setFavorites] = useState<string[]>(() => readFavorites())

  const isFavorite = useCallback(
    (code: string) => favorites.includes(code.toUpperCase()),
    [favorites]
  )

  const toggleFavorite = useCallback((code: string) => {
    const normalized = code.toUpperCase()
    if (!/^[A-Z]{3}$/.test(normalized)) return

    setFavorites((current) => {
      const next = current.includes(normalized)
        ? current.filter((item) => item !== normalized)
        : [...current, normalized]
      writeFavorites(next)
      return next
    })
  }, [])

  const addFavorite = useCallback((code: string) => {
    const normalized = code.toUpperCase()
    if (!/^[A-Z]{3}$/.test(normalized)) return

    setFavorites((current) => {
      if (current.includes(normalized)) return current
      const next = [...current, normalized]
      writeFavorites(next)
      return next
    })
  }, [])

  const removeFavorite = useCallback((code: string) => {
    const normalized = code.toUpperCase()
    setFavorites((current) => {
      const next = current.filter((item) => item !== normalized)
      writeFavorites(next)
      return next
    })
  }, [])

  return {
    favorites,
    isFavorite,
    toggleFavorite,
    addFavorite,
    removeFavorite,
  }
}
