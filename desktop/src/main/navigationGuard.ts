import type { WebContents } from 'electron'

const ALLOWED_FRAME_URLS = ['about:blank', 'about:srcdoc']
const PREVIEW_SETTLE_MS = 1000
const FOLLOW_INTERVAL_MS = 1000

const parseUrl = (url: string): URL | null => {
  try {
    return new URL(url)
  } catch {
    return null
  }
}

const documentOf = (url: string): string | null => {
  const parsed = parseUrl(url)
  return parsed ? `${parsed.protocol}//${parsed.host}${parsed.pathname}` : null
}

const originOf = (url: string): string | null => {
  const parsed = parseUrl(url)
  return parsed ? `${parsed.protocol}//${parsed.host}` : null
}

export class NavigationGuard {
  private previewDocument: string | null = null
  private previewSince = 0
  private lastFollow = 0
  private readonly startOrigin: string | null

  constructor(
    start: string,
    private readonly followFromPreview: (url: string) => void,
  ) {
    this.startOrigin = originOf(start)
  }

  rememberPreview(url: string | null | undefined): void {
    this.previewDocument = url ? documentOf(url) : null
    this.previewSince = Date.now()
  }

  private followIfDeliberate(url: string): void {
    const now = Date.now()
    if (now - this.previewSince < PREVIEW_SETTLE_MS || now - this.lastFollow < FOLLOW_INTERVAL_MS) {
      return
    }
    this.lastFollow = now
    this.followFromPreview(url)
  }

  attach(contents: WebContents): void {
    contents.on('will-navigate', (event, url) => {
      if (originOf(url) !== this.startOrigin) {
        event.preventDefault()
      }
    })
    contents.on('will-frame-navigate', (event) => {
      if (event.isMainFrame || ALLOWED_FRAME_URLS.includes(event.url)) {
        return
      }

      if (this.previewDocument === null || documentOf(event.url) !== this.previewDocument) {
        event.preventDefault()
        if (this.previewDocument !== null) {
          this.followIfDeliberate(event.url)
        }
      }
    })
    contents.setWindowOpenHandler(({ url }) => {
      if (this.previewDocument !== null) {
        this.followIfDeliberate(url)
      }

      return { action: 'deny' }
    })
  }
}
