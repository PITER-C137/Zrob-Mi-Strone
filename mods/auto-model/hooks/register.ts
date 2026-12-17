import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Decision, Measure, Totals } from '../types'
import { classify, kilo, prettyModel } from './classify'

// Model dla lekkich pytań. Ciężkie zadania idą na model sesji (ten z /model).
const LIGHT_MODEL = 'haiku'
// Narzędzia, które lekki model może wywołać bez eskalacji (tylko sieć, bez plików).
const LIGHT_SAFE_TOOLS = new Set(['WebSearch', 'WebFetch', 'ToolSearch'])
// Skąd przychodzą wiadomości pisane przez człowieka (terminal, aplikacja, SDK).
const USER_ORIGINS = new Set(['composer', 'bridge', 'sdk'])

const ZERO: Totals = { input: 0, cacheRead: 0, cacheWrite: 0, output: 0, lightSteps: 0, heavySteps: 0 }
const NO_MEASURE: Measure = { usd: null, limits: [], contextPercent: null, contextTokens: null }
// Powyżej tylu tokenów kontekstu przełączenie na lekki model kosztuje więcej
// (czyta całą rozmowę bez cache) niż odczyt z cache modelu sesji.
const MAX_LIGHT_CONTEXT = 60_000

const isEnabledRef = { plugin: 'auto-model', key: 'isEnabled' } as const
const decisionRef = { plugin: 'auto-model', key: 'decision' } as const
const totalsRef = { plugin: 'auto-model', key: 'totals' } as const
const measureRef = { plugin: 'auto-model', key: 'measure' } as const

const isEnabled = atom(isEnabledRef, true)
const decision = atom(decisionRef, null as Decision | null, { shape: 'decision-1' })
const totals = atom(totalsRef, ZERO, { shape: 'totals-1' })
const measure = atom(measureRef, NO_MEASURE, { shape: 'measure-2' })

type Usage = {
  cost?: { usd: number }
  rateLimits: readonly { kind: string; percentUsed: number }[]
  context: { percent?: number; tokens?: number }
}

function limitName(kind: string): string {
  return kind === 'five_hour' ? '5h' : kind === 'seven_day' ? '7d' : kind
}

async function snapshot($: EngineInterface) {
  const [isOn, d, t, m] = await Promise.all([
    read($, isEnabled),
    read($, decision),
    read($, totals),
    read($, measure),
  ])

  return { isOn, d: d as Decision | null, t: t as Totals, m: m as Measure }
}

async function refreshStatus($: EngineInterface): Promise<void> {
  const { isOn, d, t, m } = await snapshot($)
  const model = !isOn
    ? 'auto-model: wył.'
    : d === null
      ? 'auto-model: czeka'
      : `${d.label} [${d.tier === 'light' && !d.isEscalated ? 'lekkie' : 'ciężkie'}${d.isEscalated ? ' ↑' : ''}]`
  const inAll = t.input + t.cacheRead + t.cacheWrite
  const tokens = `we ${kilo(inAll)} (cache ${kilo(t.cacheRead)}) · wy ${kilo(t.output)}`
  const cost = m.usd === null ? 'koszt: brak' : `~$${m.usd.toFixed(2)}`
  const plan = m.limits.length === 0
    ? 'plan: brak danych'
    : 'plan: ' + m.limits.map(l => `${limitName(l.kind)} ${l.percentUsed}%`).join(' · ')
  const ctx = m.contextPercent === null ? '' : ` │ kontekst ${m.contextPercent}%`
  const split = ` │ kroki L/C ${t.lightSteps}/${t.heavySteps}`

  $.ui.status(`${model} │ ${tokens} │ ${cost} │ ${plan}${ctx}${split}`)
}

async function takeMeasure($: EngineInterface, u: Usage): Promise<void> {
  const m: Measure = {
    usd: u.cost?.usd ?? null,
    limits: u.rateLimits.map(l => ({ kind: l.kind, percentUsed: l.percentUsed })),
    contextPercent: u.context.percent ?? null,
    contextTokens: u.context.tokens ?? null,
  }
  await update($, measure, () => m)
}

