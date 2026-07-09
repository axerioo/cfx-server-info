// ^0-^9 color codes parsed into plain segments - rendered as text

const CFX_COLORS: Record<string, string> = {
  '0': '#f0f0f0',
  '1': '#f44336',
  '2': '#4caf50',
  '3': '#ffeb3b',
  '4': '#42a5f5',
  '5': '#03a9f4',
  '6': '#9c27b0',
  '7': '#f0f0f0',
  '8': '#ff5722',
  '9': '#9e9e9e',
}

export interface CfxSegment {
  text: string
  color?: string
}

export const parseCfxText = (input: string): CfxSegment[] => {
  const segments: CfxSegment[] = []
  let color: string | undefined
  let buffer = ''

  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    const next = input[i + 1]
    if (char === '^' && next !== undefined && next >= '0' && next <= '9') {
      if (buffer) segments.push({ text: buffer, color })
      buffer = ''
      color = CFX_COLORS[next]
      i++
    } else {
      buffer += char
    }
  }
  if (buffer) segments.push({ text: buffer, color })
  return segments
}

export const stripCfxCodes = (input: string): string => input.replace(/\^[0-9]/g, '')
