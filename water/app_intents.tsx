import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"

const GOAL_KEY = "water_goal"
export const GOAL_MIN = 1
export const GOAL_MAX = 12

export function getGoal(): number {
  try {
    const g = Storage.get<number>(GOAL_KEY) as number
    if (g && g >= GOAL_MIN && g <= GOAL_MAX) return g
  } catch (e) {}
  return 5
}

export function setGoal(g: number) {
  Storage.set(GOAL_KEY, Math.min(GOAL_MAX, Math.max(GOAL_MIN, Math.round(g))))
}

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
  const goal = getGoal()
  let i = cupsOn(log, todayKey()) >= goal ? 0 : 1
  while (cupsOn(log, daysAgoKey(i)) >= goal) {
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
