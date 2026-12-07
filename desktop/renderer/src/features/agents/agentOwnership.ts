import { type Session, findHolderOfPane } from '../../model/session'

export const OWNER_LABEL = 'créé par Claude'

const ownerLocation = (session: Session | null, owner: string): string | undefined => {
  const holder = session ? findHolderOfPane(session, owner) : undefined
  return holder ? `${holder.workspace.name} › ${holder.tab.name}` : undefined
}

export const ownerTip = (session: Session | null, owner: string): string => {
  const location = ownerLocation(session, owner)
  return location
    ? `Créé par Claude Code depuis « ${location} »`
    : 'Créé par Claude Code depuis un pane aujourd’hui fermé'
}
