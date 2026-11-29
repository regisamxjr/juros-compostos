import { useCallback, useState } from 'react'

const STORAGE_KEY = 'planinvest:favorite-currencies-v4'
const MAX_FAVORITES = 4
export const DEFAULT_FAVORITE_CURRENCIES = ['EUR', 'USD', 'BRL', 'SEK'] as const

function normalizeList(codes: string[]) {
  return codes
    .map((code) => code.toUpperCase())
    .filter((code, index, list) => /^[A-Z]{3}$/.test(code) && list.indexOf(code) === index)
    .slice(0, MAX_FAVORITES)
}

/** Garante SEK e demais padrões quando ainda há espaço (ex.: favoritos salvos sem a coroa). */
function withDefaultFavorites(codes: string[]) {
  const next = normalizeList(codes)
  for (const code of DEFAULT_FAVORITE_CURRENCIES) {
    if (next.length >= MAX_FAVORITES) break
    if (!next.includes(code)) next.push(code)
  }
  return next.length > 0 ? next : [...DEFAULT_FAVORITE_CURRENCIES]
}

function readFavorites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return [...DEFAULT_FAVORITE_CURRENCIES]

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...DEFAULT_FAVORITE_CURRENCIES]

    const codes = withDefaultFavorites(
      parsed.filter((code): code is string => typeof code === 'string')
    )

    return codes
  } catch {
    return [...DEFAULT_FAVORITE_CURRENCIES]
  }
}

function writeFavorites(codes: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeList(codes)))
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
      if (current.includes(normalized)) {
        const next = current.filter((item) => item !== normalized)
        writeFavorites(next)
        return next
      }

      if (current.length >= MAX_FAVORITES) return current

      const next = [...current, normalized]
      writeFavorites(next)
      return next
    })
  }, [])

  const addFavorite = useCallback((code: string) => {
    const normalized = code.toUpperCase()
    if (!/^[A-Z]{3}$/.test(normalized)) return

    setFavorites((current) => {
      if (current.includes(normalized) || current.length >= MAX_FAVORITES) {
        return current
      }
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
