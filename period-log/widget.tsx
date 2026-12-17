import { Widget, VStack, HStack, Text, Image, Spacer, Script } from "scripting"

type Period = { start: string; end: string | null }

const DEFAULT_CYCLE = 28
const DEFAULT_DURATION = 5

const pad = (n: number) => (n < 10 ? "0" + n : "" + n)

function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function fromKey(k: string): Date {
  const [y, m, d] = k.split("-").map(Number)
  return new Date(y, m - 1, d)
}

function todayKey(): string {
  return toKey(new Date())
}

function dayDiff(a: string, b: string): number {
  const [y1, m1, d1] = a.split("-").map(Number)
  const [y2, m2, d2] = b.split("-").map(Number)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000)
}

function addDays(k: string, n: number): string {
  const d = fromKey(k)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

const FILE = () => FileManager.appGroupDocumentsDirectory + "/period_log.json"
const OLD_FILE = () => FileManager.documentsDirectory + "/period_log.json"

const sortList = (l: Period[]) => l.filter((p) => p && p.start).sort((a, b) => (a.start < b.start ? -1 : 1))

async function loadPeriods(): Promise<Period[]> {
  try {
    const text = await FileManager.readAsString(FILE())
    return sortList(JSON.parse(text) as Period[])
  } catch (e) {
    try {
      const text = await FileManager.readAsString(OLD_FILE())
      const old = JSON.parse(text) as Period[]
      if (old && old.length) {
        await savePeriods(old)
        return sortList(old)
      }
    } catch (e1) {}
    try {
      const old = Storage.get<Period[]>("period_log_v1") as Period[] | null
      if (old && old.length) {
        await savePeriods(old)
        return sortList(old)
      }
    } catch (e2) {}
    return []
  }
}

async function savePeriods(list: Period[]) {
  await FileManager.writeAsString(FILE(), JSON.stringify(sortList([...list])))
}

type Stats = {
  hasData: boolean
  avgCycle: number
  avgDuration: number
  cycleCount: number
  durationCount: number
  last: Period | null
  currentDay: number
  inPeriod: boolean
  forgotEnd: boolean
  nextStart: string | null
  daysToNext: number
  phase: "period" | "follicular" | "ovulation" | "luteal" | "unknown"
  phaseLabel: string
  phaseEmoji: string
}

const avg = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)

function computeStats(list: Period[], today = todayKey()): Stats {
  const cycles: number[] = []
  for (let i = 1; i < list.length; i++) {
    const c = dayDiff(list[i - 1].start, list[i].start)
    if (c >= 18 && c <= 60) cycles.push(c)
  }
  const recentCycles = cycles.slice(-6)

  const durations = list
    .filter((p) => p.end)
    .map((p) => dayDiff(p.start, p.end as string) + 1)
    .filter((d) => d >= 1 && d <= 15)
    .slice(-6)

  const avgCycle = recentCycles.length ? avg(recentCycles) : DEFAULT_CYCLE
  const avgDuration = durations.length ? avg(durations) : DEFAULT_DURATION

  const base: Stats = {
    hasData: false,
    avgCycle,
    avgDuration,
    cycleCount: recentCycles.length,
    durationCount: durations.length,
    last: null,
    currentDay: 0,
    inPeriod: false,
    forgotEnd: false,
    nextStart: null,
    daysToNext: 0,
    phase: "unknown",
    phaseLabel: "Unknown",
    phaseEmoji: "❓",
  }
  if (list.length === 0) return base

  const last = list[list.length - 1]
  const currentDay = dayDiff(last.start, today) + 1
  const nextStart = addDays(last.start, avgCycle)
  const daysToNext = dayDiff(today, nextStart)

  const openEnded = !last.end
  const periodDays = last.end
    ? dayDiff(last.start, last.end) + 1
    : Math.min(15, Math.max(avgDuration, currentDay))
  const inPeriod = currentDay >= 1 && currentDay <= periodDays
  const forgotEnd = openEnded && currentDay > 15
  const ovDay = Math.max(avgCycle - 14, periodDays + 1)

  let phase: Stats["phase"]
  if (inPeriod) phase = "period"
  else if (currentDay < ovDay) phase = "follicular"
  else if (currentDay === ovDay) phase = "ovulation"
  else phase = "luteal"

  const LABELS = {
    period: ["Period", "🩸"],
    follicular: ["Follicular", "💪🏽"],
    ovulation: ["Ovulation", "🥚"],
    luteal: ["Luteal", "🧘‍♀️"],
    unknown: ["Unknown", "❓"],
  } as const

  return {
    ...base,
    hasData: true,
    last,
    currentDay,
    inPeriod,
    forgotEnd,
    nextStart,
    daysToNext,
    phase,
    phaseLabel: LABELS[phase][0],
    phaseEmoji: LABELS[phase][1],
  }
}

const BG = { colors: ["#23509A", "#397FC8"], startPoint: "top", endPoint: "bottom" }
const WHITE = "#FFFFFF"
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const fmt = (k: string) => {
  const d = fromKey(k)
  return `${d.getDate() < 10 ? "0" : ""}${d.getDate()} ${MONTHS[d.getMonth()]}`
}

async function run() {
  const list = await loadPeriods()
  const st = computeStats(list)
  const last = list[list.length - 1]
  const lastText = !last
    ? "no log yet"
    : last.end
      ? `Last ${fmt(last.start)} – ${fmt(last.end)}`
      : `Since ${fmt(last.start)}`

  Widget.present(
    <VStack
      spacing={6}
      padding={14}
      frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
      background={BG as any}
      widgetURL={Script.createRunURLScheme(Script.name || "period-log")}
    >
      <Spacer />
      <Image systemName="calendar.badge.plus" font={34} foregroundStyle={WHITE} />
      <Text font={16} fontWeight="bold" foregroundStyle={WHITE}>
        Log Period
      </Text>
      <Text font={11} foregroundStyle="rgba(255,255,255,0.75)" lineLimit={1}>
        {lastText}
      </Text>
      <HStack spacing={8}>
        <Text font={10} foregroundStyle="rgba(255,255,255,0.75)">{`cycle ${st.avgCycle}d`}</Text>
        <Text font={10} foregroundStyle="rgba(255,255,255,0.75)">{`period ${st.avgDuration}d`}</Text>
      </HStack>
      <Spacer />
    </VStack>,
    { policy: "after", date: new Date(Date.now() + 6 * 3600 * 1000) } as any,
  )
}

run()
