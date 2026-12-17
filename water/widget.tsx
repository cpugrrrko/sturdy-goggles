import { Widget, VStack, HStack, Text, Button, Image, Spacer, Capsule, Script } from "scripting"
import {
  getGoal,
  TapDropIntent,
  ExtraCupIntent,
  loadLog,
  cupsOn,
  streak,
  todayKey,
  daysAgoKey,
} from "./app_intents"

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
    drop: "#7FD3FF",
    empty: "rgba(243, 247, 255, 0.25)",
    done: "#FFC46B",
    bar: "rgba(127, 211, 255, 0.35)",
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
    drop: "#7FDBF5",
    empty: "rgba(255, 255, 255, 0.25)",
    done: "#FFC46B",
    bar: "rgba(127, 219, 245, 0.35)",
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
    drop: "#FFFFFF",
    empty: "rgba(255, 255, 255, 0.3)",
    done: "#FFE27A",
    bar: "rgba(255, 255, 255, 0.35)",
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
    drop: "#FFE27A",
    empty: "rgba(255, 255, 255, 0.3)",
    done: "#FFE27A",
    bar: "rgba(255, 255, 255, 0.35)",
  },
}
const T = THEMES[THEME_NAME]

const family = Widget.family as string
const log = loadLog()
const today = todayKey()
const cups = cupsOn(log, today)
const GOAL = getGoal()
const dropSize = GOAL <= 5 ? 20 : 16
const openURL = Script.createRunURLScheme(Script.name || "water")
const goalMet = cups >= GOAL
const days = streak(log)

function statusText(): string {
  if (cups > GOAL) return `목표 +${cups - GOAL}컵`
  if (goalMet) return days > 1 ? `목표 달성 · 🔥${days}일` : "목표 달성"
  const left = GOAL - cups
  return days > 0 ? `${left}컵 남음 · 🔥${days}일` : `${left}컵 남음`
}

function Drops({ size }: { size: number }) {
  const items = Array.from({ length: GOAL }, (_, i) => i + 1)
  const perRow = GOAL <= 6 ? GOAL : Math.ceil(GOAL / 2)
  const rows: number[][] = []
  for (let i = 0; i < items.length; i += perRow) rows.push(items.slice(i, i + perRow))
  return (
    <VStack alignment="leading" spacing={size * 0.3}>
      {rows.map((row) => (
        <HStack spacing={size * 0.25}>
          {row.map((n) => (
            <Button intent={TapDropIntent(`${today}|${n}|${cups}`)} buttonStyle="plain">
              <Image
                systemName={n <= cups ? "drop.fill" : "drop"}
                font={size}
                foregroundStyle={n <= cups ? (goalMet ? T.done : T.drop) : T.empty}
              />
            </Button>
          ))}
        </HStack>
      ))}
    </VStack>
  )
}

function Header({ size }: { size: number }) {
  return (
    <HStack>
      <Text font={size} fontWeight="heavy" foregroundStyle={T.title}>
        WATER
      </Text>
      <Spacer />
      <Text font={size + 4} fontWeight="bold" foregroundStyle={goalMet ? T.done : T.text}>
        {`${cups}`}
      </Text>
      <Text font={size} fontWeight="semibold" foregroundStyle={T.sub}>{`/${GOAL}`}</Text>
    </HStack>
  )
}

function ExtraButtons() {
  if (!goalMet) return null
  return (
    <HStack spacing={6}>
      {cups > GOAL ? (
        <Button intent={TapDropIntent(`${today}|${cups}|${cups}`)} buttonStyle="plain">
          <Image systemName="minus.circle.fill" font={16} foregroundStyle={T.sub} />
        </Button>
      ) : null}
      <Button intent={ExtraCupIntent(`${today}|${cups}`)} buttonStyle="plain">
        <Image systemName="plus.circle.fill" font={16} foregroundStyle={T.drop} />
      </Button>
    </HStack>
  )
}

function SmallWidget() {
  return (
    <VStack
      alignment="leading"
      spacing={10}
      padding={14}
      frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
      background={T.background as any}
      widgetURL={openURL}
    >
      <Header size={13} />
      <Spacer />
      <Drops size={dropSize} />
      <Spacer />
      <HStack>
        <Text font={11} fontWeight="medium" foregroundStyle={T.sub} lineLimit={1}>
          {statusText()}
        </Text>
        <Spacer />
        <ExtraButtons />
      </HStack>
    </VStack>
  )
}

function WeekBars() {
  const LABEL = ["일", "월", "화", "수", "목", "금", "토"]
  const maxH = 46
  const list = Array.from({ length: 7 }, (_, i) => 6 - i).map((ago) => {
    const k = daysAgoKey(ago)
    const d = new Date()
    d.setDate(d.getDate() - ago)
    return { k, n: cupsOn(log, k), label: LABEL[d.getDay()], isToday: ago === 0 }
  })
  return (
    <HStack spacing={6} alignment="bottom">
      {list.map((x) => (
        <VStack spacing={3}>
          <Capsule
            fill={x.n >= GOAL ? T.done : x.isToday ? T.drop : T.bar}
            frame={{ width: 8, height: Math.max(4, Math.min(1, x.n / GOAL) * maxH) }}
          />
          <Text font={9} foregroundStyle={x.isToday ? T.text : T.sub}>
            {x.label}
          </Text>
        </VStack>
      ))}
    </HStack>
  )
}

function MediumWidget() {
  return (
    <HStack
      spacing={16}
      padding={14}
      frame={{ maxWidth: "infinity", maxHeight: "infinity" }}
      background={T.background as any}
      widgetURL={openURL}
    >
      <VStack alignment="leading" spacing={10}>
        <Header size={13} />
        <Spacer />
        <Drops size={dropSize} />
        <Spacer />
        <HStack>
          <Text font={11} fontWeight="medium" foregroundStyle={T.sub} lineLimit={1}>
            {statusText()}
          </Text>
          <Spacer />
          <ExtraButtons />
        </HStack>
      </VStack>
      <VStack spacing={4}>
        <Spacer />
        <WeekBars />
      </VStack>
    </HStack>
  )
}

function AccessoryWidget() {
  if (family === "accessoryInline") return <Text>{`💧 ${cups}/${GOAL}컵`}</Text>
  return (
    <VStack>
      <Image systemName="drop.fill" font={12} />
      <Text font={16} fontWeight="bold">{`${cups}/${GOAL}`}</Text>
    </VStack>
  )
}

const view = family.startsWith("accessory") ? (
  <AccessoryWidget />
) : family === "systemSmall" ? (
  <SmallWidget />
) : (
  <MediumWidget />
)

const next = new Date()
next.setDate(next.getDate() + 1)
next.setHours(0, 1, 0, 0)
Widget.present(view, { policy: "after", date: next } as any)
