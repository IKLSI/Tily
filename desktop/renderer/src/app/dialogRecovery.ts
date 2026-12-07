import { StatusLevel, useHostStore } from '../stores/hostStore'
import { closeModalDialogs } from './modalState'

const DIALOG_ERROR_STATUS = 'Le dialogue a rencontré une erreur et a été fermé.'

export const recoverFromDialogError = (): void => {
  closeModalDialogs()
  useHostStore.getState().setStatus(DIALOG_ERROR_STATUS, StatusLevel.Error)
}
