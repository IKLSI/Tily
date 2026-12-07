import { StatusLevel, useHostStore } from './hostStore'

const COPY_FAILED = 'Copie dans le presse-papiers impossible.'

export const copyToClipboard = (text: string, done: string): void => {
  void navigator.clipboard
    .writeText(text)
    .then(() => useHostStore.getState().setStatus(done))
    .catch(() => useHostStore.getState().setStatus(COPY_FAILED, StatusLevel.Error))
}
