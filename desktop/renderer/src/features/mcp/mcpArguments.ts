export type McpArguments = Record<string, unknown>

export const argumentsOf = (value: unknown): McpArguments => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as McpArguments) : {})

export const textArgument = (values: McpArguments, name: string): string | undefined => {
  const value = values[name]
  return typeof value === 'string' && value !== '' ? value : undefined
}

const INVISIBLE_CHARACTER = /[\p{Cc}\p{Cf}]/u

export const commandArgument = (values: McpArguments): string | undefined => {
  const command = textArgument(values, 'command')
  if (command !== undefined && INVISIBLE_CHARACTER.test(command)) {
    throw new Error('La commande contient un caractère de contrôle ou invisible (saut de ligne, retour arrière, échappement, caractère bidirectionnel…) : envoyez une seule ligne de texte visible.')
  }
  return command
}

export const numberArgument = (values: McpArguments, name: string): number | undefined => {
  const value = values[name]
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : undefined
}

export const flagArgument = (values: McpArguments, name: string): boolean => values[name] === true
