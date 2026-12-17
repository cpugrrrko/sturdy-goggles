import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"

export const PAGE_KEY = "clock_alarm_page"

export function getPage(): number {
  try {
    return (Storage.get<number>(PAGE_KEY) as number) || 0
  } catch (e) {
    return 0
  }
}

export const SetPageIntent = AppIntentManager.register({
  name: "ClockAlarmSetPageIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async (page: number) => {
    Storage.set(PAGE_KEY, Math.max(0, page))
    Widget.reloadAll()
  },
})
