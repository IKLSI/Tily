import { bridge } from '../../bridge/bridge'
import { BLANK_PAGE, BrowserViewport } from '../../model/browser'
import { allPanes, isBrowserPane, type Session } from '../../model/session'
import { useBrowserStore } from './browserStore'
import { useHostStore } from '../../stores/hostStore'
import { useSessionStore } from '../../stores/sessionStore'
import { currentPane, currentTab } from '../../stores/sessionSelectors'
import { useUiStore } from '../../stores/uiStore'
import { requestBrowser } from './browserRequests'

const BODY_SELECTOR = '[data-browser-body]'
const MODAL_SELECTOR = '[role="menu"], [role="dialog"], [role="alertdialog"]'
const FLOATING_SELECTOR = '[role="tooltip"]'
const SAMPLES_PER_SIDE = 4
const SNAPSHOT_RELEASE_MS = 150
const IDLE_FRAME_MS = 250
const COVERAGE_SETTLE_MS = 500
const TERMINAL_SELECTOR = '.xterm'
const COVERAGE_EVENTS = ['pointermove', 'scroll', 'focusin', 'resize']
const COVERAGE_LISTENER = { capture: true, passive: true }

interface BrowserSlot {
  covered: boolean
  hidden: boolean
  generation: number
  sent: string
  layout: string
}

interface Snapshot {
  image: string
}

const slots = new Map<string, BrowserSlot>()
let coverageDirtyUntil = 0
let modalOpen = false

const hasBrowserPane = (session: Session | null): boolean => (session ? allPanes(session).some(isBrowserPane) : false)

const intersects = (a: DOMRect, b: DOMRect): boolean => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

const sampledCover = (body: Element, rect: DOMRect): boolean => {
  for (let column = 0; column < SAMPLES_PER_SIDE; column++) {
    for (let row = 0; row < SAMPLES_PER_SIDE; row++) {
      const top = document.elementFromPoint(rect.left + (rect.width * (column + 0.5)) / SAMPLES_PER_SIDE, rect.top + (rect.height * (row + 0.5)) / SAMPLES_PER_SIDE)
      if (top && !body.contains(top)) {
        return true
      }
    }
  }
  return false
}

const isCovered = (body: Element, rect: DOMRect, frozen: boolean): boolean =>
  frozen || Array.from(document.querySelectorAll(FLOATING_SELECTOR)).some((element) => intersects(element.getBoundingClientRect(), rect)) || sampledCover(body, rect)

const markCoverageDirty = (): void => {
  coverageDirtyUntil = performance.now() + COVERAGE_SETTLE_MS
}

const outsideTerminal = (record: MutationRecord): boolean => {
  const element = record.target instanceof Element ? record.target : record.target.parentElement
  return !element?.closest(TERMINAL_SELECTOR)
}

const watchCoverage = (): (() => void) => {
  markCoverageDirty()
  const observer = new MutationObserver((records) => {
    if (records.some(outsideTerminal)) {
      markCoverageDirty()
    }
  })
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, characterData: true })
  COVERAGE_EVENTS.forEach((type) => window.addEventListener(type, markCoverageDirty, COVERAGE_LISTENER))
  return () => {
    observer.disconnect()
    COVERAGE_EVENTS.forEach((type) => window.removeEventListener(type, markCoverageDirty, COVERAGE_LISTENER))
  }
}

const attach = (paneId: string): void => {
  const pane = currentPane(paneId)
  bridge.send({ type: 'browser.attach', pane: paneId, url: pane?.url ?? BLANK_PAGE, viewport: pane?.viewport ?? BrowserViewport.Desktop, isolated: pane?.owner !== undefined })
}

const slotOf = (paneId: string): BrowserSlot => {
  const existing = slots.get(paneId)
  if (existing) {
    return existing
  }
  const slot: BrowserSlot = { covered: false, hidden: false, generation: 0, sent: '', layout: '' }
  slots.set(paneId, slot)
  attach(paneId)
  return slot
}

const sendBounds = (paneId: string, slot: BrowserSlot, rect: DOMRect | null, visible: boolean): void => {
  const x = Math.round(rect?.left ?? 0)
  const y = Math.round(rect?.top ?? 0)
  const width = Math.round(rect?.width ?? 0)
  const height = Math.round(rect?.height ?? 0)
  const key = visible ? `${x},${y},${width},${height}` : 'hidden'
  if (key !== slot.sent) {
    slot.sent = key
    bridge.send({ type: 'browser.bounds', pane: paneId, x, y, width, height, visible })
  }
}

const cover = (paneId: string, slot: BrowserSlot): void => {
  slot.covered = true
  const generation = ++slot.generation
  requestBrowser<Snapshot>({ type: 'browser.snapshot', pane: paneId })
    .then(({ image }) => {
      if (slot.covered && slot.generation === generation) {
        if (image) {
          useBrowserStore.getState().setSnapshot(paneId, image)
        } else {
          slot.hidden = true
        }
      }
    })
    .catch(() => {
      if (slot.covered && slot.generation === generation) {
        slot.hidden = true
      }
    })
}

