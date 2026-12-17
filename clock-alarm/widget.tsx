import { Widget, VStack, HStack, Text, Link, Spacer, Capsule, Button, Image } from "scripting"
import { SetPageIntent, getPage, PAGE_KEY } from "./app_intents"

const TOGGLE_SHORTCUT = "알람 전환"

const THEME_NAME: "period" | "mint" | "blue" | "smoke" | "ember" | "sunset" = "period"

const THEMES = {
  period: {
    background: { colors: ["#23509A", "#397FC8"], startPoint: "top", endPoint: "bottom" },
    title: "#FFFFFF",
    text: "#FFFFFF",
    sub: "rgba(255,255,255,0.72)",
    off: "rgba(255,255,255,0.45)",
    onPill: "#FFFFFF",
    onText: "#23509A",
    offPill: "rgba(255,255,255,0.22)",
  },
  mint: {
    background: { colors: ["#6EB3A0", "#8E836D", "#9C2B1D"], startPoint: "top", endPoint: "bottom" },
    title: "#FFFFFF",
    text: "#FFFFFF",
    sub: "rgba(255,255,255,0.7)",
    off: "rgba(255,255,255,0.4)",
    onPill: "#FFFFFF",
    onText: "#9C2B1D",
    offPill: "rgba(255,255,255,0.18)",
  },
  blue: {
    background: {
      colors: ["rgba(16, 36, 86, 0.80)", "rgba(8, 18, 44, 0.84)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FF8A3D",
    text: "#F3F7FF",
    sub: "rgba(243,247,255,0.55)",
    off: "rgba(243,247,255,0.35)",
    onPill: "#FF7A3A",
    onText: "#FFFFFF",
    offPill: "rgba(243,247,255,0.14)",
  },
  smoke: {
    background: {
      colors: ["rgba(18, 12, 10, 0.55)", "rgba(10, 12, 16, 0.62)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FF8A3D",
    text: "#FFFFFF",
    sub: "rgba(255,255,255,0.55)",
    off: "rgba(255,255,255,0.35)",
    onPill: "#FF8A3D",
    onText: "#FFFFFF",
    offPill: "rgba(255,255,255,0.14)",
  },
  ember: {
    background: {
      colors: ["rgba(255, 140, 60, 0.90)", "rgba(214, 46, 26, 0.92)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FFF4E6",
    text: "#FFFFFF",
    sub: "rgba(255,255,255,0.7)",
    off: "rgba(255,255,255,0.45)",
    onPill: "#FFFFFF",
    onText: "#E2481C",
    offPill: "rgba(255,255,255,0.22)",
  },
  sunset: {
    background: {
      colors: ["rgba(232, 72, 40, 0.88)", "rgba(150, 60, 110, 0.86)", "rgba(40, 96, 200, 0.88)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FFFFFF",
    text: "#FFFFFF",
    sub: "rgba(255,255,255,0.65)",
    off: "rgba(255,255,255,0.45)",
    onPill: "#FFE27A",
    onText: "#7A2A10",
    offPill: "rgba(255,255,255,0.2)",
  },
}
const T = THEMES[THEME_NAME]

const MAX_ROWS: Record<string, number> = {
  systemSmall: 3,
  systemMedium: 3,
  systemLarge: 8,
  systemExtraLarge: 8,
}

type AlarmRow = { label: string; time: string; on: boolean; minutes: number }
const FILE = () => FileManager.appGroupDocumentsDirectory + "/clock_alarms.json"
const family = Widget.family as string

const toggleURL = (label: string, nextOn: boolean) =>
  `shortcuts://run-shortcut?name=${encodeURIComponent(TOGGLE_SHORTCUT)}&input=text&text=${encodeURIComponent(`${label}|${nextOn ? "on" : "off"}`)}`

function ago(ms: number) {
  const m = Math.round((Date.now() - ms) / 60000)
  if (m < 1) return "방금"
  if (m < 60) return `${m}분 전`
  const h = Math.round(m / 60)
  return h < 24 ? `${h}시간 전` : `${Math.round(h / 24)}일 전`
}

function nextOn(rows: AlarmRow[]) {
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const on = rows.filter((r) => r.on)
  if (!on.length) return null
  const later = on.filter((r) => r.minutes > nowMin)
  const r = later.length ? later[0] : on[0]
  let diff = r.minutes - nowMin
  if (diff <= 0) diff += 24 * 60
  return { r, h: Math.floor(diff / 60), m: diff % 60 }
}

function Row({ r, big }: { r: AlarmRow; big: boolean }) {
  if (!big) {
    return (
      <HStack spacing={6}>
        <Link url={toggleURL(r.label, !r.on)}>
          <Image
            systemName={r.on ? "bell.fill" : "bell.slash"}
            font={13}
            foregroundStyle={r.on ? T.text : T.off}
            padding={{ trailing: 2, top: 2, bottom: 2 }}
          />
        </Link>
        <Text font={15} fontWeight="semibold" foregroundStyle={r.on ? T.text : T.off}>
          {r.time}
        </Text>
        <Text font={10} foregroundStyle={r.on ? T.sub : T.off} lineLimit={1}>
          {r.label}
        </Text>
        <Spacer />
      </HStack>
    )
  }
  return (
    <HStack spacing={8}>
      <Link url={toggleURL(r.label, !r.on)}>
        <Text
          font={10}
          fontWeight="heavy"
          foregroundStyle={r.on ? T.onText : T.off}
          padding={{ horizontal: 9, vertical: 4 }}
          background={<Capsule fill={r.on ? T.onPill : T.offPill} />}
        >
          {r.on ? "ON" : "OFF"}
        </Text>
      </Link>
      <Text font={22} fontWeight="semibold" foregroundStyle={r.on ? T.text : T.off}>
        {r.time}
      </Text>
      <Text font={11} foregroundStyle={T.sub} lineLimit={1}>
        {r.label}
      </Text>
      <Spacer />
    </HStack>
  )
}

async function run() {
  let rows: AlarmRow[] = []
  let updatedAt = 0
  try {
    const data = JSON.parse(await FileManager.readAsString(FILE()))
    rows = data.rows || []
    updatedAt = data.updatedAt || 0
  } catch (e) {}

  if (family.startsWith("accessory")) {
    const n = nextOn(rows)
    Widget.present(<Text>{n ? `⏰ ${n.r.time}` : "⏰ 꺼짐"}</Text>)
    return
  }

  const n = nextOn(rows)
  const max = MAX_ROWS[family] ?? 3
  const pages = Math.max(1, Math.ceil(rows.length / max))
  let page = getPage()
  if (page > pages - 1) {
    page = pages - 1
    Storage.set(PAGE_KEY, page)
  }
  const shown = rows.slice(page * max, page * max + max)
  const view = (
    <VStack
      alignment="leading"
      spacing={family === "systemSmall" ? 5 : 6}
      padding={family === "systemSmall" ? 12 : 14}
      frame={{ maxWidth: "infinity", maxHeight: "infinity", alignment: "topLeading" }}
      background={T.background as any}
    >
      <HStack>
        <Text font={13} fontWeight="heavy" foregroundStyle={T.title}>
          ALARM
        </Text>
        <Spacer />
        {pages > 1 ? (
          <HStack spacing={10}>
            <Button intent={SetPageIntent(page > 0 ? page - 1 : pages - 1)} buttonStyle="plain">
              <Image systemName="chevron.up" font={13} fontWeight="bold" foregroundStyle={T.text} />
            </Button>
            <Text font={10} fontWeight="semibold" foregroundStyle={T.sub}>{`${page + 1}/${pages}`}</Text>
            <Button intent={SetPageIntent(page < pages - 1 ? page + 1 : 0)} buttonStyle="plain">
              <Image systemName="chevron.down" font={13} fontWeight="bold" foregroundStyle={T.text} />
            </Button>
          </HStack>
        ) : (
          <Text font={11} fontWeight="semibold" foregroundStyle={T.sub} lineLimit={1}>
            {n ? (n.h ? `${n.h}시간 ${n.m}분 뒤` : `${n.m}분 뒤`) : "다 꺼짐"}
          </Text>
        )}
      </HStack>
      <Spacer frame={{ height: 2 }} />
      {rows.length === 0 ? (
        <Text font={12} foregroundStyle={T.sub}>
          단축어 "알람 보내기"를 한 번 실행해줘!
        </Text>
      ) : (
        shown.map((r) => <Row r={r} big={family !== "systemSmall"} />)
      )}
      <Spacer />
      {updatedAt ? (
        <Text font={9} foregroundStyle={T.off} lineLimit={1}>
          {pages > 1 && n ? `다음 ${n.r.time} · ${ago(updatedAt)} 갱신` : `${ago(updatedAt)} 갱신`}
        </Text>
      ) : null}
    </VStack>
  )

  Widget.present(view, { policy: "after", date: new Date(Date.now() + 10 * 60 * 1000) } as any)
}

run()
