export const moreResultsLabel = (hidden: number): string => (hidden === 1 ? '1 autre résultat' : `${hidden} autres résultats`)

export const wrapIndex = (index: number, length: number): number => (index + length) % length
