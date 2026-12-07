import type { IBuffer } from '@xterm/xterm'
import { describe, expect, it } from 'vitest'
import { textBetweenRows } from './terminalText'

interface Row {
  text: string
  isWrapped: boolean
}

const COLUMNS = 6

const bufferOf = (rows: Row[]): IBuffer =>
  ({
    length: rows.length,
    getLine: (index: number) => {
      const row = rows[index]
      return row && { isWrapped: row.isWrapped, translateToString: (trimRight?: boolean) => (trimRight ? row.text.trimEnd() : row.text.padEnd(COLUMNS)) }
    },
  }) as unknown as IBuffer

describe('textBetweenRows', () => {
  it('garde l’espace sur lequel tombe le repli d’une ligne', () => {
    const buffer = bufferOf([
      { text: 'hello ', isWrapped: false },
      { text: 'world', isWrapped: true },
      { text: 'fin', isWrapped: false },
    ])

    expect(textBetweenRows(buffer, 0, 3)).toBe('hello world\nfin')
  })

  it('exclut la ligne de fin et retire les espaces en fin de ligne logique', () => {
    const buffer = bufferOf([
      { text: 'a   ', isWrapped: false },
      { text: 'invite', isWrapped: false },
    ])

    expect(textBetweenRows(buffer, 0, 1)).toBe('a')
  })

  it('rend un texte vide sans ligne entre les bornes', () => {
    const buffer = bufferOf([{ text: 'invite', isWrapped: false }])

    expect(textBetweenRows(buffer, 0, 0)).toBe('')
  })
})
