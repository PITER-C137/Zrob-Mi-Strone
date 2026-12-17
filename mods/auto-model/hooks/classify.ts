import type { Tier } from '../types'

export type Verdict = { tier: Tier; reason: string; text: string }

// Ręczne wymuszenie na początku wiadomości (prefiks jest usuwany z tekstu).
const FORCE_LIGHT = /^\s*!(lekki|light|tani|haiku)\b\s*/i
const FORCE_HEAVY = /^\s*!(mocny|ciezki|ciężki|heavy|opus)\b\s*/i

const HEAVY_WORDS = [
  // PL
  'kod', 'refaktor', 'debug', 'błąd', 'bledu', 'błędu', 'napraw', 'zaimplementuj',
  'implementac', 'zbuduj', 'zbudować', 'stwórz', 'utwórz', 'napisz funkcj', 'napisz skrypt',
  'napisz program', 'napisz test', 'przeanalizuj', 'analiz', 'zoptymalizuj', 'optymaliz',
  'plik', 'katalog', 'repozytor', 'commit', 'migrac', 'architektur', 'wieloetap',
  'krok po kroku', 'zaprojektuj', 'przepisz', 'zmień w', 'dodaj do', 'popraw', 'wdroż',
  'strona', 'stronę', 'aplikac', 'skrypt', 'funkcj', 'klas', 'test',
  // EN
  'code', 'refactor', 'bug', 'fix', 'implement', 'build', 'debug', 'analy', 'optimi',
  'file', 'repo', 'commit', 'deploy', 'stack trace', 'traceback', 'exception', 'error',
  'function', 'class ', 'script', 'migrat', 'architect', 'pull request', 'review',
]

const LIGHT_STARTS = [
  'co to', 'czym jest', 'czym są', 'kto ', 'kiedy', 'gdzie', 'ile ', 'jaki jest', 'jaka jest',
  'jakie jest', 'co znaczy', 'przetłumacz', 'jak się mówi', 'podaj', 'czy ',
  'what is', 'what are', 'who ', 'when ', 'where ', 'how many', 'how much', 'define',
  'translate', 'is it', 'does ', 'do you',
]

const CODE_SIGNS = /```|`[^`]+`|\b[\w./-]+\.(ts|tsx|js|jsx|py|rb|go|rs|java|kt|cs|php|html|css|json|ya?ml|md|sql|sh)\b|(^|\s)(\.{0,2}\/)[\w-]+\/|[{};]\s*$|=>|\bnpm\b|\bgit\b/m

export function classify(raw: string): Verdict {
  if (FORCE_LIGHT.test(raw)) {
    return { tier: 'light', reason: 'wymuszone prefiksem !lekki', text: raw.replace(FORCE_LIGHT, '') }
  }
  if (FORCE_HEAVY.test(raw)) {
    return { tier: 'heavy', reason: 'wymuszone prefiksem !mocny', text: raw.replace(FORCE_HEAVY, '') }
  }

  const text = raw.trim()
  const lower = text.toLowerCase()
  const lines = text.split('\n').length

  if (CODE_SIGNS.test(text)) {
    return { tier: 'heavy', reason: 'w wiadomości jest kod lub ścieżka pliku', text: raw }
  }
  if (text.length > 400 || lines > 4) {
    return { tier: 'heavy', reason: 'długie, wieloczęściowe polecenie', text: raw }
  }
  const hit = HEAVY_WORDS.find(w => lower.includes(w))
  if (hit !== undefined) {
    return { tier: 'heavy', reason: `zadanie wygląda na pracę (słowo „${hit.trim()}”)`, text: raw }
  }
  const isQuestion = text.endsWith('?') || LIGHT_STARTS.some(s => lower.startsWith(s))
  if (text.length <= 200 && isQuestion) {
    return { tier: 'light', reason: 'krótkie pytanie faktograficzne, bez pracy na plikach', text: raw }
  }
  if (text.length <= 60) {
    return { tier: 'light', reason: 'krótka wiadomość bez sygnałów pracy na kodzie', text: raw }
  }
  return { tier: 'heavy', reason: 'brak pewności, że to lekkie pytanie — wybieram bezpiecznie', text: raw }
}

/** "claude-opus-5-5" → "Opus 5.5", "haiku" → "Haiku". */
export function prettyModel(id: string): string {
  const m = /(fable|opus|sonnet|haiku)[-_]?(\d+)?(?:[-_.](\d+))?/i.exec(id)
  if (m === null) {
    return id
  }
  const fam = m[1] ?? id
  const name = fam.charAt(0).toUpperCase() + fam.slice(1).toLowerCase()
  const ver = m[2] === undefined ? '' : ` ${m[2]}${m[3] !== undefined && m[3].length <= 2 ? `.${m[3]}` : ''}`
  return name + ver
}

export function kilo(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}
