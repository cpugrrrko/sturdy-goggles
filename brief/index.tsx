import { Script, Navigation, NavigationStack, List, Section, Text, Button, Intent, useState } from "scripting"
import * as SC from "scripting"

const FALLBACK = { lat: 37.5665, lon: 126.978 }

const pad = (n: number) => (n < 10 ? "0" + n : "" + n)
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const dayDiff = (a: string, b: string) => {
  const [y1, m1, d1] = a.split("-").map(Number)
  const [y2, m2, d2] = b.split("-").map(Number)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000)
}
const WEEK = ["일", "월", "화", "수", "목", "금", "토"]

function targetDay(): { key: string; label: string } {
  const now = new Date()
  const d = new Date(now)
  const isMorning = now.getHours() < 12
  if (!isMorning) d.setDate(d.getDate() + 1)
  return {
    key: keyOf(d),
    label: `${isMorning ? "오늘" : "내일"} ${d.getMonth() + 1}/${d.getDate()} (${WEEK[d.getDay()]})`,
  }
}

function outfit(min: number, max: number, rain: number): string {
  const avg = (min + max) / 2
  let wear = ""
  if (avg <= 4) wear = "두꺼운 패딩"
  else if (avg <= 8) wear = "패딩, 코트"
  else if (avg <= 11) wear = "코트"
  else if (avg <= 16) wear = "자켓"
  else if (avg <= 19) wear = "가디건"
  else if (avg <= 22) wear = "긴팔"
  else wear = "반팔"
  if (rain >= 50) wear += ", 우산"
  else if (rain >= 30) wear += ", 작은 우산"
  return wear
}

async function getLatLon(): Promise<{ lat: number; lon: number }> {
  try {
    const p: any = (Intent as any)?.shortcutParameter
    if (p && p.type === "text") {
      const m = String(p.value).match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/)
      if (m) return { lat: Number(m[1]), lon: Number(m[2]) }
    }
  } catch (e) {}
  if (fromShortcut()) return FALLBACK
  try {
    try {
      await Location.setAccuracy("threeKilometers")
    } catch (e) {}
    const loc = await Location.requestCurrent()
    if (loc) return { lat: loc.latitude, lon: loc.longitude }
  } catch (e) {}
  return FALLBACK
}

function weatherEmoji(code: number): string {
  if (code === 0) return "☀️"
  if (code <= 2) return "🌤️"
  if (code === 3) return "☁️"
  if (code <= 48) return "🌫️"
  if (code <= 67 || (code >= 80 && code <= 82)) return "🌧️"
  if (code <= 77 || code === 85 || code === 86) return "🌨️"
  if (code >= 95) return "⛈️"
  return "🌡️"
}

