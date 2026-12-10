import { ClipboardAddon } from '@xterm/addon-clipboard'
import { Terminal } from '@xterm/xterm'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WriteOnlyClipboardProvider } from './writeOnlyClipboard'

const CLIPBOARD_QUERY = '\x1b]52;c;?\x07'
const SECRET = 'jeton-secret'

const clipboard = { readText: vi.fn(), writeText: vi.fn() }

const terminalWithClipboard = (): Terminal => {
  const terminal = new Terminal({ allowProposedApi: true })
  terminal.loadAddon(new ClipboardAddon(undefined, new WriteOnlyClipboardProvider()))
  return terminal
}

const writeAndFlush = (terminal: Terminal, data: string): Promise<void> =>
  new Promise((resolve) => {
    terminal.write(data, resolve)
  })

describe('WriteOnlyClipboardProvider', () => {
  beforeEach(() => {
    clipboard.readText.mockReset().mockResolvedValue(SECRET)
    clipboard.writeText.mockReset().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('ne lit jamais le presse-papiers quand un programme le demande par OSC 52', async () => {
    const terminal = terminalWithClipboard()
    const replies: string[] = []
    terminal.onData((data) => replies.push(data))

    await writeAndFlush(terminal, CLIPBOARD_QUERY)

    expect(clipboard.readText).not.toHaveBeenCalled()
    expect(replies.join('')).not.toContain(btoa(SECRET))
    terminal.dispose()
  })

  it('copie dans le presse-papiers le texte envoyé par OSC 52', async () => {
    const terminal = terminalWithClipboard()

    await writeAndFlush(terminal, `\x1b]52;c;${btoa(SECRET)}\x07`)

    expect(clipboard.writeText).toHaveBeenCalledWith(SECRET)
    terminal.dispose()
  })
})
