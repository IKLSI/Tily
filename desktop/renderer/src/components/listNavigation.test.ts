import { describe, expect, it } from 'vitest'
import { listTarget } from './listNavigation'

const items = ['a', 'b', 'c']

describe('listTarget', () => {
  it('descend et monte en restant dans la liste', () => {
    expect(listTarget('ArrowDown', items, 0)).toBe('b')
    expect(listTarget('ArrowDown', items, 2)).toBe('c')
    expect(listTarget('ArrowUp', items, 0)).toBe('a')
    expect(listTarget('ArrowUp', items, 2)).toBe('b')
  })

  it('part du premier élément quand rien n’est sélectionné', () => {
    expect(listTarget('ArrowDown', items, -1)).toBe('a')
  })

  it('va au début et à la fin', () => {
    expect(listTarget('Home', items, 1)).toBe('a')
    expect(listTarget('End', items, 0)).toBe('c')
  })

  it('rend null pour une autre touche', () => {
    expect(listTarget('Enter', items, 0)).toBeNull()
  })
})
