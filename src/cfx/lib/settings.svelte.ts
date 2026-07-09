import { loadJson, saveJson } from '../../lib/storage'

export interface PlayersSettings {
  // Auto-refresh interval in seconds. Kept ≥ 15 to stay friendly to the Cfx API
  refreshInterval: number
  autoRefresh: boolean
  // Seconds before info/success/warning toasts dismiss themselves
  toastDuration: number
  // Error toasts stay until manually closed
  errorsPersist: boolean
  // Ask for confirmation before destructive actions
  confirmDestructive: boolean
  // Live date & time in the top bar
  showClock: boolean
  // Hide licenses / account numbers behind an explicit reveal
  hideSensitive: boolean
  // Show the connect endpoint in the server summary
  showEndpoints: boolean
  // Show the resources tab
  showResources: boolean
  // Reopen the last viewed server on the next visit
  restoreLastServer: boolean
}

export const DEFAULT_SETTINGS: PlayersSettings = {
  refreshInterval: 60,
  autoRefresh: true,
  toastDuration: 5,
  errorsPersist: true,
  confirmDestructive: true,
  showClock: true,
  hideSensitive: true,
  showEndpoints: true,
  showResources: true,
  restoreLastServer: true,
}

export const MIN_REFRESH_INTERVAL = 15
export const MAX_REFRESH_INTERVAL = 3600

const STORAGE_KEY = 'axer:players:settings'

const sanitize = (raw: Partial<PlayersSettings>): PlayersSettings => {
  const merged = { ...DEFAULT_SETTINGS, ...raw }
  merged.refreshInterval = Math.min(
    MAX_REFRESH_INTERVAL,
    Math.max(MIN_REFRESH_INTERVAL, Math.round(Number(merged.refreshInterval) || DEFAULT_SETTINGS.refreshInterval)),
  )
  merged.toastDuration = Math.min(60, Math.max(1, Math.round(Number(merged.toastDuration) || DEFAULT_SETTINGS.toastDuration)))
  return merged
}

export const settings = $state<PlayersSettings>(
  sanitize(loadJson<Partial<PlayersSettings>>(localStorage, STORAGE_KEY, {})),
)

export const persistSettings = (): void => {
  const clean = sanitize({ ...settings })
  Object.assign(settings, clean)
  saveJson(localStorage, STORAGE_KEY, clean)
}

export const resetSettings = (): void => {
  Object.assign(settings, DEFAULT_SETTINGS)
  saveJson(localStorage, STORAGE_KEY, DEFAULT_SETTINGS)
}
