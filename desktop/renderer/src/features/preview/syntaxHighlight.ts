import hljs from 'highlight.js/lib/common'

const MAX_HIGHLIGHTED_CHARS = 512 * 1024

export const highlightText = (content: string, language: string | undefined): string | null =>
  language && hljs.getLanguage(language) && content.length <= MAX_HIGHLIGHTED_CHARS ? hljs.highlight(content, { language }).value : null

export const isHighlightable = (language: string): boolean => hljs.getLanguage(language) !== undefined

export const highlightLine = (text: string, language: string): string => hljs.highlight(text, { language, ignoreIllegals: true }).value
