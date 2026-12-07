const SEPARATOR = '/'
const TRAILING_SEPARATORS = /\/+$/

export const withoutTrailingSeparators = (path: string): string => path.replace(TRAILING_SEPARATORS, '')

export const folderKey = (path: string): string => withoutTrailingSeparators(path).toLowerCase()

export const isWithinFolder = (path: string, folder: string): boolean => {
  const candidate = folderKey(path)
  const root = folderKey(folder)
  return candidate === root || candidate.startsWith(`${root}${SEPARATOR}`)
}

export const sameFolder = (first: string, second: string): boolean => folderKey(first) === folderKey(second)
