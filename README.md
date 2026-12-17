# Scripting 위젯 모음

iPhone / iPad용 [Scripting](https://apps.apple.com/app/id6479691128) 앱 스크립트 백업.
폴더 하나 = Scripting 스크립트 하나. 폴더 이름 그대로 스크립트를 만들고 안의 파일을 같은 이름으로 넣는다.

## 목록

| 스크립트 | 파일 | 내용 |
|---|---|---|
| `todo` | widget.tsx, app_intents.tsx, index.tsx | 미리 알림 할 일 위젯. 탭해서 완료/취소, 페이지 넘기기, 테마 선택 |
| `period` | widget.tsx, index.tsx | 생리 주기 보기 위젯 (Day, 시기, 다음 예정일) |
| `period-log` | widget.tsx, index.tsx | 생리 기록 위젯 + 기록 화면 (달력 입력, 기록 수정, 날짜 목록 붙여넣어 가져오기) |
| `water` | widget.tsx, app_intents.tsx, index.tsx | 물 마신 양 카운터 (목표 1~12컵 조절, 7일 막대). 위젯 빈 곳을 누르면 목표 설정 화면 |
| `dday` | widget.tsx, index.tsx | 디데이 위젯 + 추가/수정 화면 |
| `plan` | widget.tsx, app_intents.tsx, index.tsx | 일정 위젯 (캘린더 + 날짜 있는 할 일 + 디데이) |
| `clock-alarm` | widget.tsx, app_intents.tsx, intent.tsx, index.tsx | 시계 앱 알람 보기/켜고 끄기 (단축어 2개 필요) |
| `brief` | intent.tsx, index.tsx | 매일 아침/밤 브리핑 알림 (단축어 + 자동화 필요) |

## 공통 설치

1. Scripting에서 새 스크립트를 폴더 이름으로 만든다.
2. 폴더 안 파일을 같은 이름으로 만들고 내용을 붙여넣는다.
3. 앱에서 한 번 실행해서 권한(미리 알림, 캘린더, 위치)을 허용한다.
4. 홈 화면에 Scripting 위젯을 추가하고 스크립트를 고른다.

## 데이터 위치

스크립트끼리 공유하는 데이터는 `FileManager.appGroupDocumentsDirectory`에 저장된다. 기기 사이에는 동기화되지 않는다.

| 파일 | 쓰는 곳 | 읽는 곳 |
|---|---|---|
| `period_log.json` | period-log | period, period-log, brief |
| `dday_list.json` | dday | dday, plan, brief |
| `clock_alarms.json` | clock-alarm (intent) | clock-alarm |

할 일과 일정은 iOS 미리 알림 / 캘린더를 그대로 쓴다.

## 테마

각 widget.tsx 위쪽의 `THEME_NAME`으로 바꾼다.

- todo, water, dday: `blue` `smoke` `ember` `sunset`
- plan: `mint` `blue` `smoke` `ember` `sunset`
- clock-alarm: `period` `mint` `blue` `smoke` `ember` `sunset`
- period, period-log: 파랑 그라데이션 고정 (`#23509A` → `#397FC8`)

## clock-alarm 설정

Scripting: 스크립트 이름 → Intent 설정에서 입력 **Text** 켜기.

시계 앱 알람 레이블은 서로 겹치지 않게 한다.

**단축어 `알람 보내기`**

1. Find Alarms
2. Repeat with Each (Alarms)
   - Text: `[Label]|[Hours]:[Minutes]|[Is Enabled]`
3. End Repeat
4. Combine Text (New Lines)
5. Scripting · Run Intent Script → `clock-alarm`, 입력: Combined Text

**단축어 `알람 전환`** (위젯이 `이름|on` 또는 `이름|off`를 넘김)

1. Split Text (Shortcut Input, Custom `|`)
2. Get First Item from Split Text
3. Find Alarms where Label is (First Item)
4. Get Last Item from Split Text
5. If (Last Item) is `on` → Turn Alarms On / Otherwise → Turn Alarms Off / End If
6. Run Shortcut `알람 보내기`
7. Go to Home Screen

**자동화**: App → Clock → Is Closed → Run Immediately → Run Shortcut `알람 보내기`

## brief 설정

Scripting: 스크립트 이름 → Intent 설정에서 입력 **Text** 켜기.

**단축어 `브리핑`**

1. Get Current Location
2. Text: `[Latitude],[Longitude]`
3. Scripting · Run Intent Script → `brief`, 입력: Text
4. Show Notification → Run Intent Script 결과

**자동화**: Time of Day → 22:00 / 07:30 → Run Immediately → Run Shortcut `브리핑`

- 낮 12시 전 실행: 오늘 브리핑, 이후: 내일 브리핑
- 날씨: Open-Meteo (API 키 불필요). 위치를 못 받으면 서울 시청 기준
- 앱에서 직접 실행하면 미리보기 화면과 알림 테스트 버튼이 나온다

## 개인 데이터

저장소에는 코드만 있다. 기록(생리 날짜, 디데이, 물, 알람 목록)은 각 기기의 Scripting 앱 안에만 저장되고, 할 일·일정은 iOS 미리 알림 / 캘린더에서 읽는다. 설치하면 빈 상태로 시작한다.

## 참고

- Scriptable이 아닌 Scripting 앱 전용 (TSX).
- 위젯 버튼(app_intents.tsx)은 무료 버전에서 동작 확인. AlarmKit 알람은 Pro 기능이라 쓰지 않는다.
