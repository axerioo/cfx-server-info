import { ApiError, fetchServer } from './api'
import { notify } from './notifications.svelte'
import { settings } from './settings.svelte'
import { loadJson, saveJson } from '../../lib/storage'
import type { CfxServerData } from './types'

const LAST_SERVER_KEY = 'axer:players:lastServer'
const LEGACY_LAST_KEY = 'serverId'
const MAX_CONSECUTIVE_FAILURES = 3

interface ServerState {
  id: string | null
  data: CfxServerData | null
  loading: boolean
  lastUpdate: Date | null
  countdown: number
  autoRefreshPaused: boolean
  failures: number
}

export const server = $state<ServerState>({
  id: null,
  data: null,
  loading: false,
  lastUpdate: null,
  countdown: 0,
  autoRefreshPaused: false,
  failures: 0,
})

let ticker: ReturnType<typeof setInterval> | undefined
let inflight: AbortController | undefined

const stopTicker = (): void => {
  clearInterval(ticker)
  ticker = undefined
}

const startTicker = (): void => {
  stopTicker()
  if (!settings.autoRefresh || server.autoRefreshPaused || !server.id) {
    server.countdown = 0
    return
  }
  server.countdown = settings.refreshInterval
  ticker = setInterval(() => {
    server.countdown -= 1
    if (server.countdown <= 0) {
      stopTicker()
      void loadServer(server.id!, { reason: 'auto' })
    }
  }, 1000)
}

// Re-arm the countdown after the user changes refresh settings
export const restartAutoRefresh = (): void => {
  server.autoRefreshPaused = false
  server.failures = 0
  startTicker()
}

export const pauseAutoRefresh = (): void => {
  server.autoRefreshPaused = true
  stopTicker()
  server.countdown = 0
}

export const resumeAutoRefresh = (): void => {
  server.autoRefreshPaused = false
  server.failures = 0
  startTicker()
}

const updateUrl = (id: string): void => {
  const url = new URL(window.location.href)
  url.searchParams.set('server', id)
  url.searchParams.delete('serverId')
  window.history.replaceState(null, '', url)
}

export const loadServer = async (
  id: string,
  options: { reason: 'manual' | 'auto' | 'restore' },
): Promise<boolean> => {
  inflight?.abort()
  const controller = new AbortController()
  inflight = controller

  server.loading = true
  try {
    const response = await fetchServer(id, controller.signal)
    if (controller.signal.aborted) return false

    server.id = id
    server.data = response.Data
    server.lastUpdate = new Date()
    server.failures = 0
    saveJson(localStorage, LAST_SERVER_KEY, id)
    updateUrl(id)
    startTicker()
    return true
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return false

    const message = error instanceof ApiError ? error.message : 'Unexpected error while loading server data.'
    if (options.reason === 'auto') {
      server.failures += 1
      if (server.failures >= MAX_CONSECUTIVE_FAILURES) {
        pauseAutoRefresh()
        notify('warning', 'Auto-refresh paused after repeated failures.', {
          detail: 'Resume it from the toolbar once the server is reachable again.',
        })
      } else {
        startTicker()
      }
      notify('error', message)
    } else {
      notify('error', message)
      // A failed manual/restore load keeps whatever was on screen before
      startTicker()
    }
    return false
  } finally {
    if (inflight === controller) {
      inflight = undefined
      server.loading = false
    }
  }
}

// Initial id: URL param (new or legacy name) -> last used -> none
export const restoreInitialId = (): string | null => {
  const url = new URL(window.location.href)
  const fromUrl = url.searchParams.get('server') ?? url.searchParams.get('serverId')
  if (fromUrl) return fromUrl

  if (!settings.restoreLastServer) return null

  const last = loadJson<string | null>(localStorage, LAST_SERVER_KEY, null)
  if (last) return last

  try {
    return localStorage.getItem(LEGACY_LAST_KEY)
  } catch {
    return null
  }
}
