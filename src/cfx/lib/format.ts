export const formatRelative = (iso: string | undefined): string | null => {
  if (!iso) return null
  const then = Date.parse(iso)
  if (Number.isNaN(then)) return null

  const seconds = Math.round((then - Date.now()) / 1000)
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  const table: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ]
  for (const [unit, size] of table) {
    if (Math.abs(seconds) >= size || unit === 'second') {
      return rtf.format(Math.trunc(seconds / size), unit)
    }
  }
  return null
}

// Country flags; null when there is no region part
export const localeFlag = (locale: string | undefined): string | null => {
  const region = locale?.split('-')[1]?.toUpperCase()
  if (!region || !/^[A-Z]{2}$/.test(region)) return null
  return String.fromCodePoint(...[...region].map((char) => 0x1f1e6 + char.charCodeAt(0) - 65))
}

export const pingColor = (ping: number): string => {
  if (ping <= 50) return 'var(--ping-good)'
  if (ping <= 100) return 'var(--ping-ok)'
  if (ping <= 150) return 'var(--ping-warn)'
  return 'var(--ping-bad)'
}

export const gameName = (vars: Record<string, string> | undefined): string | null => {
  switch (vars?.gamename) {
    case 'gta5':
      return 'FiveM (GTA V)'
    case 'rdr3':
      return 'RedM (RDR 2)'
    case undefined:
      return null
    default:
      return vars?.gamename ?? null
  }
}
