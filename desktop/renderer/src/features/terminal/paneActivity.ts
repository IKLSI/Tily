import { bridge } from '../../bridge/bridge'
import type { PaneActivity } from '../../bridge/messages'
import { awaitReply, dispatchReply } from '../../bridge/requestListeners'

const ANSWER_TIMEOUT_MS = 3000
const ACTIVITY_RESULT = 'terminal.activityResult'
const NO_ACTIVITY_ANSWER = 'Tily n’a pas obtenu l’activité des terminaux à temps.'

interface ActivityAnswer {
  panes: PaneActivity[]
}

export const queryActivityOrTimeout = (paneIds: string[]): Promise<PaneActivity[] | null> => {
  if (paneIds.length === 0 || !bridge.available) {
    return Promise.resolve([])
  }
  return awaitReply<ActivityAnswer>((request) => bridge.send({ type: 'terminal.activity', panes: paneIds, request }), {
    type: ACTIVITY_RESULT,
    timeoutMs: ANSWER_TIMEOUT_MS,
    timeoutError: NO_ACTIVITY_ANSWER,
  }).then(
    ({ panes }) => panes,
    () => null,
  )
}

export const queryActivity = async (paneIds: string[]): Promise<PaneActivity[]> => (await queryActivityOrTimeout(paneIds)) ?? []

export const receiveQueriedActivity = (request: number | undefined, panes: PaneActivity[]): void => {
  dispatchReply(ACTIVITY_RESULT, request, { panes })
}
