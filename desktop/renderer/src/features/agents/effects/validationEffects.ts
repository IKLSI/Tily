import { AttentionKind } from '../../../bridge/messages'
import { EASE_OUT, easedFrames, removeWhenDone, spawnOverlay } from './effectKit'

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'
const RING_MS = 1900
const PILL_MS = 2800
const RING_LENGTH = 240
const TICK_LENGTH = 60
const PILL_ICON_LENGTH = 30

const PILL_ICONS: Record<AttentionKind, string[]> = {
  [AttentionKind.Done]: ['M3.5 8.5l3 3 6-7'],
  [AttentionKind.Waiting]: ['M8 4.5V8l2.2 1.4'],
}

const svgOf = (size: number, viewBox: number): SVGSVGElement => {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('viewBox', `0 0 ${viewBox} ${viewBox}`)
  svg.style.fill = 'none'
  return svg
}

const strokeOf = (element: SVGElement, color: string, width: number, length: number): void => {
  element.style.stroke = color
  element.style.strokeWidth = String(width)
  element.style.strokeLinecap = 'round'
  element.style.strokeLinejoin = 'round'
  element.style.strokeDasharray = String(length)
  element.style.strokeDashoffset = String(length)
}

const drawStroke = (element: SVGElement, length: number, duration: number, delay: number): void => {
  element.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], { duration, delay, fill: 'forwards', easing: 'ease-out' })
}

export const playRing = (color: string, _label: string, kind: AttentionKind): void => {
  const veil = spawnOverlay('div', { position: 'absolute', inset: '0', background: 'color-mix(in srgb, var(--color-tily-terminal) 35%, transparent)', backdropFilter: 'blur(3px)' })
  removeWhenDone(veil, veil.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: RING_MS }))
  const holder = spawnOverlay('div', { position: 'absolute', left: '50%', top: '50%', width: '92px', height: '92px', margin: '-46px 0 0 -46px' })
  const svg = svgOf(92, 92)
  const circle = document.createElementNS(SVG_NAMESPACE, 'circle')
  circle.setAttribute('cx', '46')
  circle.setAttribute('cy', '46')
  circle.setAttribute('r', '38')
  strokeOf(circle, color, 2.5, RING_LENGTH)
  const mark = document.createElementNS(SVG_NAMESPACE, 'path')
  mark.setAttribute('d', kind === AttentionKind.Done ? 'M30 47l11 11 22-24' : 'M46 28v19l11 7')
  strokeOf(mark, color, 3.5, TICK_LENGTH)
  svg.append(circle, mark)
  holder.append(svg)
  drawStroke(circle, RING_LENGTH, 700, 0)
  drawStroke(mark, TICK_LENGTH, 420, 550)
  const frames = [
    { opacity: 0, transform: 'scale(0.85)' },
    { opacity: 1, transform: 'scale(1)', offset: 0.2, easing: EASE_OUT },
    { opacity: 1, transform: 'scale(1)', offset: 0.72 },
    { opacity: 0, transform: 'scale(1.04)' },
  ]
  removeWhenDone(holder, holder.animate(frames, { duration: RING_MS }))
}

export const playPill = (color: string, label: string, kind: AttentionKind): void => {
  const pill = spawnOverlay('div', {
    position: 'absolute',
    top: '12px',
    left: '50%',
    display: 'flex',
    alignItems: 'center',
    gap: '9px',
    padding: '8px 16px 8px 12px',
    borderRadius: '999px',
    background: 'color-mix(in srgb, var(--color-tily-panel) 82%, transparent)',
    backdropFilter: 'blur(18px) saturate(1.4)',
    border: '1px solid color-mix(in srgb, var(--color-tily-ink) 8%, transparent)',
    boxShadow: `0 10px 30px rgba(0, 0, 0, 0.45), 0 0 0 1px color-mix(in srgb, ${color} 25%, transparent), 0 0 24px color-mix(in srgb, ${color} 18%, transparent)`,
    color: 'var(--color-tily-ink)',
    font: '500 13px var(--font-sans)',
    whiteSpace: 'nowrap',
  })
  const svg = svgOf(16, 16)
  PILL_ICONS[kind].forEach((d) => {
    const path = document.createElementNS(SVG_NAMESPACE, 'path')
    path.setAttribute('d', d)
    strokeOf(path, color, 2, PILL_ICON_LENGTH)
    svg.append(path)
    drawStroke(path, PILL_ICON_LENGTH, 500, 300)
  })
  if (kind === AttentionKind.Waiting) {
    const dial = document.createElementNS(SVG_NAMESPACE, 'circle')
    dial.setAttribute('cx', '8')
    dial.setAttribute('cy', '8')
    dial.setAttribute('r', '6')
    strokeOf(dial, color, 1.6, PILL_ICON_LENGTH * 2)
    svg.append(dial)
    drawStroke(dial, PILL_ICON_LENGTH * 2, 500, 300)
  }
  const text = document.createElement('span')
  text.textContent = label.charAt(0) + label.slice(1).toLowerCase()
  pill.append(svg, text)
  const frames = easedFrames([
    { transform: 'translate(-50%, -70px) scale(0.9)', opacity: 0 },
    { transform: 'translate(-50%, 0) scale(1)', opacity: 1, offset: 0.18 },
    { transform: 'translate(-50%, 0) scale(1)', opacity: 1, offset: 0.82 },
    { transform: 'translate(-50%, -60px) scale(0.95)', opacity: 0 },
  ])
  removeWhenDone(pill, pill.animate(frames, { duration: PILL_MS }))
}
