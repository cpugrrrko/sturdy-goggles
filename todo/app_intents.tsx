import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"

const DONE_KEY = "todo_widget_done_today"

type DoneEntry = { id: string; at: number }

function readDone(): DoneEntry[] {
  try {
    return (Storage.get<DoneEntry[]>(DONE_KEY) as DoneEntry[]) || []
  } catch (e) {
    return []
  }
}

export const PAGE_KEY = "todo_widget_page"
export const PageIntent = AppIntentManager.register({
  name: "TodoPageIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async (delta: number) => {
    let page = 0
    try {
      page = (Storage.get<number>(PAGE_KEY) as number) || 0
    } catch (e) {}
    Storage.set(PAGE_KEY, Math.max(0, page + delta))
    Widget.reloadAll()
  },
})

export const ToggleTodoIntent = AppIntentManager.register({
  name: "ToggleTodoIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async (id: string) => {
    const r = await Reminder.get(id)
    if (!r) {
      Widget.reloadAll()
      return
    }
    let done = readDone().filter((d) => d.id !== id)
    if (r.isCompleted) {
      r.isCompleted = false
    } else {
      r.isCompleted = true
      done.push({ id, at: Date.now() })
    }
    await r.save()
    Storage.set(DONE_KEY, done)
    Widget.reloadAll()
  },
})
