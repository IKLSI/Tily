const DETACHED_PARAMETER = 'detached'

export const isDetachedWindow = (): boolean => new URLSearchParams(window.location.search).get(DETACHED_PARAMETER) === '1'
