import {
  Navigation,
  NavigationStack,
  List,
  Section,
  Text,
  Button,
  HStack,
  Spacer,
  Script,
  Widget,
  useState,
} from "scripting"
import { getGoal, setGoal, GOAL_MIN, GOAL_MAX } from "./app_intents"

function GoalView() {
  const [goal, setGoalState] = useState(getGoal())

  function change(n: number) {
    const next = Math.min(GOAL_MAX, Math.max(GOAL_MIN, n))
    setGoal(next)
    setGoalState(next)
    Widget.reloadAll()
  }

  return (
    <NavigationStack>
      <List navigationTitle="💧 하루 목표">
        <Section footer={<Text>{`${GOAL_MIN}~${GOAL_MAX}컵. 바꾸면 위젯에 바로 반영됨`}</Text>}>
          <HStack>
            <Text font="title2" fontWeight="bold">{`${goal}컵`}</Text>
            <Spacer />
          </HStack>
          <Button title="− 1컵" action={() => change(goal - 1)} />
          <Button title="+ 1컵" action={() => change(goal + 1)} />
        </Section>
      </List>
    </NavigationStack>
  )
}

async function run() {
  await Navigation.present({ element: <GoalView /> })
  Script.exit()
}

run()
