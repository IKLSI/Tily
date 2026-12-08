import { closeModalDialogs } from './modalState'

export const recoverFromDialogError = (): void => {
  closeModalDialogs()
}
