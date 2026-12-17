import { Script, Widget } from "scripting"

async function main() {
  const msgs: string[] = []
  try {
    const start = new Date()
    const end = new Date(Date.now() + 86400000)
    const events = await CalendarEvent.getAll(start, end)
    msgs.push(`📅 오늘 일정 ${events.length}개`)
  } catch (e) {
    msgs.push(`⚠️ 캘린더: ${e}`)
  }
  try {
    const todos = await Reminder.getIncompletes()
    msgs.push(`☑️ 할 일 ${todos.length}개`)
  } catch (e) {
    msgs.push(`⚠️ 미리 알림: ${e}`)
  }
  Widget.reloadAll()
  Script.exit(`✅ 준비 완료!\n${msgs.join("\n")}`)
}

main()
