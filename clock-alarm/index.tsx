import { Script } from "scripting"

async function run() {
  try {
    const data = JSON.parse(
      await FileManager.readAsString(FileManager.appGroupDocumentsDirectory + "/clock_alarms.json"),
    )
    const lines = (data.rows || []).map((r: any) => `${r.on ? "🟢" : "⚪️"} ${r.time} ${r.label}`)
    Script.exit(`⏰ 받은 알람 ${lines.length}개\n${lines.join("\n")}`)
  } catch (e) {
    Script.exit('아직 받은 알람이 없어! 단축어 "알람 보내기"를 한 번 실행해줘')
  }
}

run()
