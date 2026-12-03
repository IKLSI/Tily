import { app } from 'electron'

const SAMPLE_INTERVAL_MS = 2_000
const KILOBYTES_PER_MEGABYTE = 1024

interface ElectronUsage {
  id: number
  name: string
  depth: number
  category: string
  cpu: number
  ram: number
}

const round = (value: number): number => Math.round(value * 10) / 10

export class ElectronActivity {
  private timer: NodeJS.Timeout | null = null

  constructor(
    private readonly interfacePid: () => number,
    private readonly browserPagePids: () => number[],
    private readonly emit: (json: string) => void,
  ) {}

  watch(active: boolean): void {
    if (!active) {
      this.stop()
      return
    }

    if (!this.timer) {
      this.sample()
      this.timer = setInterval(() => this.sample(), SAMPLE_INTERVAL_MS)
    }
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }

  private sample(): void {
    const interfacePid = this.interfacePid()
    const pagePids = new Set(this.browserPagePids())
    const processes: ElectronUsage[] = app.getAppMetrics().map((metric) => ({
      id: metric.pid,
      name: metric.name ?? metric.type,
      depth: 0,
      category: metric.type === 'Browser' ? 'app' : metric.pid === interfacePid ? 'interface' : pagePids.has(metric.pid) ? 'pages' : 'other',
      cpu: round(metric.cpu.percentCPUUsage),
      ram: round(metric.memory.workingSetSize / KILOBYTES_PER_MEGABYTE),
    }))
    this.emit(JSON.stringify({ type: 'activity.electron', processes }))
  }
}
