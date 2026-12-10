import { app, Notification, session } from 'electron'
import fs from 'node:fs'
import path from 'node:path'

const FALLBACK_NAME = 'telechargement'

const uniquePath = (folder: string, fileName: string): string => {
  const safeName = path.basename(fileName) || FALLBACK_NAME
  const extension = path.extname(safeName)
  const stem = path.basename(safeName, extension)
  let candidate = path.join(folder, safeName)
  for (let index = 1; fs.existsSync(candidate); index += 1) {
    candidate = path.join(folder, `${stem} (${index})${extension}`)
  }

  return candidate
}

const notify = (title: string, body: string): void => {
  if (Notification.isSupported()) {
    new Notification({ title, body, silent: true }).show()
  }
}

export const manageDownloads = (partition: string, allowed: boolean): void => {
  session.fromPartition(partition).on('will-download', (_event, item) => {
    if (!allowed) {
      item.cancel()
      return
    }

    const target = uniquePath(app.getPath('downloads'), item.getFilename())
    item.setSavePath(target)
    item.once('done', (_doneEvent, state) => {
      if (state === 'completed') {
        notify('Téléchargement terminé', path.basename(target))
      } else if (state === 'interrupted') {
        notify('Téléchargement interrompu', path.basename(target))
      }
    })
  })
}
