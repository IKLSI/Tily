import { describe, expect, it } from 'vitest'
import type { GeneratedHostMessage } from './generated/hostMessages'
import type { HostToWebMessage } from './messages'

type Loose<T> = T extends string
  ? string
  : T extends number | boolean | null | undefined
    ? T
    : T extends readonly (infer Element)[]
      ? Loose<Element>[]
      : T extends object
        ? { [Key in keyof T]: Loose<T[Key]> }
        : T

type ElectronOnlyType = `host.${string}`

type SessionTreeTypedAsUnion = 'session'

type ShortcutsNullableForPersistence = 'shortcuts' | 'shortcutDefaults'

type WithoutLooseCSharpModels<Message> = Message extends { type: 'app.hello' }
  ? Omit<Message, SessionTreeTypedAsUnion | ShortcutsNullableForPersistence>
  : Message extends { type: 'settings.result' | 'settings.imported'; settings: infer Settings }
    ? Omit<Message, 'settings' | ShortcutsNullableForPersistence> & { settings: Omit<Settings, ShortcutsNullableForPersistence> }
    : Message

type CheckedType = Exclude<GeneratedHostMessage['type'], ElectronOnlyType>

type Generated<Type extends CheckedType> = WithoutLooseCSharpModels<Extract<GeneratedHostMessage, { type: Type }>>

type Expected<Type extends CheckedType> = Loose<WithoutLooseCSharpModels<Extract<HostToWebMessage, { type: Type }>>>

type MismatchedTypes = {
  [Type in CheckedType]: Generated<Type> extends Expected<Type> ? never : Type
}[CheckedType]

const messagesRejectedByHostToWebMessage: Record<MismatchedTypes, true> = {}

describe('contrat des messages de l’hôte', () => {
  it('accepte chaque message généré depuis les records C#', () => {
    expect(Object.keys(messagesRejectedByHostToWebMessage)).toEqual([])
  })
})