export const register: Register = on => {
  // Decyzja czeka od prompt.submit do turn.start głównej pętli.
  let pending: Decision | null = null
  let active: Decision | null = null

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'auto-model',
      description: 'Automatyczny wybór modelu: on | off | status',
      argumentHint: 'on | off | status',
    })
    await takeMeasure($, await $.session.usage())
    await refreshStatus($)

    return next(e)
  })

  on('command.run', { command: 'auto-model' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'on' || arg === 'off') {
      await update($, isEnabled, () => arg === 'on')
      await refreshStatus($)

      return { text: `auto-model: ${arg === 'on' ? 'włączony' : 'wyłączony (wszystko idzie na model sesji)'}` }
    }
    const { isOn, d, t, m } = await snapshot($)
    const session = prettyModel(await $.session.model())

    return {
      text: [
        `auto-model: ${isOn ? 'włączony' : 'wyłączony'}`,
        `lekki model: ${prettyModel(LIGHT_MODEL)} · mocny model: ${session} (model sesji)`,
        `ostatnia decyzja: ${d === null ? '—' : `${d.label} — ${d.reason}`}`,
        `tokeny: wejście ${t.input}, cache odczyt ${t.cacheRead}, cache zapis ${t.cacheWrite}, wyjście ${t.output}`,
        `kroki: lekkie ${t.lightSteps}, ciężkie ${t.heavySteps}`,
        `koszt (szacunek, nie faktura): ${m.usd === null ? 'brak danych' : `$${m.usd.toFixed(4)}`}`,
        `limity planu: ${m.limits.length === 0 ? 'brak danych (API nie przysłało okien limitu)' : m.limits.map(l => `${limitName(l.kind)} ${l.percentUsed}%`).join(', ')}`,
        'Wymuszenie w wiadomości: zacznij ją od „!lekki” albo „!mocny”.',
      ].join('\n'),
    }
  })

  on('prompt.submit', async ($, e, next) => {
    const isFromUser = USER_ORIGINS.has(e.origin.kind)
    if (!isFromUser || e.command !== undefined || e.isMeta === true || e.turnId !== undefined) {
      return next(e)
    }
    const { isOn } = await snapshot($)
    if (!isOn) {
      pending = null

      return next(e)
    }

    const first = classify(e.text)
    const { m } = await snapshot($)
    const isLong = first.tier === 'light' && !first.reason.startsWith('wymuszone') && (m.contextTokens ?? 0) > MAX_LIGHT_CONTEXT
    const v = isLong
      ? { ...first, tier: 'heavy' as const, reason: `${first.reason}, ale rozmowa jest długa (${kilo(m.contextTokens ?? 0)} tokenów) — cache mocnego modelu jest tańszy niż przełączenie` }
      : first
    const label = v.tier === 'light' ? prettyModel(LIGHT_MODEL) : prettyModel(await $.session.model())
    const chosen: Decision = { tier: v.tier, label, reason: v.reason, isEscalated: false }
    pending = chosen
    await update($, decision, () => chosen)
    await refreshStatus($)

    const note =
      `[auto-model] Tę wiadomość obsługuje model ${label}, wybrany automatycznie, bo: ${v.reason}. ` +
      `Zacznij odpowiedź jednym zdaniem po polsku w stylu: „Pracuję na modelu ${label}, bo …”.` +
      (v.tier === 'light'
        ? ' Jeśli zadanie jednak wymaga pracy na plikach lub kodzie, po prostu zacznij ją — system sam przełączy na mocniejszy model.'
        : '')

    return next({ ...e, text: v.text, context: [...(e.context ?? []), note] })
  }).catch(($, e, next) => next(e))

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      active = pending
      pending = null
    }

    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    const d = e.agentId === undefined ? active : null
    const isLight = d !== null && d.tier === 'light' && !d.isEscalated
    const r = yield* next(isLight ? { ...e, model: LIGHT_MODEL } : e)

    const u = r.usage
    if (u !== null) {
      await update($, totals, t => ({
        input: t.input + u.input_tokens,
        cacheRead: t.cacheRead + u.cache_read_input_tokens,
        cacheWrite: t.cacheWrite + u.cache_creation_input_tokens,
        output: t.output + u.output_tokens,
        lightSteps: t.lightSteps + (isLight ? 1 : 0),
        heavySteps: t.heavySteps + (isLight ? 0 : 1),
      }))
    }

    if (isLight && d !== null && r.toolUses.some(tu => !LIGHT_SAFE_TOOLS.has(tu.name))) {
      const strong = prettyModel(await $.session.model())
      const up: Decision = {
        ...d,
        label: strong,
        isEscalated: true,
        reason: `${d.reason}; eskalacja — zadanie wymaga pracy na plikach/narzędziach`,
      }
      active = up
      await update($, decision, () => up)
      $.ui.toast(`auto-model: przełączam z ${d.label} na ${strong} — zadanie wymaga pracy z narzędziami`)
    }

    await refreshStatus($)

    return r
  })

  on('session.measure', async ($, e, next) => {
    await takeMeasure($, e)
    await refreshStatus($)

    return next(e)
  })
}
