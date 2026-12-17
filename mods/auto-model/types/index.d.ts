export type Tier = 'light' | 'heavy'

export type Decision = {
  tier: Tier
  /** Model shown to the person, e.g. "Haiku" or "Opus 5.5". */
  label: string
  reason: string
  isEscalated: boolean
}

export type Totals = {
  input: number
  cacheRead: number
  cacheWrite: number
  output: number
  lightSteps: number
  heavySteps: number
}

export type Measure = {
  usd: number | null
  limits: { kind: string; percentUsed: number }[]
  contextPercent: number | null
  contextTokens: number | null
}

declare module 'claude-code' {
  interface PluginState {
    'auto-model': {
      isEnabled: boolean
      decision: Shaped<Decision | null>
      totals: Shaped<Totals>
      measure: Shaped<Measure>
    }
  }
}
