import { describe, expect, it } from 'vitest'
import { buildFrame, contextScale, GRID_HEIGHT, GRID_WIDTH, toolKindOf, type FrameInput } from './pixelSprite'

const input = (patch: Partial<FrameInput> = {}): FrameInput => ({ state: 'idle', tool: null, hue: 212, tick: 0, age: 10, sleeping: false, animated: true, ...patch })

const colorsOf = (patch: Partial<FrameInput>): string[] => buildFrame(input(patch)).map((rect) => rect.color)

describe('pixelSprite', () => {
  it('reconnaît les outils', () => {
    expect(toolKindOf('Bash')).toBe('bash')
    expect(toolKindOf('Read')).toBe('read')
    expect(toolKindOf('Write')).toBe('edit')
    expect(toolKindOf('Glob')).toBe('grep')
    expect(toolKindOf('mcp__tily__tily_layout')).toBe('mcp')
    expect(toolKindOf('Task')).toBeNull()
    expect(toolKindOf(undefined)).toBeNull()
  })

  it('grossit avec le contexte', () => {
    expect(contextScale(0)).toBeCloseTo(0.33)
    expect(contextScale(1)).toBeCloseTo(0.75)
    expect(contextScale(2)).toBeCloseTo(0.75)
    expect(contextScale(0.5)).toBeGreaterThan(contextScale(0.2))
    expect(contextScale(null)).toBeCloseTo(0.5)
  })

  it('garde tous les carrés dans la grille', () => {
    const states = ['idle', 'working', 'waiting', 'done', 'error', 'interrupted'] as const
    const outOfGrid: string[] = []
    for (const state of states) {
      for (const tool of ['bash', 'read', 'edit', 'grep', 'mcp'] as const) {
        for (let tick = 0; tick < 48; tick++) {
          for (const age of [1.3, 3, 10]) {
            for (const rect of buildFrame(input({ state, tool, tick, age }))) {
              const inside = rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= GRID_WIDTH && rect.y + rect.height <= GRID_HEIGHT
              if (!inside) outOfGrid.push(`${state}/${tool}/${tick}/${age}`)
            }
          }
        }
      }
    }
    expect(outOfGrid).toEqual([])
  })

  it('affiche l’accessoire seulement quand l’agent travaille avec un outil', () => {
    const count = (patch: Partial<FrameInput>) => buildFrame(input(patch)).length
    expect(count({ state: 'working', tool: 'bash' })).toBeGreaterThan(count({ state: 'working', tool: null }))
    expect(count({ state: 'waiting', tool: 'bash' })).toBe(count({ state: 'waiting', tool: null }))
  })

  it('affiche une bulle en attente, en erreur et interrompu', () => {
    const bubble = (state: FrameInput['state'], age = 10) => buildFrame(input({ state, age })).some((rect) => rect.width === 9 && rect.height === 11)
    expect(bubble('waiting')).toBe(true)
    expect(bubble('error')).toBe(true)
    expect(bubble('interrupted')).toBe(true)
    expect(bubble('working')).toBe(false)
    expect(bubble('idle')).toBe(false)
  })

  it('affiche la bulle de fin seulement juste après la fin', () => {
    const bubble = (age: number) => buildFrame(input({ state: 'done', age })).some((rect) => rect.width === 9 && rect.height === 11)
    expect(bubble(0.5)).toBe(false)
    expect(bubble(2)).toBe(true)
    expect(bubble(10)).toBe(false)
  })

  it('désature le corps interrompu et rougit le corps en erreur', () => {
    expect(colorsOf({ state: 'interrupted' })).toContain('hsl(212 8% 22%)')
    expect(colorsOf({ state: 'error' })).toContain('hsl(4 70% 22%)')
  })

  it('fige les clignements et les éclats sans animation', () => {
    const still = (tick: number) => buildFrame(input({ state: 'idle', tick, animated: false })).length
    expect(still(23)).toBe(still(0))
    const sparkles = (animated: boolean) => buildFrame(input({ state: 'done', age: 0.5, animated })).length
    expect(sparkles(true)).toBeGreaterThan(sparkles(false))
  })
})
