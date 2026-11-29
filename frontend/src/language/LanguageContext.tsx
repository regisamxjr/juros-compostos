import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  localeFor,
  translations,
  type Language,
  type TranslationKey,
} from './translations'

const STORAGE_KEY = 'planinvest:lang'

type LanguageContextValue = {
  lang: Language
  locale: string
  setLang: (lang: Language) => void
  toggleLang: () => void
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

function readInitialLang(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'pt' || stored === 'en') return stored
  } catch {
    // ignore
  }
  // Público brasileiro: português por padrão
  return 'pt'
}

function syncDocumentLang(lang: Language) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    const initial = readInitialLang()
    syncDocumentLang(initial)
    return initial
  })

  const setLang = useCallback((next: Language) => {
    setLangState(next)
    syncDocumentLang(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore
    }
  }, [])

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'pt' : 'en')
  }, [lang, setLang])

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      let text: string = translations[lang][key] ?? translations.en[key] ?? key
      if (vars) {
        for (const [name, value] of Object.entries(vars)) {
          text = text.replaceAll(`{${name}}`, String(value))
        }
      }
      return text
    },
    [lang]
  )

  const value = useMemo(
    () => ({
      lang,
      locale: localeFor(lang),
      setLang,
      toggleLang,
      t,
    }),
    [lang, setLang, t, toggleLang]
  )

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  )
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider')
  }
  return ctx
}
