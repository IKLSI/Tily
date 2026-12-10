const CODE = 'text-tily-mark-moved'
const CONFIG = 'text-tily-mark-modified'
const DOC = 'text-tily-lane-6'
const MEDIA = 'text-tily-lane-3'
const NEUTRAL = 'text-tily-muted'

const TONES: Record<string, string> = {
  ts: CODE, tsx: CODE, js: CODE, jsx: CODE, mjs: CODE, cjs: CODE, cs: CODE, swift: CODE, py: CODE, go: CODE, rs: CODE, java: CODE, kt: CODE, rb: CODE, sh: CODE, zsh: CODE, css: CODE, html: CODE,
  json: CONFIG, yml: CONFIG, yaml: CONFIG, toml: CONFIG, xml: CONFIG, csproj: CONFIG, slnx: CONFIG, props: CONFIG, env: CONFIG, ini: CONFIG, lock: CONFIG,
  md: DOC, markdown: DOC, txt: DOC,
  png: MEDIA, jpg: MEDIA, jpeg: MEDIA, gif: MEDIA, svg: MEDIA, webp: MEDIA, ico: MEDIA, pdf: MEDIA,
}

export const fileIconTone = (name: string): string => {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? (TONES[name.slice(dot + 1).toLowerCase()] ?? NEUTRAL) : NEUTRAL
}
