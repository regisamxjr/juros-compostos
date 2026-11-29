import { useCallback, useEffect, useState } from 'react'
import { getRateHistory } from '../services/currencies'

const PREFS_KEY = 'planinvest:eur-drop-alert'
const NOTIFIED_KEY = 'planinvest:eur-drop-notified'
const DEFAULT_THRESHOLD = 2
const LOOKBACK_MONTHS = 2

export type EurDropAlertPrefs = {
  enabled: boolean
  thresholdPct: number
  browserNotifications: boolean
}

export type EurDropAlertStatus = {
  loading: boolean
  error: string | null
  triggered: boolean
  changePct: number | null
  fromValue: number | null
  toValue: number | null
  fromDate: string | null
  toDate: string | null
}

const DEFAULT_PREFS: EurDropAlertPrefs = {
  enabled: true,
  thresholdPct: DEFAULT_THRESHOLD,
  browserNotifications: false,
}

function readPrefs(): EurDropAlertPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return { ...DEFAULT_PREFS }
    const parsed = JSON.parse(raw) as Partial<EurDropAlertPrefs>
    const threshold = Number(parsed.thresholdPct)
    return {
      enabled: parsed.enabled !== false,
      thresholdPct:
        Number.isFinite(threshold) && threshold > 0 && threshold <= 50
          ? threshold
          : DEFAULT_THRESHOLD,
      browserNotifications: Boolean(parsed.browserNotifications),
    }
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

function writePrefs(prefs: EurDropAlertPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // ignore
  }
}

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

function alreadyNotifiedToday(signature: string) {
  try {
    const raw = localStorage.getItem(NOTIFIED_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw) as { day?: string; signature?: string }
    return parsed.day === todayKey() && parsed.signature === signature
  } catch {
    return false
  }
}

function markNotifiedToday(signature: string) {
  try {
    localStorage.setItem(
      NOTIFIED_KEY,
      JSON.stringify({ day: todayKey(), signature })
    )
  } catch {
    // ignore
  }
}

async function maybeNotifyBrowser(message: string, signature: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return
  if (Notification.permission !== 'granted') return
  if (alreadyNotifiedToday(signature)) return

  try {
    new Notification('Planinvest — Real up vs euro', {
      body: message,
      tag: 'planinvest-eur-drop',
    })
    markNotifiedToday(signature)
  } catch {
    // ignore unsupported environments
  }
}

export function useEurDropAlert() {
  const [prefs, setPrefsState] = useState<EurDropAlertPrefs>(() => readPrefs())
  const [status, setStatus] = useState<EurDropAlertStatus>({
    loading: true,
    error: null,
    triggered: false,
    changePct: null,
    fromValue: null,
    toValue: null,
    fromDate: null,
    toDate: null,
  })

  const setPrefs = useCallback((next: Partial<EurDropAlertPrefs>) => {
    setPrefsState((current) => {
      const merged = { ...current, ...next }
      writePrefs(merged)
      return merged
    })
  }, [])

  const enableBrowserNotifications = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false
    }

    const permission =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission()

    const allowed = permission === 'granted'
    setPrefs({ browserNotifications: allowed, enabled: true })
    return allowed
  }, [setPrefs])

  useEffect(() => {
    if (!prefs.enabled) {
      setStatus({
        loading: false,
        error: null,
        triggered: false,
        changePct: null,
        fromValue: null,
        toValue: null,
        fromDate: null,
        toDate: null,
      })
      return
    }

    const controller = new AbortController()

    async function load() {
      setStatus((current) => ({ ...current, loading: true, error: null }))

      try {
        const history = await getRateHistory(
          {
            base: 'BRL',
            quotes: 'EUR',
            months: LOOKBACK_MONTHS,
            group: 'week',
          },
          controller.signal
        )
        if (controller.signal.aborted) return

        const points = (history.rates ?? [])
          .filter((r) => r.quote === 'EUR' && Number.isFinite(r.rate) && r.rate !== 0)
          .map((r) => ({
            date: r.date,
            // invert BRL→EUR into BRL per 1 EUR
            value: 1 / r.rate,
          }))
          .sort((a, b) => a.date.localeCompare(b.date))

        if (points.length < 2) {
          setStatus({
            loading: false,
            error: null,
            triggered: false,
            changePct: null,
            fromValue: null,
            toValue: null,
            fromDate: null,
            toDate: null,
          })
          return
        }

        const previous = points[points.length - 2]
        const latest = points[points.length - 1]
        const changePct =
          previous.value === 0
            ? 0
            : ((latest.value - previous.value) / previous.value) * 100
        const triggered = changePct <= -Math.abs(prefs.thresholdPct)

        setStatus({
          loading: false,
          error: null,
          triggered,
          changePct,
          fromValue: previous.value,
          toValue: latest.value,
          fromDate: previous.date,
          toDate: latest.date,
        })

        if (triggered && prefs.browserNotifications) {
          const message = `Euro fell ${Math.abs(changePct).toFixed(1)}% vs the real (BRL appreciated). Now R$ ${latest.value.toFixed(4)} per EUR.`
          const signature = `${latest.date}:${changePct.toFixed(2)}`
          void maybeNotifyBrowser(message, signature)
        }
      } catch (error) {
        if (controller.signal.aborted) return
        setStatus({
          loading: false,
          error: error instanceof Error ? error.message : 'Could not check EUR alerts',
          triggered: false,
          changePct: null,
          fromValue: null,
          toValue: null,
          fromDate: null,
          toDate: null,
        })
      }
    }

    void load()
    return () => controller.abort()
  }, [prefs.browserNotifications, prefs.enabled, prefs.thresholdPct])

  return {
    prefs,
    status,
    setPrefs,
    enableBrowserNotifications,
  }
}
