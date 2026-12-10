import { describe, expect, it } from 'vitest'
import { fileIconTone } from './fileIconTone'

describe('fileIconTone', () => {
  it('tints by extension, case-insensitively', () => {
    expect(fileIconTone('App.TSX')).toBe('text-tily-mark-moved')
    expect(fileIconTone('package.json')).toBe('text-tily-mark-modified')
    expect(fileIconTone('README.md')).toBe('text-tily-lane-6')
  })

  it('stays neutral for unknown or extensionless names', () => {
    expect(fileIconTone('LICENSE')).toBe('text-tily-muted')
    expect(fileIconTone('.gitignore')).toBe('text-tily-muted')
    expect(fileIconTone('a.zzz')).toBe('text-tily-muted')
  })
})
