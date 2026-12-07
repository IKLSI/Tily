import type { KeyboardEvent } from 'react'

const MENU_KEY = 'ContextMenu'
const SHIFTED_MENU_KEY = 'F10'

export const isMenuKey = (event: KeyboardEvent): boolean => (event.shiftKey && event.key === SHIFTED_MENU_KEY) || event.key === MENU_KEY
