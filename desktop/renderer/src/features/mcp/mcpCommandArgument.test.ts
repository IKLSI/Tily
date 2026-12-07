import { describe, expect, it } from 'vitest'
import { commandArgument } from './mcpArguments'

describe('commandArgument', () => {
  it('rend une commande d’une ligne visible', () => {
    expect(commandArgument({ command: 'pnpm test -- --run' })).toBe('pnpm test -- --run')
    expect(commandArgument({})).toBeUndefined()
  })

  it.each([
    ['saut de ligne', 'ls\nrm -rf ~'],
    ['retour arrière', 'ls\u0008\u0008rm'],
    ['échappement', 'ls \u001b[D'],
    ['effacement de ligne', 'echo ok\u0015rm -rf ~'],
    ['caractère bidirectionnel', 'echo ‮fdp'],
    ['espace sans chasse', 'echo​ok'],
  ])('refuse une commande avec un %s', (_label, command) => {
    expect(() => commandArgument({ command })).toThrow('caractère de contrôle ou invisible')
  })
})
