export interface CfxPlayer {
  id: number
  name: string
  ping: number
  identifiers?: string[]
  endpoint?: string
}

export interface CfxServerData {
  hostname?: string
  gametype?: string
  mapname?: string
  clients?: number
  sv_maxclients?: number
  svMaxclients?: number
  selfReportedClients?: number
  server?: string
  enhancedHostSupport?: boolean
  requestSteamTicket?: string
  vars?: Record<string, string>
  resources?: string[]
  players?: CfxPlayer[]
  ownerID?: number
  ownerName?: string
  ownerProfile?: string
  ownerAvatar?: string
  private?: boolean
  fallback?: boolean
  connectEndPoints?: string[]
  lastSeen?: string
  upvotePower?: number
  burstPower?: number
  support_status?: string
  iconVersion?: number
}

export interface CfxResponse {
  EndPoint: string
  Data: CfxServerData
}
