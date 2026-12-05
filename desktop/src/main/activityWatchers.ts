export class ActivityWatchers {
  private readonly watchers = new Set<number>()

  constructor(
    private readonly sendTo: (watcherId: number, json: string) => void,
    private readonly onWatchChange: (active: boolean) => void,
  ) {}

  update(watcherId: number, active: boolean): void {
    if (active) {
      this.watchers.add(watcherId)
      this.onWatchChange(true)
      return
    }

    if (this.watchers.delete(watcherId) && this.watchers.size === 0) {
      this.onWatchChange(false)
    }
  }

  sendToWatchers(json: string): void {
    this.watchers.forEach((watcherId) => this.sendTo(watcherId, json))
  }

  clear(): void {
    this.watchers.clear()
  }
}
