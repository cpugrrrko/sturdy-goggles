import { Widget, VStack, HStack, Text, Button, Image, Spacer } from "scripting"
import { ToggleTodoIntent, PageIntent, PAGE_KEY } from "./app_intents"

const THEME_NAME: "blue" | "smoke" | "ember" | "sunset" = "blue"

const THEMES = {
  blue: {
    background: {
      colors: ["rgba(16, 36, 86, 0.80)", "rgba(8, 18, 44, 0.84)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FF8A3D",
    count: "#FFC46B",
    text: "#F3F7FF",
    sub: "rgba(243, 247, 255, 0.5)",
    check: "#FF7A3A",
    urgent: "#FF5A45",
    today: "#FFC46B",
    due: "#7FD3FF",
    done: "rgba(243, 247, 255, 0.35)",
    doneCheck: "#7FD3FF",
  },
  smoke: {
    background: {
      colors: ["rgba(18, 12, 10, 0.55)", "rgba(10, 12, 16, 0.62)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FF8A3D",
    count: "#7FDBF5",
    text: "#FFFFFF",
    sub: "rgba(255, 255, 255, 0.5)",
    check: "#FF8A3D",
    urgent: "#FF5A45",
    today: "#FFC46B",
    due: "#7FDBF5",
    done: "rgba(255, 255, 255, 0.38)",
    doneCheck: "#7FDBF5",
  },
  ember: {
    background: {
      colors: ["rgba(255, 140, 60, 0.90)", "rgba(214, 46, 26, 0.92)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FFF4E6",
    count: "#C9F4FF",
    text: "#FFFFFF",
    sub: "rgba(255, 255, 255, 0.65)",
    check: "#FFFFFF",
    urgent: "#FFE27A",
    today: "#FFE27A",
    due: "#C9F4FF",
    done: "rgba(255, 255, 255, 0.45)",
    doneCheck: "#C9F4FF",
  },
  sunset: {
    background: {
      colors: ["rgba(232, 72, 40, 0.88)", "rgba(150, 60, 110, 0.86)", "rgba(40, 96, 200, 0.88)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FFFFFF",
    count: "#FFE27A",
    text: "#FFFFFF",
    sub: "rgba(255, 255, 255, 0.6)",
    check: "#FFE27A",
    urgent: "#FFE27A",
    today: "#FFE27A",
    due: "#FFE27A",
    done: "rgba(255, 255, 255, 0.42)",
    doneCheck: "#FFFFFF",
  },
}

const THEME = THEMES[THEME_NAME]

const SETTINGS = {
  title: "TO DO",
  listName: "",
  showDue: true,
  keepDone: true,
}

const MAX_ITEMS: Record<string, number> = {
  systemSmall: 4,
  systemMedium: 4,
  systemLarge: 10,
  systemExtraLarge: 10,
  accessoryRectangular: 3,
}

const DONE_KEY = "todo_widget_done_today"
type DoneEntry = { id: string; at: number }

function startOfDay(d: Date) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

async function getTodos(listName: string): Promise<{ todo: Reminder[]; done: Reminder[] }> {
  let todo = await Reminder.getIncompletes()
  if (listName) todo = todo.filter((r) => r.calendar?.title === listName)

  const prio = (p: number) => (!p ? 99 : p)
  todo.sort((a, b) => {
    const ad = a.dueDate ? a.dueDate.getTime() : Infinity
    const bd = b.dueDate ? b.dueDate.getTime() : Infinity
    if (ad !== bd) return ad - bd
    return prio(a.priority) - prio(b.priority)
  })

  const done: Reminder[] = []
  if (SETTINGS.keepDone) {
    let entries: DoneEntry[] = []
    try {
      entries = (Storage.get<DoneEntry[]>(DONE_KEY) as DoneEntry[]) || []
    } catch (e) {}
    const today = startOfDay(new Date()).getTime()
    const fresh = entries.filter((e) => e.at >= today)
    if (fresh.length !== entries.length) Storage.set(DONE_KEY, fresh)
    for (const e of fresh) {
      const r = await Reminder.get(e.id)
      if (r && r.isCompleted && (!listName || r.calendar?.title === listName)) done.push(r)
    }
  }
  return { todo, done }
}

const pad = (n: number) => (n < 10 ? "0" + n : "" + n)

function dueInfo(r: Reminder): { label: string; kind: "urgent" | "today" | "due" } | null {
  if (!r.dueDate) return null
  const now = new Date()
  const due = r.dueDate
  const diff = Math.round((startOfDay(due).getTime() - startOfDay(now).getTime()) / 86400000)
  const overdue = r.dueDateIncludesTime ? due < now : diff < 0
  if (overdue) return { label: "지남", kind: "urgent" }
  if (diff === 0) {
    return {
      label: r.dueDateIncludesTime ? `${pad(due.getHours())}:${pad(due.getMinutes())}` : "오늘",
      kind: "today",
    }
  }
  if (diff === 1) return { label: "내일", kind: "due" }
  return { label: `${due.getMonth() + 1}/${due.getDate()}`, kind: "due" }
}

let currentPage = 0
try {
  currentPage = (Storage.get<number>(PAGE_KEY) as number) || 0
} catch (e) {}

const family = Widget.family as string
const listName = (Widget.parameter || SETTINGS.listName || "").trim()

const S = (() => {
  switch (family) {
    case "systemSmall":
      return { title: 13, item: 13, due: 11, icon: 15, gap: 7, pad: 14 }
    case "systemMedium":
      return { title: 14, item: 14, due: 12, icon: 16, gap: 7, pad: 15 }
    case "systemLarge":
      return { title: 17, item: 15, due: 13, icon: 18, gap: 9, pad: 18 }
    case "systemExtraLarge":
      return { title: 19, item: 16, due: 14, icon: 19, gap: 10, pad: 20 }
    default:
      return { title: 12, item: 12, due: 10, icon: 13, gap: 3, pad: 0 }
  }
})()

const kindColor = (k: "urgent" | "today" | "due") =>
  k === "urgent" ? THEME.urgent : k === "today" ? THEME.today : THEME.due

function TodoRow({ r, isDone, compact }: { r: Reminder; isDone: boolean; compact: boolean }) {
  const info = SETTINGS.showDue && !compact && !isDone ? dueInfo(r) : null
  const high = r.priority === 1
  return (
    <Button intent={ToggleTodoIntent(r.identifier)} buttonStyle="plain">
      <HStack spacing={8}>
        <Image
          systemName={isDone ? "checkmark.circle.fill" : "circle"}
          font={S.icon}
          fontWeight="medium"
          foregroundStyle={isDone ? THEME.doneCheck : high ? THEME.urgent : THEME.check}
        />
        <Text
          font={S.item}
          fontWeight="medium"
          foregroundStyle={isDone ? THEME.done : THEME.text}
          lineLimit={1}
        >
          {r.title || "(제목 없음)"}
        </Text>
        <Spacer />
        {info ? (
          <Text font={S.due} fontWeight="semibold" foregroundStyle={kindColor(info.kind)} lineLimit={1}>
            {info.label}
          </Text>
        ) : null}
      </HStack>
    </Button>
  )
}

function HomeWidget({ todo, done }: { todo: Reminder[]; done: Reminder[] }) {
  const max = MAX_ITEMS[family] ?? 4
  const compact = family === "systemSmall"
  const rows = [...todo.map((r) => ({ r, isDone: false })), ...done.map((r) => ({ r, isDone: true }))]
  const pages = Math.max(1, Math.ceil(rows.length / max))
  const page = Math.min(currentPage, pages - 1)
  const shown = rows.slice(page * max, page * max + max)

  return (
    <VStack
      alignment="leading"
      spacing={S.gap}
      padding={S.pad}
      frame={{ maxWidth: "infinity", maxHeight: "infinity", alignment: "topLeading" }}
      background={THEME.background as any}
    >
      <HStack>
        <Text font={S.title} fontWeight="heavy" foregroundStyle={THEME.title} lineLimit={1}>
          {listName || SETTINGS.title}
        </Text>
        <Spacer />
        {pages > 1 ? (
          <HStack spacing={12}>
            <Button intent={PageIntent(-1)} buttonStyle="plain">
              <Image
                systemName="chevron.up"
                font={S.title}
                fontWeight="bold"
                foregroundStyle={page > 0 ? THEME.text : THEME.done}
              />
            </Button>
            <Text font={S.due} fontWeight="semibold" foregroundStyle={THEME.sub}>
              {`${page + 1}/${pages}`}
            </Text>
            <Button intent={PageIntent(page < pages - 1 ? 1 : -page)} buttonStyle="plain">
              <Image
                systemName="chevron.down"
                font={S.title}
                fontWeight="bold"
                foregroundStyle={THEME.text}
              />
            </Button>
          </HStack>
        ) : null}
        <Text font={S.title} fontWeight="bold" foregroundStyle={THEME.count}>
          {"  " + String(todo.length)}
        </Text>
      </HStack>

      {rows.length === 0 ? (
        <VStack frame={{ maxWidth: "infinity", maxHeight: "infinity" }}>
          <Spacer />
          <Text font={S.item + 2} fontWeight="bold" foregroundStyle={THEME.text}>
            다 했다! ✨
          </Text>
          <Spacer />
        </VStack>
      ) : (
        <VStack alignment="leading" spacing={S.gap}>
          {shown.map((x) => (
            <TodoRow r={x.r} isDone={x.isDone} compact={compact} />
          ))}
        </VStack>
      )}
      <Spacer />
    </VStack>
  )
}

function AccessoryWidget({ todo, done }: { todo: Reminder[]; done: Reminder[] }) {
  if (family === "accessoryCircular") {
    return (
      <VStack>
        <Text font={20} fontWeight="bold">
          {String(todo.length)}
        </Text>
        <Text font={9}>할 일</Text>
      </VStack>
    )
  }
  if (family === "accessoryInline") {
    const first = todo[0] ? ` · ${todo[0].title}` : " · 다 했다!"
    return <Text>{`☑︎ ${todo.length}개${first}`}</Text>
  }
  const max = MAX_ITEMS.accessoryRectangular
  const rows = [...todo.map((r) => ({ r, isDone: false })), ...done.map((r) => ({ r, isDone: true }))].slice(
    0,
    max,
  )
  return (
    <VStack alignment="leading" spacing={2}>
      {rows.length === 0 ? (
        <Text font={13} fontWeight="bold">
          다 했다! ✨
        </Text>
      ) : (
        rows.map((x) => (
          <Button intent={ToggleTodoIntent(x.r.identifier)} buttonStyle="plain">
            <HStack spacing={4}>
              <Image systemName={x.isDone ? "checkmark.circle.fill" : "circle"} font={11} />
              <Text font={12} lineLimit={1}>
                {x.r.title}
              </Text>
            </HStack>
          </Button>
        ))
      )}
    </VStack>
  )
}

async function run() {
  const { todo, done } = await getTodos(listName)
  const max = MAX_ITEMS[family] ?? 4
  const lastPage = Math.max(0, Math.ceil((todo.length + done.length) / max) - 1)
  if (currentPage > lastPage) {
    currentPage = lastPage
    Storage.set(PAGE_KEY, lastPage)
  }
  const view = family.startsWith("accessory") ? (
    <AccessoryWidget todo={todo} done={done} />
  ) : (
    <HomeWidget todo={todo} done={done} />
  )
  const midnight = startOfDay(new Date()).getTime() + 86400000 + 60 * 1000
  const next = Math.min(Date.now() + 15 * 60 * 1000, midnight)
  Widget.present(view, { policy: "after", date: new Date(next) } as any)
}

run()
