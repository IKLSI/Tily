import { BrowserClipboardProvider } from '@xterm/addon-clipboard'

const UNREADABLE_CLIPBOARD = ''

export class WriteOnlyClipboardProvider extends BrowserClipboardProvider {
  public override readText(): Promise<string> {
    return Promise.resolve(UNREADABLE_CLIPBOARD)
  }
}