const uncover = (paneId: string, slot: BrowserSlot): void => {
  slot.covered = false
  slot.hidden = false
  const generation = ++slot.generation
  setTimeout(() => {
    if (!slot.covered && slot.generation === generation) {
      useBrowserStore.getState().clearSnapshot(paneId)
    }
  }, SNAPSHOT_RELEASE_MS)
}

const frame = (): boolean => {
  const domChanged = performance.now() < coverageDirtyUntil
  if (domChanged) {
    modalOpen = document.querySelector(MODAL_SELECTOR) !== null
  }
  const { draggingTabId, draggingPaneId } = useUiStore.getState()
  const frozen = modalOpen || draggingTabId !== null || draggingPaneId !== null
  const seen = new Set<string>()
  let anyDisplayed = false
  for (const body of document.querySelectorAll<HTMLElement>(BODY_SELECTOR)) {
    const paneId = body.dataset.browserBody
    if (!paneId) {
      continue
    }
    seen.add(paneId)
    const slot = slotOf(paneId)
    const rect = body.getBoundingClientRect()
    const displayed = rect.width > 0 && rect.height > 0
    anyDisplayed ||= displayed
    const layout = `${frozen},${rect.left},${rect.top},${rect.width},${rect.height}`
    if (domChanged || layout !== slot.layout) {
      slot.layout = layout
      const covered = displayed && isCovered(body, rect, frozen)
      if (covered && !slot.covered) {
        cover(paneId, slot)
      } else if (!covered && slot.covered) {
        uncover(paneId, slot)
      }
    }
    sendBounds(paneId, slot, rect, displayed && !slot.hidden)
  }
  for (const [paneId, slot] of slots) {
    if (!seen.has(paneId)) {
      sendBounds(paneId, slot, null, false)
    }
  }
  return anyDisplayed
}

export const snapshotShown = (paneId: string): void => {
  const slot = slots.get(paneId)
  if (slot?.covered) {
    slot.hidden = true
  }
}

export const isBrowserStarted = (paneId: string): boolean => slots.has(paneId)

export const focusBrowser = (paneId: string): void => {
  if (slots.has(paneId)) {
    bridge.send({ type: 'browser.focus', pane: paneId })
  }
}

const activeBrowserPaneId = (): string | undefined => {
  const paneId = currentTab()?.active
  return paneId && slots.has(paneId) ? paneId : undefined
}

export const restoreBrowserFocus = (): void => {
  requestAnimationFrame(() => {
    const paneId = activeBrowserPaneId()
    const idle = !document.activeElement || document.activeElement === document.body
    if (paneId && idle && !useHostStore.getState().leaderActive && document.querySelector(MODAL_SELECTOR) === null) {
      focusBrowser(paneId)
    }
  })
}

export const disposeMissingBrowsers = (livePaneIds: Set<string>): void => {
  for (const paneId of slots.keys()) {
    if (!livePaneIds.has(paneId)) {
      slots.delete(paneId)
      bridge.send({ type: 'browser.close', pane: paneId })
      useBrowserStore.getState().forget(paneId)
    }
  }
}

export const startBrowserLayer = (): (() => void) => {
  let handle = 0
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  let browsers = false
  let stopCoverageWatch: (() => void) | undefined
  const schedule = (displayed: boolean) => {
    if (!browsers && slots.size === 0) {
      handle = 0
    } else if (displayed) {
      handle = requestAnimationFrame(loop)
    } else {
      idleTimer = setTimeout(wake, IDLE_FRAME_MS)
    }
  }
  const loop = () => {
    handle = 0
    schedule(frame())
  }
  const wake = () => {
    clearTimeout(idleTimer)
    idleTimer = undefined
    if (handle === 0) {
      handle = requestAnimationFrame(loop)
    }
  }
  const follow = (session: Session | null) => {
    browsers = hasBrowserPane(session)
    if (browsers) {
      stopCoverageWatch ??= watchCoverage()
      wake()
    } else {
      stopCoverageWatch?.()
      stopCoverageWatch = undefined
    }
  }
  follow(useSessionStore.getState().session)
  const stopSession = useSessionStore.subscribe((state, previous) => {
    if (state.session !== previous.session) {
      follow(state.session)
    }
  })
  const stopLeader = useHostStore.subscribe((state, previous) => {
    if (previous.leaderActive && !state.leaderActive) {
      restoreBrowserFocus()
    }
  })
  return () => {
    cancelAnimationFrame(handle)
    clearTimeout(idleTimer)
    stopCoverageWatch?.()
    stopSession()
    stopLeader()
  }
}
