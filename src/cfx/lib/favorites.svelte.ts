import { loadJson, saveJson, removeKey } from '../../lib/storage'

export interface FavoriteServer {
  id: string
  // Display name (cfx color codes stripped); editable by the user
  name: string
  note: string
  addedAt: number
}

const STORAGE_KEY = 'axer:players:favorites'
const LEGACY_IDS_KEY = 'ids'

const isValidEntry = (entry: unknown): entry is FavoriteServer =>
  typeof entry === 'object' &&
  entry !== null &&
  typeof (entry as FavoriteServer).id === 'string' &&
  typeof (entry as FavoriteServer).name === 'string'

const normalizeEntries = (entries: FavoriteServer[]): FavoriteServer[] => {
  const unique = new Map<string, FavoriteServer>()
  for (const entry of entries) {
    const id = entry.id.trim().toLowerCase()
    if (!/^[a-z0-9]{3,12}$/.test(id) || unique.has(id)) continue
    unique.set(id, {
      id,
      name: entry.name.trim() || id,
      note: typeof entry.note === 'string' ? entry.note : '',
      addedAt: typeof entry.addedAt === 'number' ? entry.addedAt : Date.now(),
    })
  }
  return [...unique.values()]
}

// One-time migration from the old site's `ids` string ("null;id1;id2")
const migrateLegacy = (): FavoriteServer[] => {
  let legacy: string | null = null
  try {
    legacy = localStorage.getItem(LEGACY_IDS_KEY)
  } catch {
    return []
  }
  if (!legacy) return []

  const migrated = legacy
    .split(';')
    .map((id) => id.trim())
    .filter((id) => /^[a-z0-9]{3,12}$/i.test(id))
    .map((id) => ({ id: id.toLowerCase(), name: id.toLowerCase(), note: '', addedAt: Date.now() }))

  removeKey(localStorage, LEGACY_IDS_KEY)
  return migrated
}

const initial = (): FavoriteServer[] => {
  const stored = loadJson<unknown[]>(localStorage, STORAGE_KEY, [])
  const valid = Array.isArray(stored) ? normalizeEntries(stored.filter(isValidEntry)) : []

  const legacy = migrateLegacy()
  const merged = [...valid]
  for (const entry of legacy) {
    if (!merged.some((existing) => existing.id === entry.id)) merged.push(entry)
  }
  const storedNeedsNormalization = JSON.stringify(valid) !== JSON.stringify(stored)
  if (legacy.length > 0 || storedNeedsNormalization) saveJson(localStorage, STORAGE_KEY, merged)
  return merged
}

export const favorites = $state<FavoriteServer[]>(initial())

const persist = (): void => {
  saveJson(localStorage, STORAGE_KEY, [...favorites])
}

export const isFavorite = (id: string): boolean => favorites.some((entry) => entry.id === id)

export const addFavorite = (id: string, name: string, note = ''): boolean => {
  const normalizedId = id.toLowerCase()
  if (isFavorite(normalizedId)) return false
  favorites.push({ id: normalizedId, name: name || normalizedId, note, addedAt: Date.now() })
  persist()
  return true
}

export const updateFavorite = (id: string, patch: { name?: string; note?: string }): boolean => {
  const entry = favorites.find((candidate) => candidate.id === id)
  if (!entry) return false
  if (patch.name !== undefined) entry.name = patch.name.trim() || entry.id
  if (patch.note !== undefined) entry.note = patch.note.trim()
  persist()
  return true
}

export const removeFavorite = (id: string): boolean => {
  const index = favorites.findIndex((entry) => entry.id === id)
  if (index === -1) return false
  favorites.splice(index, 1)
  persist()
  return true
}

export const exportFavorites = (): string => JSON.stringify([...favorites], null, 2)

// Merges a JSON export into the list. Returns null when the file is not a valid export
export const importFavorites = (json: string): { added: number; skipped: number } | null => {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    return null
  }
  if (!Array.isArray(parsed)) return null

  const entries = parsed.filter(isValidEntry).filter((entry) => /^[a-z0-9]{3,12}$/i.test(entry.id))
  if (entries.length === 0) return null

  let added = 0
  let skipped = 0
  for (const entry of entries) {
    const id = entry.id.toLowerCase()
    if (isFavorite(id)) {
      skipped++
      continue
    }
    favorites.push({
      id,
      name: String(entry.name).slice(0, 200) || id,
      note: typeof entry.note === 'string' ? entry.note.slice(0, 500) : '',
      addedAt: typeof entry.addedAt === 'number' ? entry.addedAt : Date.now(),
    })
    added++
  }
  if (added > 0) persist()
  return { added, skipped }
}
