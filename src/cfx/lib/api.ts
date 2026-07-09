import type { CfxResponse } from './types'

const API_BASE = 'https://frontend.cfx-services.net/api/servers/single/'

export type ApiErrorKind = 'not-found' | 'rate-limited' | 'http' | 'network' | 'bad-response'

export class ApiError extends Error {
  kind: ApiErrorKind
  status?: number

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message)
    this.kind = kind
    this.status = status
  }
}

// Accepts a bare id, a cfx.re join link, or a servers detail link
export const parseServerId = (input: string): string | null => {
  const trimmed = input.trim()
  const fromUrl = trimmed.match(
    /(?:cfx\.re\/join\/|servers\.fivem\.net\/servers\/detail\/|servers\.redm\.net\/servers\/detail\/)([a-zA-Z0-9]+)/,
  )
  const candidate = (fromUrl ? fromUrl[1] : trimmed).toLowerCase()
  return /^[a-z0-9]{3,12}$/.test(candidate) ? candidate : null
}

// The API intermittently drops its CORS header; retrying usually succeeds
const RETRY_DELAYS_MS = [600, 1500]

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const fetchServer = async (id: string, signal?: AbortSignal): Promise<CfxResponse> => {
  let response: Response
  for (let attempt = 0; ; attempt++) {
    try {
      // No custom headers - avoids a CORS preflight
      response = await fetch(API_BASE + encodeURIComponent(id), { signal })
      break
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') throw cause
      if (attempt < RETRY_DELAYS_MS.length) {
        await delay(RETRY_DELAYS_MS[attempt])
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
        continue
      }
      throw new ApiError(
        'network',
        navigator.onLine
          ? 'The Cfx API blocked the request (a known, intermittent issue on their side). Tried 3 times - wait a moment and try again.'
          : 'You appear to be offline - check your connection.',
      )
    }
  }

  if (response.status === 404) {
    throw new ApiError('not-found', `Server "${id}" was not found.`, 404)
  }
  if (response.status === 429) {
    throw new ApiError('rate-limited', 'The Cfx.re API rate limit was hit. Wait a moment before retrying.', 429)
  }
  if (!response.ok) {
    throw new ApiError('http', `The Cfx.re API responded with HTTP ${response.status}.`, response.status)
  }

  let json: unknown
  try {
    json = await response.json()
  } catch {
    throw new ApiError('bad-response', 'The Cfx.re API returned an unreadable response.')
  }

  const data = (json as CfxResponse | null)?.Data
  if (!data || typeof data !== 'object') {
    throw new ApiError('bad-response', 'The Cfx.re API returned an unexpected payload.')
  }

  return json as CfxResponse
}
