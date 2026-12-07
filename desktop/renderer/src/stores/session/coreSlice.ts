import { mutateSession } from './helpers'
import type { SessionSlice, CoreSlice } from './types'

export const createCoreSlice: SessionSlice<CoreSlice> = (set) => ({
  session: null,

  load: (session) => set({ session }),

  change: (mutate) => set((state) => ({ session: mutateSession(state.session, mutate) })),
})
