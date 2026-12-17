import { Widget, VStack, HStack, Text, Spacer, Capsule, Script } from "scripting"

const THEME_NAME: "period" | "mint" | "blue" = "period"

const THEMES = {
  period: {
    background: { colors: ["#23509A", "#397FC8"], startPoint: "top", endPoint: "bottom" },
    text: "#FFFFFF",
    sub: "rgba(255,255,255,0.7)",
    accent: "#FFE27A",
    bar: "rgba(255,255,255,0.85)",
    track: "rgba(255,255,255,0.2)",
    warn: "#FFB4A8",
  },
  mint: {
    background: { colors: ["#6EB3A0", "#8E836D", "#9C2B1D"], startPoint: "top", endPoint: "bottom" },
    text: "#FFFFFF",
    sub: "rgba(255,255,255,0.72)",
    accent: "#D6F3EA",
    bar: "rgba(255,255,255,0.85)",
    track: "rgba(255,255,255,0.2)",
    warn: "#FFD9A8",
  },
  blue: {
    background: {
      colors: ["rgba(16, 36, 86, 0.80)", "rgba(8, 18, 44, 0.84)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    text: "#F3F7FF",
    sub: "rgba(243,247,255,0.55)",
    accent: "#FFC46B",
    bar: "#7FD3FF",
    track: "rgba(243,247,255,0.15)",
    warn: "#FF5A45",
  },
}
const T = THEMES[THEME_NAME]

type Cat = "식비" | "카페" | "교통" | "쇼핑" | "생활" | "기타"
type Rec = { id: string; date: string; amount: number; cat: Cat; memo: string; at: number }
type Data = { records: Rec[]; budget: number }

const CATS: { name: Cat; emoji: string }[] = [
  { name: "식비", emoji: "🍚" },
  { name: "카페", emoji: "☕" },
  { name: "교통", emoji: "🚌" },
  { name: "쇼핑", emoji: "🛍️" },
  { name: "생활", emoji: "🏠" },
  { name: "기타", emoji: "📦" },
]
const emojiOf = (c: Cat) => CATS.find((x) => x.name === c)?.emoji ?? "📦"

const FILE = () => FileManager.appGroupDocumentsDirectory + "/money_log.json"

async function loadData(): Promise<Data> {
  try {
    const d = JSON.parse(await FileManager.readAsString(FILE())) as Data
    return { records: d.records || [], budget: d.budget || 0 }
  } catch (e) {
    return { records: [], budget: 0 }
  }
}

const pad = (n: number) => (n < 10 ? "0" + n : "" + n)
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const monthOf = (k: string) => k.slice(0, 7)

function won(n: number): string {
  const s = String(Math.round(Math.abs(n)))
  const body = s.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return (n < 0 ? "-" : "") + body
}

function monthStats(d: Data, today = keyOf(new Date())) {
  const month = monthOf(today)
  const inMonth = d.records.filter((r) => monthOf(r.date) === month)
  const monthTotal = inMonth.reduce((a, r) => a + r.amount, 0)
  const todayTotal = inMonth.filter((r) => r.date === today).reduce((a, r) => a + r.amount, 0)
  const byCat = CATS.map((c) => ({
    ...c,
    total: inMonth.filter((r) => r.cat === c.name).reduce((a, r) => a + r.amount, 0),
  }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total)
  const [y, m, dd] = today.split("-").map(Number)
  const daysInMonth = new Date(y, m, 0).getDate()
  const daysLeft = daysInMonth - dd + 1
  const left = d.budget > 0 ? d.budget - monthTotal : 0
  const perDay = d.budget > 0 ? Math.max(0, Math.floor(left / daysLeft)) : 0
  const recent = [...d.records].sort((a, b) => b.at - a.at)
  return { month: m, monthTotal, todayTotal, byCat, left, perDay, recent, budget: d.budget }
}

const family = Widget.family as string
const openURL = Script.createRunURLScheme(Script.name || "money")

function Summary({ st }: { st: ReturnType<typeof monthStats> }) {
  return (
    <VStack alignment="leading" spacing={3}>
      <Text font={12} fontWeight="heavy" foregroundStyle={T.sub}>{`💸 ${st.month}월`}</Text>
      <Text
        font={24}
        fontWeight="bold"
        foregroundStyle={T.text}
        lineLimit={1}
      >{`${won(st.monthTotal)}원`}</Text>
      <Text font={11} foregroundStyle={T.sub}>{`오늘 ${won(st.todayTotal)}원`}</Text>
      {st.budget > 0 ? (
        <Text font={11} fontWeight="semibold" foregroundStyle={st.left < 0 ? T.warn : T.accent} lineLimit={1}>
          {st.left < 0 ? `예산 ${won(-st.left)}원 초과` : `남음 ${won(st.left)} · 하루 ${won(st.perDay)}`}
        </Text>
      ) : null}
    </VStack>
  )
}

function Bars({ st, max }: { st: ReturnType<typeof monthStats>; max: number }) {
  const top = st.byCat.slice(0, max)
  const biggest = top.length ? top[0].total : 1
  const W = 70
  if (!top.length)
    return (
      <Text font={11} foregroundStyle={T.sub}>
        기록 없음
      </Text>
    )
  return (
    <VStack alignment="leading" spacing={5}>
      {top.map((c) => (
        <HStack spacing={5}>
          <Text font={11}>{c.emoji}</Text>
          <HStack spacing={0}>
            <Capsule fill={T.bar} frame={{ width: Math.max(3, (c.total / biggest) * W), height: 6 }} />
            <Spacer frame={{ width: W - Math.max(3, (c.total / biggest) * W) }} />
          </HStack>
          <Text font={10} foregroundStyle={T.sub} lineLimit={1}>
            {won(c.total)}
          </Text>
        </HStack>
      ))}
    </VStack>
  )
}

function Recent({ st, max }: { st: ReturnType<typeof monthStats>; max: number }) {
  return (
    <VStack alignment="leading" spacing={4}>
      {st.recent.slice(0, max).map((r) => (
        <HStack spacing={5}>
          <Text font={11}>{emojiOf(r.cat)}</Text>
          <Text font={12} foregroundStyle={T.text} lineLimit={1}>
            {r.memo || r.cat}
          </Text>
          <Spacer />
          <Text font={11} foregroundStyle={T.sub}>
            {r.date.slice(5).replace("-", "/")}
          </Text>
          <Text font={12} fontWeight="semibold" foregroundStyle={T.text}>
            {won(r.amount)}
          </Text>
        </HStack>
      ))}
    </VStack>
  )
}

async function run() {
  const st = monthStats(await loadData())
  const frame = { maxWidth: "infinity", maxHeight: "infinity", alignment: "topLeading" } as any

  let view
  if (family === "accessoryInline") {
    view = <Text>{`💸 ${won(st.monthTotal)}원`}</Text>
  } else if (family.startsWith("accessory")) {
    view = (
      <VStack alignment="leading">
        <Text font={11}>{`${st.month}월`}</Text>
        <Text font={14} fontWeight="bold">
          {won(st.monthTotal)}
        </Text>
      </VStack>
    )
  } else if (family === "systemSmall") {
    view = (
      <VStack padding={14} frame={frame} background={T.background as any} widgetURL={openURL}>
        <Summary st={st} />
        <Spacer />
      </VStack>
    )
  } else if (family === "systemMedium") {
    view = (
      <HStack spacing={14} padding={14} frame={frame} background={T.background as any} widgetURL={openURL}>
        <VStack alignment="leading">
          <Summary st={st} />
          <Spacer />
        </VStack>
        <Spacer />
        <VStack alignment="leading">
          <Bars st={st} max={4} />
          <Spacer />
        </VStack>
      </HStack>
    )
  } else {
    view = (
      <VStack
        alignment="leading"
        spacing={12}
        padding={16}
        frame={frame}
        background={T.background as any}
        widgetURL={openURL}
      >
        <HStack alignment="top">
          <Summary st={st} />
          <Spacer />
          <Bars st={st} max={6} />
        </HStack>
        <Recent st={st} max={6} />
        <Spacer />
      </VStack>
    )
  }

  const next = new Date()
  next.setDate(next.getDate() + 1)
  next.setHours(0, 1, 0, 0)
  Widget.present(view, { policy: "after", date: next } as any)
}

run()
