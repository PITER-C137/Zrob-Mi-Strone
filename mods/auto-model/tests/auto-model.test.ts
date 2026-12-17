import { expect, test } from 'claude-code/testing'

import { classify, prettyModel } from '../hooks/classify'

test('klasyfikacja: lekkie i ciężkie wiadomości', async () => {
  expect(classify('Co to jest fotosynteza?').tier).toBe('light')
  expect(classify('Ile ma lat Ziemia?').tier).toBe('light')
  expect(classify('Napraw błąd w src/app.ts').tier).toBe('heavy')
  expect(classify('Zrefaktoryzuj ten moduł i dodaj testy').tier).toBe('heavy')
  expect(classify('```js\nconst a = 1\n```').tier).toBe('heavy')
  const forced = classify('!lekki zrefaktoryzuj kod')
  expect(forced.tier).toBe('light')
  expect(forced.text).toBe('zrefaktoryzuj kod')
  expect(classify('!mocny co to jest kot?').tier).toBe('heavy')
})

test('nazwy modeli', async () => {
  expect(prettyModel('claude-opus-5-5')).toBe('Opus 5.5')
  expect(prettyModel('haiku')).toBe('Haiku')
  expect(prettyModel('claude-sonnet-5-5')).toBe('Sonnet 5.5')
})

test('lekkie pytanie dostaje kontekst z informacją o modelu', async ($, on) => {
  on('command.register', () => ({ value: { command: 'auto-model' } }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [] } }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => ({ text: e.text, context: e.context }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const r = await $.prompt.submit({ text: 'Co to jest HTTP?', wait: false, origin: { kind: 'composer' } })

  expect(r.context?.some(c => c.includes('Haiku'))).toBe(true)
})

test('lekkie zapytanie idzie na Haiku, ciężkie zostaje na modelu sesji', async ($, on) => {
  const sent: string[] = []
  on('command.register', () => ({ value: { command: 'auto-model' } }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [] } }))
  on('session.model', () => ({ value: 'claude-opus-5-5' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => ({ text: e.text, context: e.context }))
  on('turn.start', () => ({ turnId: 't' }))
  on('turn.step', async function* (_, e) {
    sent.push(e.model)
    return { turnId: e.turnId, index: e.index, answer: 'ok', toolUses: [], stopReason: 'end_turn', usage: null }
  })

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  await $.prompt.submit({ text: 'Co to jest HTTP?', wait: false, origin: { kind: 'composer' } })
  await $.turn.start({ turnId: 't1', text: 'Co to jest HTTP?' })
  for await (const _ of $.turn.step({ turnId: 't1', index: 0, model: 'claude-opus-5-5', messageCount: 1 })) { /* stream */ }

  await $.prompt.submit({ text: 'Napraw błąd w src/app.ts', wait: false, origin: { kind: 'composer' } })
  await $.turn.start({ turnId: 't2', text: 'Napraw' })
  for await (const _ of $.turn.step({ turnId: 't2', index: 0, model: 'claude-opus-5-5', messageCount: 3 })) { /* stream */ }

  expect(sent).toEqual(['haiku', 'claude-opus-5-5'])
})
