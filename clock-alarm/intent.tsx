import { Intent, Script, Widget } from "scripting"

type AlarmRow = { label: string; time: string; on: boolean; minutes: number }

const FILE = () => FileManager.appGroupDocumentsDirectory + "/clock_alarms.json"

function parseTime(s: string): { time: string; minutes: number } | null {
  const m = s.match(/(\d{1,2})\s*:\s*(\d{1,2})/)
  if (!m) return null
  let h = Number(m[1])
  const min = Number(m[2])
  const pm = /오후|PM|pm/.test(s)
  const am = /오전|AM|am/.test(s)
  if (pm && h < 12) h += 12
  if (am && h === 12) h = 0
  if (h > 23 || min > 59) return null
  const pad = (n: number) => (n < 10 ? "0" + n : "" + n)
  return { time: `${pad(h)}:${pad(min)}`, minutes: h * 60 + min }
}

const isOn = (s: string) => /^(예|네|yes|true|1|on|켜짐|켬)$/i.test(s.trim())

async function run() {
  let text = ""
  const p: any = Intent.shortcutParameter
  if (p && p.type === "text") text = String(p.value)
  else if (Intent.textsParameter && Intent.textsParameter.length) text = Intent.textsParameter.join("\n")

  const rows: AlarmRow[] = []
  for (const line of text.split(/\r?\n/)) {
    const parts = line.split("|")
    if (parts.length < 3) continue
    const t = parseTime(parts[1])
    if (!t) continue
    rows.push({ label: parts[0].trim() || "알람", time: t.time, minutes: t.minutes, on: isOn(parts[2]) })
  }
  rows.sort((a, b) => a.minutes - b.minutes)

  await FileManager.writeAsString(FILE(), JSON.stringify({ updatedAt: Date.now(), rows }))
  Widget.reloadAll()
  Script.exit(`✅ 알람 ${rows.length}개 받음`)
}

run()
