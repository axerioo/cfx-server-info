// Owners may share no identifiers, or only some, so every kind is optional.

export type IdentifierKind =
  | 'steam'
  | 'discord'
  | 'fivem'
  | 'license'
  | 'license2'
  | 'xbl'
  | 'live'
  | 'other'

export interface ParsedIdentifier {
  kind: IdentifierKind
  // Human-readable platform label
  label: string
  // Value with the 'kind:' prefix removed (steam converted to decimal)
  value: string
  // Original identifier string as sent by the API
  raw: string
  // Profile URL when one can be built from the id
  link?: string
}

const LABELS: Record<IdentifierKind, string> = {
  steam: 'Steam',
  discord: 'Discord',
  fivem: 'FiveM',
  license: 'Rockstar 1',
  license2: 'Rockstar 2',
  xbl: 'Xbox Live',
  live: 'Microsoft',
  other: 'Other',
}

const steamHexToDecimal = (hex: string): string | null => {
  if (!/^[0-9a-fA-F]+$/.test(hex)) return null
  try {
    return BigInt(`0x${hex}`).toString(10)
  } catch {
    return null
  }
}

export const parseIdentifier = (raw: string): ParsedIdentifier => {
  const colon = raw.indexOf(':')
  const prefix = colon > 0 ? raw.slice(0, colon).toLowerCase() : 'other'
  const value = colon > 0 ? raw.slice(colon + 1) : raw

  switch (prefix) {
    case 'steam': {
      const decimal = steamHexToDecimal(value)
      return {
        kind: 'steam',
        label: LABELS.steam,
        value: decimal ?? value,
        raw,
        link: decimal ? `https://steamcommunity.com/profiles/${decimal}` : undefined,
      }
    }
    case 'discord':
      return {
        kind: 'discord',
        label: LABELS.discord,
        value,
        raw,
        link: /^\d+$/.test(value) ? `https://discord.com/users/${value}` : undefined,
      }
    case 'fivem':
    case 'license':
    case 'license2':
    case 'xbl':
    case 'live':
      return { kind: prefix, label: LABELS[prefix], value, raw }
    default:
      return { kind: 'other', label: `${prefix}`, value, raw }
  }
}

export const parseIdentifiers = (raws: string[] | undefined): ParsedIdentifier[] =>
  (raws ?? []).filter((raw) => !/^ip:/i.test(raw)).map(parseIdentifier)
