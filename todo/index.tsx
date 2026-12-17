import { Script, Widget } from "scripting"

async function main() {
  try {
    const todos = await Reminder.getIncompletes()
    Widget.reloadAll()
    Script.exit(`준비 완료. 할 일 ${todos.length}개`)
  } catch (e) {
    Script.exit(`미리 알림 권한 확인 필요: ${e}`)
  }
}

main()
