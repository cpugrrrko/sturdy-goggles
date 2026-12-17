import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"

const DONE_KEY = "plan_widget_done_today"
type DoneEntry = { id: string; at: number }

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function doneTodayIds(): string[] {
  try {
    const list = (Storage.get<DoneEntry[]>(DONE_KEY) as DoneEntry[]) || []
    const t = startOfToday()
    return list.filter((e) => e.at >= t).map((e) => e.id)
  } catch (e) {
    return []
  }
}

export const ToggleReminderIntent = AppIntentManager.register({
  name: "PlanToggleReminderIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async (arg: string) => {
    const [id, wasDone] = arg.split("|")
    const r = await Reminder.get(id)
    if (!r) {
      Widget.reloadAll()
      return
    }
    let list: DoneEntry[] = []
    try {
      list = (Storage.get<DoneEntry[]>(DONE_KEY) as DoneEntry[]) || []
    } catch (e) {}
    const t = startOfToday()
    list = list.filter((e) => e.at >= t && e.id !== id)
    if (wasDone === "1") {
      r.isCompleted = false
    } else {
      r.isCompleted = true
      list.push({ id, at: Date.now() })
    }
    await r.save()
    Storage.set(DONE_KEY, list)
    Widget.reloadAll()
  },
})
