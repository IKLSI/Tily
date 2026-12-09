import { describe, expect, it } from 'vitest'
import { BRIDGE_MANIFEST } from '../../../src/main/bridgeManifest'
import type { GeneratedBridgeCommand, GeneratedBrowserCommand, GeneratedSessionSaveCommand, GeneratedTextSaveCommand } from './generated/webCommands'
import type { WebToHostMessage } from './messages'

type Loose<T> = 0 extends 1 & T
  ? T
  : T extends string
    ? string
    : T extends number | boolean | null | undefined
      ? T
      : T extends readonly (infer Element)[]
        ? Loose<Element>[]
        : T extends object
          ? { [Key in keyof T]: Loose<T[Key]> | (undefined extends T[Key] ? null : never) }
          : T

const SHELL_TYPES = ['window.hold', 'window.transfer', 'window.adopted', 'window.release', 'window.empty', 'dialog.pick', 'settings.export', 'settings.import', 'activity.watch'] as const

type ShellType = (typeof SHELL_TYPES)[number]

type SessionTreeTypedAsUnion = 'session'

type CheckedMessage = Exclude<WebToHostMessage, { type: ShellType }>

type CommandOf<Type extends string> = Type extends 'session.save'
  ? GeneratedSessionSaveCommand
  : Type extends 'text.save'
    ? GeneratedTextSaveCommand
    : Type extends `browser.${string}`
      ? GeneratedBrowserCommand
      : GeneratedBridgeCommand

type Fields<Message> = Omit<Message, 'type' | (Message extends { type: 'session.save' } ? SessionTreeTypedAsUnion : never)>

type Accepted<Message extends CheckedMessage> =
  Exclude<keyof Message, 'type' | keyof CommandOf<Message['type']>> extends never
    ? Fields<Message> extends Loose<Fields<CommandOf<Message['type']>>>
      ? true
      : false
    : false

type MismatchedTypes = {
  [Type in CheckedMessage['type']]: Accepted<Extract<CheckedMessage, { type: Type }>> extends true ? never : Type
}[CheckedMessage['type']]

const messagesRejectedByCSharpModels: Record<MismatchedTypes, true> = {}

describe('contrat des messages de l’interface', () => {
  it('trouve chaque champ envoyé par l’interface dans le modèle C# qui le lit', () => {
    expect(Object.keys(messagesRejectedByCSharpModels)).toEqual([])
  })

  it('exclut exactement les messages traités par le processus principal', () => {
    const shellTypes = BRIDGE_MANIFEST.filter((route) => route.owner === 'shell').map((route) => route.value)

    expect([...SHELL_TYPES].sort()).toEqual(shellTypes.sort())
  })
})
