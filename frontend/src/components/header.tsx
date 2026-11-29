import { useLanguage } from '../language/LanguageContext'

export default function Header() {
  const { lang, toggleLang, t } = useLanguage()

  return (
    <header className="bg-[#0b2545] text-white shadow-lg">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-8 w-8 text-[#f97316]"
            >
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.31-8.86c-1.77-.45-2.34-.94-2.34-1.67 0-.84.79-1.43 2.1-1.43 1.38 0 1.9.66 1.94 1.64h1.71c-.05-1.34-.87-2.57-2.49-2.97V5H10.9v1.69c-1.51.32-2.72 1.3-2.72 2.81 0 1.79 1.49 2.69 3.66 3.21 1.95.46 2.34 1.15 2.34 1.87 0 .53-.39 1.39-2.1 1.39-1.6 0-2.23-.72-2.32-1.64H8.04c.1 1.7 1.36 2.66 2.86 2.97V19h2.34v-1.67c1.52-.29 2.72-1.16 2.72-2.81 0-1.96-1.7-2.61-3.66-3.08z" />
            </svg>
            <h1 className="text-2xl font-bold md:text-3xl">Planinvest</h1>
          </div>

          <button
            type="button"
            onClick={toggleLang}
            aria-label={t('headerSwitchAria')}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-white/20"
          >
            <span aria-hidden className="text-base leading-none">
              {lang === 'en' ? '🇧🇷' : '🇺🇸'}
            </span>
            {t('headerSwitchTo')}
          </button>
        </div>
      </div>
    </header>
  )
}
