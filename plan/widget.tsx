import { Widget, VStack, HStack, Text, Button, Image, Spacer, Capsule } from "scripting"
import { ToggleReminderIntent, doneTodayIds } from "./app_intents"

const THEME_NAME: "mint" | "blue" | "smoke" | "ember" | "sunset" = "mint"

const THEMES = {
  mint: {
    background: { colors: ["#6EB3A0", "#8E836D", "#9C2B1D"], startPoint: "top", endPoint: "bottom" },
    title: "#FFFFFF",
    text: "#FFFFFF",
    sub: "rgba(255, 255, 255, 0.72)",
    accent: "#D6F3EA",
    check: "#FFFFFF",
    urgent: "#FFD9A8",
    done: "rgba(255, 255, 255, 0.45)",
    dot: "rgba(255, 255, 255, 0.9)",
  },
  blue: {
    background: {
      colors: ["rgba(16, 36, 86, 0.80)", "rgba(8, 18, 44, 0.84)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FF8A3D",
    text: "#F3F7FF",
    sub: "rgba(243, 247, 255, 0.55)",
    accent: "#7FD3FF",
    check: "#FF7A3A",
    urgent: "#FF5A45",
    done: "rgba(243, 247, 255, 0.35)",
    dot: "#FF9DB0",
  },
  smoke: {
    background: {
      colors: ["rgba(18, 12, 10, 0.55)", "rgba(10, 12, 16, 0.62)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FF8A3D",
    text: "#FFFFFF",
    sub: "rgba(255, 255, 255, 0.55)",
    accent: "#7FDBF5",
    check: "#FF8A3D",
    urgent: "#FF5A45",
    done: "rgba(255, 255, 255, 0.38)",
    dot: "#FF9DB0",
  },
  ember: {
    background: {
      colors: ["rgba(255, 140, 60, 0.90)", "rgba(214, 46, 26, 0.92)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FFF4E6",
    text: "#FFFFFF",
    sub: "rgba(255, 255, 255, 0.7)",
    accent: "#C9F4FF",
    check: "#FFFFFF",
    urgent: "#FFE27A",
    done: "rgba(255, 255, 255, 0.45)",
    dot: "#FFE27A",
  },
  sunset: {
    background: {
      colors: ["rgba(232, 72, 40, 0.88)", "rgba(150, 60, 110, 0.86)", "rgba(40, 96, 200, 0.88)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FFFFFF",
    text: "#FFFFFF",
    sub: "rgba(255, 255, 255, 0.65)",
    accent: "#FFE27A",
    check: "#FFE27A",
    urgent: "#FFE27A",
    done: "rgba(255, 255, 255, 0.42)",
    dot: "#FFFFFF",
  },
}
const T = THEMES[THEME_NAME]

const DAYS: Record<string, number> = { systemSmall: 1, systemMedium: 2, systemLarge: 7, systemExtraLarge: 7 }
const ROWS: Record<string, number> = {
  systemSmall: 4,
  systemMedium: 5,
  systemLarge: 13,
  systemExtraLarge: 13,
}

const pad = (n: number) => (n < 10 ? "0" + n : "" + n)
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const dayDiff = (a: string, b: string) => {
  const [y1, m1, d1] = a.split("-").map(Number)
  const [y2, m2, d2] = b.split("-").map(Number)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000)
}
const addDays = (k: string, n: number) => {
  const [y, m, d] = k.split("-").map(Number)
  return keyOf(new Date(y, m - 1, d + n))
}
const hm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
const WEEK = ["일", "월", "화", "수", "목", "금", "토"]

type Item = {
  day: string
  sort: number
  time: string
  title: string
  color: string
  kind: "event" | "todo" | "dday"
  id?: string
  done?: boolean
  overdue?: boolean
}

async function collect(days: number): Promise<Item[]> {
  const today = keyOf(new Date())
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + days)
  const items: Item[] = []

  try {
    const events = await CalendarEvent.getAll(start, end)
    for (const e of events) {
      const day = e.startDate < start ? today : keyOf(e.startDate)
      const c: any = (e as any).calendar?.color
      items.push({
        day,
        sort: e.isAllDay ? -1 : e.startDate.getTime(),
        time: e.isAllDay ? "종일" : hm(e.startDate),
        title: e.title || "(제목 없음)",
        color: typeof c === "string" ? c : T.accent,
        kind: "event",
      })
    }
  } catch (e) {}

  const doneIds = doneTodayIds()
  try {
    const todos = await Reminder.getIncompletes()
    for (const r of todos) {
      if (!r.dueDate) continue
      let day = keyOf(r.dueDate)
      const overdue = day < today
      if (overdue) day = today
      if (dayDiff(today, day) >= days) continue
      items.push({
        day,
        sort: r.dueDateIncludesTime ? r.dueDate.getTime() : 1e15,
        time: overdue ? "지남" : r.dueDateIncludesTime ? hm(r.dueDate) : "",
        title: r.title || "(제목 없음)",
        color: T.check,
        kind: "todo",
        id: r.identifier,
        overdue,
      })
    }
    for (const id of doneIds) {
      const r = await Reminder.get(id)
      if (r && r.isCompleted) {
        items.push({
          day: today,
          sort: 2e15,
          time: "",
          title: r.title,
          color: T.done,
          kind: "todo",
          id,
          done: true,
        })
      }
    }
  } catch (e) {}

  try {
    const raw = await FileManager.readAsString(FileManager.appGroupDocumentsDirectory + "/dday_list.json")
    for (const d of JSON.parse(raw) as { title: string; date: string; emoji: string }[]) {
      const n = dayDiff(today, d.date)
      if (n >= 0 && n < days) {
        items.push({
          day: d.date,
          sort: -2,
          time: "D-Day",
          title: `${d.emoji || "📌"} ${d.title}`,
          color: T.title,
          kind: "dday",
        })
      }
    }
  } catch (e) {}

  return items.sort((a, b) => (a.day !== b.day ? (a.day < b.day ? -1 : 1) : a.sort - b.sort))
}

const family = Widget.family as string

function DayHeader({ day, today, size }: { day: string; today: string; size: number }) {
  const [y, m, d] = day.split("-").map(Number)
  const dt = new Date(y, m - 1, d)
  const n = dayDiff(today, day)
  const label = n === 0 ? "오늘" : n === 1 ? "내일" : `${m}/${d}`
  return (
    <HStack spacing={4}>
      <Text font={size} fontWeight="heavy" foregroundStyle={n === 0 ? T.title : T.text}>
        {label}
      </Text>
      <Text font={size - 2} fontWeight="medium" foregroundStyle={T.sub}>
        {n === 0 ? `${m}월 ${d}일 ${WEEK[dt.getDay()]}` : WEEK[dt.getDay()]}
      </Text>
      <Spacer />
    </HStack>
  )
}

function Row({ it, size }: { it: Item; size: number }) {
  const body = (
    <HStack spacing={6}>
      {it.kind === "todo" ? (
        <Image
          systemName={it.done ? "checkmark.circle.fill" : "circle"}
          font={size}
          foregroundStyle={it.done ? T.accent : it.overdue ? T.urgent : T.check}
        />
      ) : (
        <Capsule fill={it.color} frame={{ width: 3, height: size + 3 }} />
      )}
      {it.time ? (
        <Text
          font={size - 2}
          fontWeight="semibold"
          foregroundStyle={it.overdue ? T.urgent : T.sub}
          lineLimit={1}
        >
          {it.time}
        </Text>
      ) : null}
      <Text font={size} fontWeight="medium" foregroundStyle={it.done ? T.done : T.text} lineLimit={1}>
        {it.title}
      </Text>
      <Spacer />
    </HStack>
  )
  if (it.kind === "todo" && it.id) {
    return (
      <Button intent={ToggleReminderIntent(`${it.id}|${it.done ? "1" : "0"}`)} buttonStyle="plain">
        {body}
      </Button>
    )
  }
  return body
}

async function run() {
  const days = DAYS[family] ?? 2
  const maxRows = ROWS[family] ?? 5
  const today = keyOf(new Date())
  const items = await collect(days)

  if (family.startsWith("accessory")) {
    const next = items.find((x) => x.day === today && !x.done)
    const view =
      family === "accessoryInline" ? (
        <Text>{next ? `${next.time} ${next.title}` : "오늘 일정 없음"}</Text>
      ) : (
        <VStack alignment="leading" spacing={1}>
          {items
            .filter((x) => x.day === today && !x.done)
            .slice(0, 3)
            .map((x) => (
              <Text font={12} lineLimit={1}>{`${x.time} ${x.title}`}</Text>
            ))}
        </VStack>
      )
    Widget.present(view)
    return
  }

  const groups: { day: string; rows: Item[] }[] = []
  for (let i = 0; i < days; i++) {
    const day = addDays(today, i)
    const rows = items.filter((x) => x.day === day)
    if (i === 0 || rows.length) groups.push({ day, rows })
  }
  let budget = maxRows
  const size = family === "systemSmall" ? 12 : 13

  const view = (
    <VStack
      alignment="leading"
      spacing={5}
      padding={14}
      frame={{ maxWidth: "infinity", maxHeight: "infinity", alignment: "topLeading" }}
      background={T.background as any}
    >
      {groups.map((g) => {
        if (budget <= 0) return null
        const shown = g.rows.slice(0, budget)
        budget -= Math.max(1, shown.length)
        const hidden = g.rows.length - shown.length
        return (
          <VStack alignment="leading" spacing={4}>
            <DayHeader day={g.day} today={today} size={size + 1} />
            {shown.length === 0 ? (
              <Text font={size - 1} foregroundStyle={T.sub}>
                일정 없음
              </Text>
            ) : (
              shown.map((it) => <Row it={it} size={size} />)
            )}
            {hidden > 0 ? <Text font={size - 2} foregroundStyle={T.sub}>{`+${hidden}개 더`}</Text> : null}
          </VStack>
        )
      })}
      <Spacer />
    </VStack>
  )

  const next = new Date()
  next.setHours(24, 1, 0, 0)
  const soon = Date.now() + 30 * 60 * 1000
  Widget.present(view, { policy: "after", date: new Date(Math.min(soon, next.getTime())) } as any)
}

run()
