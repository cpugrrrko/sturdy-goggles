import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"

export const GOAL = 5

const KEY = "water_log_v1"

const pad = (n: number) => (n < 10 ? "0" + n : "" + n)
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayKey = () => keyOf(new Date())

export function daysAgoKey(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return keyOf(d)
}

export function loadLog(): Record<string, number> {
  try {
    return (Storage.get<Record<string, number>>(KEY) as Record<string, number>) || {}
  } catch (e) {
    return {}
  }
}

function saveLog(log: Record<string, number>) {
  const keep: Record<string, number> = {}
  for (let i = 0; i < 30; i++) {
    const k = daysAgoKey(i)
    if (log[k] !== undefined) keep[k] = log[k]
  }
  Storage.set(KEY, keep)
}

export function cupsOn(log: Record<string, number>, k: string): number {
  return log[k] || 0
}

export function streak(log: Record<string, number>): number {
  let n = 0
  let i = cupsOn(log, todayKey()) >= GOAL ? 0 : 1
  while (cupsOn(log, daysAgoKey(i)) >= GOAL) {
    n++
    i++
  }
  return n
}

export const TapDropIntent = AppIntentManager.register({
  name: "WaterTapDropIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async (arg: string) => {
    const [day, idxStr, wasStr] = arg.split("|")
    const idx = Number(idxStr)
    const was = Number(wasStr)
    const log = loadLog()
    const today = todayKey()
    const base = day === today ? was : cupsOn(log, today)
    const next = idx === base ? idx - 1 : idx
    log[today] = Math.max(0, next)
    saveLog(log)
    Widget.reloadAll()
  },
})

export const ExtraCupIntent = AppIntentManager.register({
  name: "WaterExtraCupIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async (arg: string) => {
    const [day, wasStr] = arg.split("|")
    const log = loadLog()
    const today = todayKey()
    const base = day === today ? Number(wasStr) : cupsOn(log, today)
    log[today] = base + 1
    saveLog(log)
    Widget.reloadAll()
  },
})