async function weatherLine(day: string): Promise<string> {
  try {
    const { lat, lon } = await getLatLon()
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=Asia%2FSeoul&start_date=${day}&end_date=${day}`
    const res = await fetch(url)
    const j: any = await res.json()
    const max = Math.round(j.daily.temperature_2m_max[0])
    const min = Math.round(j.daily.temperature_2m_min[0])
    const rain = Math.round(j.daily.precipitation_probability_max[0] ?? 0)
    return `${weatherEmoji(j.daily.weather_code[0])} ${min}°/${max}° 비 ${rain}% · ${outfit(min, max, rain)}`
  } catch (e) {
    return "🌡️ 날씨 못 가져옴"
  }
}

async function todoLines(day: string): Promise<string[]> {
  try {
    const list = await Reminder.getIncompletes()
    return list
      .filter((r) => r.dueDate && keyOf(r.dueDate) === day)
      .sort((a, b) => (a.dueDate as Date).getTime() - (b.dueDate as Date).getTime())
      .map((r) => {
        const d = r.dueDate as Date
        return r.dueDateIncludesTime ? `${pad(d.getHours())}:${pad(d.getMinutes())} ${r.title}` : r.title
      })
  } catch (e) {
    return []
  }
}

async function readJSON(name: string): Promise<any> {
  try {
    return JSON.parse(await FileManager.readAsString(FileManager.appGroupDocumentsDirectory + "/" + name))
  } catch (e) {
    return null
  }
}

async function ddayLines(day: string): Promise<string[]> {
  const list = (await readJSON("dday_list.json")) as { title: string; date: string }[] | null
  if (!list) return []
  return list
    .map((d) => ({ t: d.title, n: dayDiff(day, d.date) }))
    .filter((x) => x.n >= 0)
    .sort((a, b) => a.n - b.n)
    .slice(0, 2)
    .map((x) => `${x.t} ${x.n === 0 ? "D-Day" : `D-${x.n}`}`)
}

async function periodLine(day: string): Promise<string | null> {
  const list = (await readJSON("period_log.json")) as { start: string }[] | null
  if (!list || !list.length) return null
  const last = [...list].sort((a, b) => (a.start < b.start ? -1 : 1))[list.length - 1]
  const n = dayDiff(last.start, day) + 1
  return n >= 1 && n <= 60 ? `🩸 Day ${n}` : null
}

async function buildBrief(): Promise<string> {
  const t = targetDay()
  const [w, todos, ddays, period] = await Promise.all([
    weatherLine(t.key),
    todoLines(t.key),
    ddayLines(t.key),
    periodLine(t.key),
  ])
  const lines = [t.label, w, ...todos, ...ddays]
  if (period) lines.push(period)
  return lines.join("\n")
}

function Preview({ initial }: { initial: string }) {
  const [text, setText] = useState(initial)
  const [msg, setMsg] = useState("")
  return (
    <NavigationStack>
      <List navigationTitle="🌙 브리핑 미리보기">
        <Section header={<Text>이렇게 와</Text>}>
          <Text>{text}</Text>
        </Section>
        <Section>
          <Button title="다시 만들기" action={async () => setText(await buildBrief())} />
          <Button
            title="알림 테스트 보내기"
            action={async () => {
              try {
                const N: any = (SC as any).Notification || (globalThis as any).Notification
                if (!N) {
                  setMsg("❌ 알림 기능 없음")
                  return
                }
                const [title, ...rest] = text.split("\n")
                await N.schedule({
                  title,
                  body: rest.join("\n"),
                  silent: false,
                  trigger: new (
                    (SC as any).TimeIntervalNotificationTrigger ||
                    (globalThis as any).TimeIntervalNotificationTrigger
                  )({ timeInterval: 3, repeats: false }),
                })
                setMsg("✓ 3초 뒤에 알림 와야 해! (홈 화면으로 나가봐)")
              } catch (e) {
                setMsg(`❌ ${e}`)
              }
            }}
          />
          {msg ? <Text>{msg}</Text> : null}
        </Section>
      </List>
    </NavigationStack>
  )
}

function fromShortcut(): boolean {
  try {
    const I: any = Intent
    return !!(I && (I.shortcutParameter || (I.textsParameter && I.textsParameter.length)))
  } catch (e) {
    return false
  }
}

async function runBackground() {
  const text = await buildBrief()
  const [title, ...rest] = text.split("\n")
  try {
    const N: any = (SC as any).Notification || (globalThis as any).Notification
    await N.schedule({
      title,
      body: rest.join("\n"),
      silent: false,
      trigger: new (
        (SC as any).TimeIntervalNotificationTrigger || (globalThis as any).TimeIntervalNotificationTrigger
      )({ timeInterval: 1, repeats: false }),
    })
  } catch (e) {}
  Script.exit(Intent.text(text))
}

async function run() {
  if (fromShortcut()) {
    await runBackground()
    return
  }
  try {
    const text = await buildBrief()
    await Navigation.present({ element: <Preview initial={text} /> })
  } catch (e) {
    await Navigation.present({
      element: (
        <List>
          <Text>{`⚠️ 에러: ${e}`}</Text>
        </List>
      ),
    })
  }
  Script.exit()
}

run()
