import { Widget, VStack, HStack, Text, Spacer, Script } from "scripting"

const THEME_NAME: "blue" | "smoke" | "ember" | "sunset" = "blue"

const THEMES = {
  blue: {
    background: {
      colors: ["rgba(16, 36, 86, 0.80)", "rgba(8, 18, 44, 0.84)"],
      startPoint: "topLeading",
      endPoint: "bottomTrailing",
    },
    title: "#FF8A3D",
    text: "#F3F7FF",
    sub: "rgba(243, 247, 255, 0.55)",
    big: "#FFC46B",
    today: "#FF5A45",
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
    big: "#7FDBF5",
    today: "#FF5A45",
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
    big: "#FFFFFF",
    today: "#FFE27A",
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
    big: "#FFE27A",
    today: "#FFE27A",
  },
}
const T = THEMES[THEME_NAME]

type DDay = { id: string; title: string; date: string; emoji: string }
const FILE = () => FileManager.appGroupDocumentsDirectory + "/dday_list.json"

const pad = (n: number) => (n < 10 ? "0" + n : "" + n)
const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const dayDiff = (a: string, b: string) => {
  const [y1, m1, d1] = a.split("-").map(Number)
  const [y2, m2, d2] = b.split("-").map(Number)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000)
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const shortDate = (k: string) => {
  const [y, m, d] = k.split("-").map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

function info(d: DDay) {
  const n = dayDiff(toKey(new Date()), d.date)
  return { n, label: n > 0 ? `D-${n}` : n === 0 ? "D-Day" : `D+${-n}` }
}

function sortList(list: DDay[]): DDay[] {
  const today = toKey(new Date())
  return [...list].sort((a, b) => {
    const da = dayDiff(today, a.date)
    const db = dayDiff(today, b.date)
    if (da >= 0 !== db >= 0) return da >= 0 ? -1 : 1
    return da >= 0 ? da - db : db - da
  })
}

const family = Widget.family as string
const openURL = Script.createRunURLScheme(Script.name || "dday")

function Empty() {
  return (
    <VStack
      spacing={4}
      frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
      background={T.background as any}
      widgetURL={openURL}
    >
      <Text font={28}>📅</Text>
      <Text font={13} fontWeight="bold" foregroundStyle={T.text}>
        디데이 추가하기
      </Text>
      <Text font={10} foregroundStyle={T.sub}>
        눌러서 날짜 넣어줘!
      </Text>
    </VStack>
  )
}

function SmallWidget({ d }: { d: DDay }) {
  const x = info(d)
  return (
    <VStack
      alignment="leading"
      spacing={2}
      padding={14}
      frame={{ maxWidth: "infinity", maxHeight: "infinity", alignment: "topLeading" }}
      background={T.background as any}
      widgetURL={openURL}
    >
      <HStack spacing={4}>
        <Text font={14}>{d.emoji || "📌"}</Text>
        <Text font={13} fontWeight="heavy" foregroundStyle={T.title} lineLimit={1}>
          {d.title}
        </Text>
      </HStack>
      <Spacer />
      <Text
        font={x.label.length > 5 ? 30 : 36}
        fontWeight="heavy"
        foregroundStyle={x.n === 0 ? T.today : T.big}
        lineLimit={1}
      >
        {x.label}
      </Text>
      <Text font={11} foregroundStyle={T.sub}>
        {shortDate(d.date)}
      </Text>
    </VStack>
  )
}

function ListWidget({ list, max }: { list: DDay[]; max: number }) {
  return (
    <VStack
      alignment="leading"
      spacing={8}
      padding={14}
      frame={{ maxWidth: "infinity", maxHeight: "infinity", alignment: "topLeading" }}
      background={T.background as any}
      widgetURL={openURL}
    >
      <Text font={13} fontWeight="heavy" foregroundStyle={T.title}>
        D-DAY
      </Text>
      {list.slice(0, max).map((d) => {
        const x = info(d)
        return (
          <HStack spacing={8}>
            <Text font={15}>{d.emoji || "📌"}</Text>
            <VStack alignment="leading" spacing={0}>
              <Text font={13} fontWeight="semibold" foregroundStyle={T.text} lineLimit={1}>
                {d.title}
              </Text>
              <Text font={10} foregroundStyle={T.sub}>
                {shortDate(d.date)}
              </Text>
            </VStack>
            <Spacer />
            <Text font={17} fontWeight="heavy" foregroundStyle={x.n === 0 ? T.today : T.big}>
              {x.label}
            </Text>
          </HStack>
        )
      })}
      <Spacer />
    </VStack>
  )
}

function Accessory({ d }: { d: DDay | undefined }) {
  if (!d) return <Text>📅 디데이 없음</Text>
  const x = info(d)
  if (family === "accessoryInline") return <Text>{`${d.emoji || "📌"} ${d.title} ${x.label}`}</Text>
  return (
    <VStack>
      <Text font={10} lineLimit={1}>
        {d.title}
      </Text>
      <Text font={16} fontWeight="bold">
        {x.label}
      </Text>
    </VStack>
  )
}

async function run() {
  let list: DDay[] = []
  try {
    list = JSON.parse(await FileManager.readAsString(FILE())) as DDay[]
  } catch (e) {}
  const sorted = sortList(list)

  let view
  if (family.startsWith("accessory")) view = <Accessory d={sorted[0]} />
  else if (sorted.length === 0) view = <Empty />
  else if (family === "systemSmall") view = <SmallWidget d={sorted[0]} />
  else if (family === "systemMedium") view = <ListWidget list={sorted} max={3} />
  else view = <ListWidget list={sorted} max={7} />

  const next = new Date()
  next.setDate(next.getDate() + 1)
  next.setHours(0, 1, 0, 0)
  Widget.present(view, { policy: "after", date: next } as any)
}

run()
