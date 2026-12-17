import {
  Navigation,
  NavigationStack,
  NavigationLink,
  List,
  Section,
  Text,
  Button,
  DatePicker,
  Toggle,
  TextField,
  HStack,
  VStack,
  Spacer,
  Script,
  Widget,
  useState,
} from "scripting"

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

function shortDate(k: string): string {
  const d = fromKey(k)
  return `${d.getMonth() + 1}/${d.getDate()}`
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

const MON: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
}

function validKey(y: number, m: number, d: number): string | null {
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null
  const dt = new Date(y, m - 1, d)
  if (dt.getMonth() !== m - 1) return null
  return toKey(dt)
}

function parseDateLine(line: string): string | null {
  const s = line.trim()
  if (!s) return null
  let m: RegExpMatchArray | null
  let k: string | null
  m = s.match(/(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/)
  if (m && (k = validKey(+m[1], +m[2], +m[3]))) return k
  m = s.match(/(\d{1,2})\s+([A-Za-z]{3,})\.?,?\s+(\d{4})/)
  if (
    m &&
    MON[m[2].slice(0, 3).toLowerCase()] &&
    (k = validKey(+m[3], MON[m[2].slice(0, 3).toLowerCase()], +m[1]))
  )
    return k
  m = s.match(/([A-Za-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/)
  if (
    m &&
    MON[m[1].slice(0, 3).toLowerCase()] &&
    (k = validKey(+m[3], MON[m[1].slice(0, 3).toLowerCase()], +m[2]))
  )
    return k
  m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (m && (k = validKey(+m[3], +m[1], +m[2]))) return k
  return null
}

function importStarts(
  list: Period[],
  text: string,
): { list: Period[]; added: number; failed: string[]; merged: string[] } {
  const found: string[] = []
  const re = /(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    const k = validKey(+m[1], +m[2], +m[3])
    if (k) found.push(k)
  }
  const failed: string[] = []
  if (found.length === 0) {
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue
      const k = parseDateLine(line)
      if (k) found.push(k)
      else failed.push(line.trim())
    }
  }
  const uniq = Array.from(new Set(found)).sort()
  const kept: string[] = []
  const merged: string[] = []
  for (const k of uniq) {
    const prev = kept[kept.length - 1]
    if (prev && dayDiff(prev, k) <= 3) {
      merged.push(prev)
      kept[kept.length - 1] = k
    } else kept.push(k)
  }
  let out = list
  let added = 0
  for (const k of kept) {
    if (out.some((p) => Math.abs(dayDiff(p.start, k)) <= 3)) continue
    out = [...out, { start: k, end: null }]
    added++
  }
  out = out.sort((a, b) => (a.start < b.start ? -1 : 1))
  return { list: out, added, failed, merged }
}

const keyToMs = (k: string) => fromKey(k).getTime()
const msToKey = (ms: number) => toKey(new Date(ms))

function fullDate(k: string) {
  const d = fromKey(k)
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`
}

function upsert(list: Period[], np: Period, replaceStart: string | null): Period[] {
  const npEnd = np.end || np.start
  const others = list.filter((x) => {
    if (x.start === np.start || x.start === replaceStart) return false
    const xEnd = x.end || x.start
    return xEnd < np.start || x.start > npEnd
  })
  return [...others, np]
}

function EditView({
  period,
  onSave,
  onDelete,
}: {
  period: Period
  onSave: (p: Period) => void
  onDelete: () => void
}) {
  const dismiss = Navigation.useDismiss()
  const [start, setStart] = useState(keyToMs(period.start))
  const [hasEnd, setHasEnd] = useState(!!period.end)
  const [end, setEnd] = useState(keyToMs(period.end || period.start))
  const startKey = msToKey(start)
  const endKey = msToKey(end)
  const invalid = hasEnd && endKey < startKey

  return (
    <List navigationTitle="기록 고치기">
      <Section>
        <DatePicker title="시작한 날" value={start} onChanged={setStart} displayedComponents={["date"]} />
        <Toggle title="끝난 날 있음" value={hasEnd} onChanged={setHasEnd} />
        {hasEnd ? (
          <DatePicker title="끝난 날" value={end} onChanged={setEnd} displayedComponents={["date"]} />
        ) : null}
        {invalid ? <Text foregroundStyle="systemRed">끝난 날이 시작한 날보다 빨라!</Text> : null}
      </Section>
      <Section>
        <Button
          title="저장"
          action={() => {
            if (invalid) return
            onSave({ start: startKey, end: hasEnd ? endKey : null })
            dismiss()
          }}
        />
        <Button
          title="이 기록 삭제"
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

function ImportView({ periods, onImport }: { periods: Period[]; onImport: (l: Period[]) => void }) {
  const [text, setText] = useState("")
  const [result, setResult] = useState("")
  return (
    <List navigationTitle="예전 기록 가져오기">
      <Section
        footer={
          <Text>
            파일 앱 → iCloud Drive → Shortcuts → CycleTracker → period_log.txt 열어서 전체 복사 → 붙여넣기!
          </Text>
        }
      >
        <TextField title="여기에 붙여넣기" value={text} onChanged={setText} />
      </Section>
      <Section>
        <Button
          title="가져오기"
          action={() => {
            const r = importStarts(periods, text)
            onImport(r.list)
            setResult(
              `✓ ${r.added}개 추가됨` +
                (r.merged.length ? ` · 3일 안쪽 겹친 날짜 합침: ${r.merged.map(shortDate).join(", ")}` : "") +
                (r.failed.length ? ` · 못 읽은 줄: ${r.failed.slice(0, 3).join(" / ")}` : ""),
            )
            setText("")
          }}
        />
        {result ? <Text>{result}</Text> : null}
      </Section>
    </List>
  )
}

function App({ initial }: { initial: Period[] }) {
  const [periods, setPeriods] = useState<Period[]>(initial)
  const today = todayKey()
  const st = computeStats(periods, today)

  const last = periods[periods.length - 1]
  const ongoing = last && !last.end ? last : null

  const [start, setStart] = useState(ongoing ? keyToMs(ongoing.start) : Date.now())
  const [hasEnd, setHasEnd] = useState(false)
  const [end, setEnd] = useState(Date.now())
  const [msg, setMsg] = useState("")

  const startKey = msToKey(start)
  const endKey = msToKey(end)
  const invalid = hasEnd && endKey < startKey
  const future = startKey > today || (hasEnd && endKey > today)

  async function update(next: Period[]) {
    await savePeriods(next)
    setPeriods(await loadPeriods())
    Widget.reloadAll()
  }

  async function saveLog() {
    if (invalid || future) return
    const editingOngoing = ongoing && Math.abs(dayDiff(ongoing.start, startKey)) <= 7
    await update(
      upsert(
        periods,
        { start: startKey, end: hasEnd ? endKey : null },
        editingOngoing ? ongoing!.start : null,
      ),
    )
    setMsg(
      hasEnd
        ? `✓ ${shortDate(startKey)} ~ ${shortDate(endKey)} 저장!`
        : `✓ ${shortDate(startKey)} 시작 저장!`,
    )
    setStart(Date.now())
    setEnd(Date.now())
    setHasEnd(false)
  }

  return (
    <NavigationStack>
      <List navigationTitle="🩸 Log Period">
        <Section header={<Text>시작한 날</Text>}>
          <DatePicker title="시작한 날" value={start} onChanged={setStart} displayedComponents={["date"]} />
        </Section>

        <Section header={<Text>끝난 날</Text>}>
          <Toggle title="끝났어" value={hasEnd} onChanged={setHasEnd} />
          {hasEnd ? (
            <DatePicker title="끝난 날" value={end} onChanged={setEnd} displayedComponents={["date"]} />
          ) : null}
        </Section>

        <Section>
          {invalid ? <Text foregroundStyle="systemRed">끝난 날이 시작한 날보다 빨라!</Text> : null}
          {future ? <Text foregroundStyle="systemRed">미래 날짜는 기록 못 해!</Text> : null}
          <Button
            title={
              hasEnd
                ? `저장 (${shortDate(startKey)} ~ ${shortDate(endKey)})`
                : `저장 (${shortDate(startKey)} 시작)`
            }
            action={saveLog}
          />
          {msg ? <Text foregroundStyle="systemGreen">{msg}</Text> : null}
        </Section>

        <Section header={<Text>My Cycle Today</Text>}>
          <HStack>
            <Text font={34}>{st.phaseEmoji}</Text>
            <VStack alignment="leading">
              <Text font="title3" fontWeight="bold">
                {st.hasData ? `Day ${st.currentDay} · ${st.phaseLabel}` : "아직 기록이 없어"}
              </Text>
              {st.nextStart ? (
                <Text foregroundStyle="secondaryLabel">
                  {st.daysToNext >= 0
                    ? `Next period ${fullDate(st.nextStart)} (D-${st.daysToNext})`
                    : `예정일에서 ${-st.daysToNext}일 지남`}
                </Text>
              ) : null}
            </VStack>
          </HStack>
          <HStack>
            <Text>평균 주기</Text>
            <Spacer />
            <Text fontWeight="bold">{`${st.avgCycle}일${st.cycleCount ? ` (최근 ${st.cycleCount}번)` : " (기본값)"}`}</Text>
          </HStack>
          <HStack>
            <Text>평균 기간</Text>
            <Spacer />
            <Text fontWeight="bold">{`${st.avgDuration}일${st.durationCount ? ` (최근 ${st.durationCount}번)` : " (기본값)"}`}</Text>
          </HStack>
        </Section>

        <Section header={<Text>{`기록 ${periods.length}개 · 눌러서 고치기`}</Text>}>
          <NavigationLink destination={<ImportView periods={periods} onImport={(l) => update(l)} />}>
            <Text>📥 예전 단축어 기록 가져오기</Text>
          </NavigationLink>
          {[...periods].reverse().map((p, idx, arr) => {
            const prev = arr[idx + 1]
            const cycle = prev ? dayDiff(prev.start, p.start) : null
            return (
              <NavigationLink
                destination={
                  <EditView
                    period={p}
                    onSave={(np) => update(upsert(periods, np, p.start))}
                    onDelete={() => update(periods.filter((x) => x.start !== p.start))}
                  />
                }
              >
                <VStack alignment="leading">
                  <Text fontWeight="semibold">
                    {p.end
                      ? `${fullDate(p.start)} ~ ${shortDate(p.end)} (${dayDiff(p.start, p.end) + 1}일)`
                      : idx === 0
                        ? `${fullDate(p.start)} ~ 진행 중`
                        : `${fullDate(p.start)} (끝난 날 없음)`}
                  </Text>
                  {cycle !== null ? (
                    <Text font="caption" foregroundStyle="secondaryLabel">{`주기 ${cycle}일`}</Text>
                  ) : null}
                </VStack>
              </NavigationLink>
            )
          })}
        </Section>
      </List>
    </NavigationStack>
  )
}

async function run() {
  try {
    const initial = await loadPeriods()
    await Navigation.present({ element: <App initial={initial} /> })
    Widget.reloadAll()
    Script.exit()
  } catch (e) {
    Script.exit(`⚠️ 에러: ${e}`)
  }
}

run()
