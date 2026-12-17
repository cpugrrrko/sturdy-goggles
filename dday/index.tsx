import {
  Navigation,
  NavigationStack,
  NavigationLink,
  List,
  Section,
  Text,
  Button,
  DatePicker,
  TextField,
  HStack,
  VStack,
  Spacer,
  Script,
  Widget,
  useState,
} from "scripting"

type DDay = { id: string; title: string; date: string; emoji: string }

const FILE = () => FileManager.appGroupDocumentsDirectory + "/dday_list.json"

async function loadList(): Promise<DDay[]> {
  try {
    return JSON.parse(await FileManager.readAsString(FILE())) as DDay[]
  } catch (e) {
    return []
  }
}

async function saveList(list: DDay[]) {
  await FileManager.writeAsString(FILE(), JSON.stringify(list))
}

const pad = (n: number) => (n < 10 ? "0" + n : "" + n)
const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const fromKey = (k: string) => {
  const [y, m, d] = k.split("-").map(Number)
  return new Date(y, m - 1, d)
}
const dayDiff = (a: string, b: string) => {
  const [y1, m1, d1] = a.split("-").map(Number)
  const [y2, m2, d2] = b.split("-").map(Number)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000)
}
const dLabel = (date: string) => {
  const n = dayDiff(toKey(new Date()), date)
  return n > 0 ? `D-${n}` : n === 0 ? "D-Day" : `D+${-n}`
}
const fullDate = (k: string) => {
  const d = fromKey(k)
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`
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

function EditView({
  item,
  onSave,
  onDelete,
}: {
  item: DDay
  onSave: (d: DDay) => void
  onDelete: () => void
}) {
  const dismiss = Navigation.useDismiss()
  const [title, setTitle] = useState(item.title)
  const [emoji, setEmoji] = useState(item.emoji)
  const [date, setDate] = useState(fromKey(item.date).getTime())

  return (
    <List navigationTitle="디데이 고치기">
      <Section>
        <TextField title="이름" value={title} onChanged={setTitle} />
        <TextField title="이모지 (선택)" value={emoji} onChanged={setEmoji} />
        <DatePicker title="날짜" value={date} onChanged={setDate} displayedComponents={["date"]} />
      </Section>
      <Section>
        <Button
          title="저장"
          action={() => {
            if (!title.trim()) return
            onSave({ ...item, title: title.trim(), emoji: emoji.trim(), date: toKey(new Date(date)) })
            dismiss()
          }}
        />
        <Button
          title="삭제"
          role="destructive"
          action={() => {
            onDelete()
            dismiss()
          }}
        />
      </Section>
    </List>
  )
}

function App({ initial }: { initial: DDay[] }) {
  const [list, setList] = useState<DDay[]>(initial)
  const [title, setTitle] = useState("")
  const [emoji, setEmoji] = useState("")
  const [date, setDate] = useState(Date.now())
  const [msg, setMsg] = useState("")

  async function update(next: DDay[]) {
    await saveList(next)
    setList(await loadList())
    Widget.reloadAll()
  }

  async function add() {
    if (!title.trim()) {
      setMsg("이름을 적어줘!")
      return
    }
    const item: DDay = {
      id: String(Date.now()),
      title: title.trim(),
      emoji: emoji.trim(),
      date: toKey(new Date(date)),
    }
    await update([...list, item])
    setMsg(`✓ ${item.title} 추가! (${dLabel(item.date)})`)
    setTitle("")
    setEmoji("")
    setDate(Date.now())
  }

  const sorted = sortList(list)

  return (
    <NavigationStack>
      <List navigationTitle="📅 디데이">
        <Section header={<Text>새 디데이</Text>}>
          <TextField title="이름 (예: 여행, 시험)" value={title} onChanged={setTitle} />
          <TextField title="이모지 (선택, 예: ✈️)" value={emoji} onChanged={setEmoji} />
          <DatePicker title="날짜" value={date} onChanged={setDate} displayedComponents={["date"]} />
          <Button title="추가하기" action={add} />
          {msg ? <Text foregroundStyle="systemGreen">{msg}</Text> : null}
        </Section>

        <Section
          header={<Text>{`디데이 ${list.length}개 · 눌러서 고치기`}</Text>}
          footer={<Text>위젯엔 제일 가까운 디데이가 먼저 나와!</Text>}
        >
          {sorted.map((d) => (
            <NavigationLink
              destination={
                <EditView
                  item={d}
                  onSave={(nd) => update(list.map((x) => (x.id === d.id ? nd : x)))}
                  onDelete={() => update(list.filter((x) => x.id !== d.id))}
                />
              }
            >
              <HStack>
                <Text font={22}>{d.emoji || "📌"}</Text>
                <VStack alignment="leading">
                  <Text fontWeight="semibold">{d.title}</Text>
                  <Text font="caption" foregroundStyle="secondaryLabel">
                    {fullDate(d.date)}
                  </Text>
                </VStack>
                <Spacer />
                <Text fontWeight="bold">{dLabel(d.date)}</Text>
              </HStack>
            </NavigationLink>
          ))}
        </Section>
      </List>
    </NavigationStack>
  )
}

async function run() {
  try {
    const initial = await loadList()
    await Navigation.present({ element: <App initial={initial} /> })
    Widget.reloadAll()
    Script.exit()
  } catch (e) {
    Script.exit(`⚠️ 에러: ${e}`)
  }
}

run()
