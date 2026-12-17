import {
  Navigation,
  NavigationStack,
  NavigationLink,
  List,
  Section,
  Text,
  Button,
  TextField,
  DatePicker,
  HStack,
  VStack,
  Spacer,
  Script,
  Widget,
  useState,
} from "scripting"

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

async function saveData(d: Data) {
  await FileManager.writeAsString(FILE(), JSON.stringify(d))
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

const GUESS: { cat: Cat; words: string[] }[] = [
  {
    cat: "카페",
    words: [
      "커피",
      "카페",
      "라떼",
      "아아",
      "아메리카노",
      "스벅",
      "스타벅스",
      "메가",
      "빽다방",
      "투썸",
      "음료",
      "디저트",
      "케이크",
    ],
  },
  {
    cat: "식비",
    words: [
      "밥",
      "점심",
      "저녁",
      "아침",
      "배달",
      "치킨",
      "피자",
      "마라",
      "떡볶이",
      "편의점",
      "식당",
      "국밥",
      "라면",
      "햄버거",
      "간식",
    ],
  },
  { cat: "교통", words: ["버스", "지하철", "택시", "교통", "기차", "ktx", "주유", "따릉이", "티머니"] },
  { cat: "쇼핑", words: ["옷", "쇼핑", "올리브영", "쿠팡", "무신사", "화장품", "신발", "가방"] },
  { cat: "생활", words: ["다이소", "약", "병원", "통신", "관리비", "월세", "세탁", "생필품", "마트"] },
]

function guessCat(text: string): Cat {
  const t = text.toLowerCase()
  for (const g of GUESS) if (g.words.some((w) => t.includes(w))) return g.cat
  return "기타"
}

function parseLine(line: string): { amount: number; memo: string; cat: Cat } | null {
  const m = line.match(/(\d[\d,]*(?:\.\d+)?)\s*(만|천)?\s*원?/g)
  if (!m) return null
  const last = m[m.length - 1]
  const mm = last.match(/(\d[\d,]*(?:\.\d+)?)\s*(만|천)?/)
  if (!mm) return null
  let amount = Number(mm[1].replace(/,/g, ""))
  if (mm[2] === "만") amount *= 10000
  if (mm[2] === "천") amount *= 1000
  amount = Math.round(amount)
  if (!amount) return null
  const memo = line.replace(last, "").trim()
  return { amount, memo, cat: guessCat(memo) }
}

function CatPicker({ value, onChange }: { value: Cat; onChange: (c: Cat) => void }) {
  return (
    <Section header={<Text>카테고리</Text>}>
      {CATS.map((c) => (
        <Button
          title={`${c.emoji} ${c.name}${value === c.name ? "  ✓" : ""}`}
          action={() => onChange(c.name)}
        />
      ))}
    </Section>
  )
}

function EditView({ rec, onSave, onDelete }: { rec: Rec; onSave: (r: Rec) => void; onDelete: () => void }) {
  const dismiss = Navigation.useDismiss()
  const [amount, setAmount] = useState(String(rec.amount))
  const [memo, setMemo] = useState(rec.memo)
  const [cat, setCat] = useState<Cat>(rec.cat)
  const [date, setDate] = useState(new Date(rec.date + "T12:00:00").getTime())
  return (
    <List navigationTitle="기록 수정">
      <Section>
        <TextField title="금액" value={amount} onChanged={setAmount} />
        <TextField title="메모" value={memo} onChanged={setMemo} />
        <DatePicker title="날짜" value={date} onChanged={setDate} displayedComponents={["date"]} />
      </Section>
      <CatPicker value={cat} onChange={setCat} />
      <Section>
        <Button
          title="저장"
          action={() => {
            const n = Number(amount.replace(/[^\d]/g, ""))
            if (!n) return
            onSave({ ...rec, amount: n, memo: memo.trim(), cat, date: keyOf(new Date(date)) })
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

function App({ initial }: { initial: Data }) {
  const [data, setData] = useState<Data>(initial)
  const [line, setLine] = useState("")
  const [amount, setAmount] = useState("")
  const [memo, setMemo] = useState("")
  const [cat, setCat] = useState<Cat>("식비")
  const [budgetText, setBudgetText] = useState(initial.budget ? String(initial.budget) : "")
  const [msg, setMsg] = useState("")
  const st = monthStats(data)

  async function update(next: Data) {
    await saveData(next)
    setData(next)
    Widget.reloadAll()
  }

  async function add(a: number, m: string, c: Cat) {
    const rec: Rec = {
      id: String(Date.now()),
      date: keyOf(new Date()),
      amount: a,
      cat: c,
      memo: m,
      at: Date.now(),
    }
    await update({ ...data, records: [...data.records, rec] })
    setMsg(`✓ ${emojiOf(c)} ${m || c} ${won(a)}원`)
  }

  return (
    <NavigationStack>
      <List navigationTitle={`💸 ${st.month}월 가계부`}>
        <Section
          header={<Text>한 줄 입력</Text>}
          footer={<Text>예: 커피 4500 / 점심 1.2만. 카테고리는 메모로 자동 분류</Text>}
        >
          <TextField title="커피 4500" value={line} onChanged={setLine} />
          <Button
            title="기록"
            action={async () => {
              const p = parseLine(line)
              if (!p) {
                setMsg("금액을 못 찾음")
                return
              }
              await add(p.amount, p.memo, p.cat)
              setLine("")
            }}
          />
          {msg ? <Text>{msg}</Text> : null}
        </Section>

        <Section header={<Text>직접 입력</Text>}>
          <TextField title="금액" value={amount} onChanged={setAmount} />
          <TextField title="메모 (선택)" value={memo} onChanged={setMemo} />
        </Section>
        <CatPicker value={cat} onChange={setCat} />
        <Section>
          <Button
            title={`${emojiOf(cat)} ${cat}으로 기록`}
            action={async () => {
              const n = Number(amount.replace(/[^\d]/g, ""))
              if (!n) {
                setMsg("금액을 적어줘")
                return
              }
              await add(n, memo.trim(), cat)
              setAmount("")
              setMemo("")
            }}
          />
        </Section>

        <Section header={<Text>이번 달</Text>}>
          <HStack>
            <Text>쓴 돈</Text>
            <Spacer />
            <Text fontWeight="bold">{`${won(st.monthTotal)}원`}</Text>
          </HStack>
          <HStack>
            <Text>오늘</Text>
            <Spacer />
            <Text fontWeight="bold">{`${won(st.todayTotal)}원`}</Text>
          </HStack>
          {st.budget > 0 ? (
            <HStack>
              <Text>남은 예산</Text>
              <Spacer />
              <Text fontWeight="bold">{`${won(st.left)}원 · 하루 ${won(st.perDay)}원`}</Text>
            </HStack>
          ) : null}
          {st.byCat.map((c) => (
            <HStack>
              <Text>{`${c.emoji} ${c.name}`}</Text>
              <Spacer />
              <Text>{`${won(c.total)}원`}</Text>
            </HStack>
          ))}
        </Section>

        <Section header={<Text>한 달 예산</Text>} footer={<Text>비워두고 저장하면 예산 없이 씀</Text>}>
          <TextField title="예: 500000" value={budgetText} onChanged={setBudgetText} />
          <Button
            title="예산 저장"
            action={async () => {
              const n = Number(budgetText.replace(/[^\d]/g, ""))
              await update({ ...data, budget: n || 0 })
              setMsg(n ? `✓ 예산 ${won(n)}원` : "✓ 예산 없음")
            }}
          />
        </Section>

        <Section header={<Text>{`최근 기록 · 눌러서 수정`}</Text>}>
          {st.recent.slice(0, 30).map((r) => (
            <NavigationLink
              destination={
                <EditView
                  rec={r}
                  onSave={(nr) =>
                    update({ ...data, records: data.records.map((x) => (x.id === r.id ? nr : x)) })
                  }
                  onDelete={() => update({ ...data, records: data.records.filter((x) => x.id !== r.id) })}
                />
              }
            >
              <HStack>
                <Text>{emojiOf(r.cat)}</Text>
                <VStack alignment="leading">
                  <Text>{r.memo || r.cat}</Text>
                  <Text font="caption" foregroundStyle="secondaryLabel">
                    {r.date.slice(5).replace("-", "/")}
                  </Text>
                </VStack>
                <Spacer />
                <Text fontWeight="semibold">{`${won(r.amount)}원`}</Text>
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
    const initial = await loadData()
    await Navigation.present({ element: <App initial={initial} /> })
  } catch (e) {
    await Navigation.present({
      element: (
        <List>
          <Text>{`에러: ${e}`}</Text>
        </List>
      ),
    })
  }
  Widget.reloadAll()
  Script.exit()
}

run()
