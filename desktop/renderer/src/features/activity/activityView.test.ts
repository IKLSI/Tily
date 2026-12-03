import { describe, expect, it } from 'vitest'
import { ProcessCategory, type ProcessUsage } from '../../bridge/activityMessages'
import { byCategory, formatRam, formatUsage, ramShare, usageOf } from './activityView'

const process = (name: string, category: ProcessCategory, cpu: number, ram: number): ProcessUsage => ({ id: 1, name, depth: 0, category, cpu, ram })

describe('activityView', () => {
  it('sums cpu and ram and counts processes', () => {
    expect(usageOf([process('a', ProcessCategory.Terminal, 1.5, 10), process('b', ProcessCategory.Terminal, 2, 20)])).toEqual({ cpu: 3.5, ram: 30, count: 2 })
  })

  it('formats ram in Mo below 1 Go and in Go above', () => {
    expect(formatRam(512)).toBe('512 Mo')
    expect(formatRam(1536)).toBe('1.5 Go')
    expect(formatUsage({ cpu: 12.4, ram: 100 })).toBe('12 % · 100 Mo')
    expect(formatUsage({ cpu: 0.34, ram: 100 })).toBe('0,3 % · 100 Mo')
  })

  it('computes the ram share and tolerates an empty total', () => {
    expect(ramShare({ cpu: 0, ram: 25, count: 1 }, { cpu: 0, ram: 100, count: 2 })).toBe(25)
    expect(ramShare({ cpu: 0, ram: 0, count: 0 }, { cpu: 0, ram: 0, count: 0 })).toBe(0)
  })

  it('lists the heaviest names', () => {
    const lines = byCategory([process('claude', ProcessCategory.Claude, 1, 100), process('zsh', ProcessCategory.Claude, 0, 5), process('node', ProcessCategory.Mcp, 0, 50)], [ProcessCategory.Claude, ProcessCategory.Mcp])
    expect(lines.map((line) => line.category)).toEqual([ProcessCategory.Claude, ProcessCategory.Mcp])
    expect(lines[0]?.names.map((name) => name.name)).toEqual(['claude', 'zsh'])
    expect(lines[1]?.names).toEqual([])
  })
})
