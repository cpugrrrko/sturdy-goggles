# Scripting 위젯 모음

iPhone / iPad용 [Scripting](https://apps.apple.com/app/id6479691128) 앱 스크립트 백업.

## 목록

| `todo` | 미리 알림 할 일 위젯. 탭해서 완료/취소, 페이지 넘기기
| `period` |  생리 주기 보기 위젯 (Day, 시기, 다음 예정일) 
| `period-log`| 생리 기록 위젯 + 기록 화면 (달력 입력, 기록 수정, 날짜 목록 붙여넣어 가져오기) 
| `water` | 물 마신 양 카운터 (목표 1~12컵 조절, 7일 막대). 위젯 빈 곳을 누르면 목표 설정 화면 
| `dday` | 디데이 위젯 + 추가/수정 화면 
| `plan` | 일정 위젯 (캘린더 + 날짜 있는 할 일 + 디데이) 
| `money` | 가계부 위젯 (이번 달·오늘 쓴 돈, 예산, 카테고리 막대, 최근 기록). 위젯을 누르면 입력 화면 
| `clock-alarm` |  시계 앱 알람 보기/켜고 끄기 (단축어 2개 필요) 
| `brief` | 매일 아침/밤 브리핑 알림 (단축어 + 자동화 필요) 


할 일과 일정은 iOS 미리 알림 / 캘린더를 그대로 쓴다.

## 테마

각 widget.tsx 위쪽의 `THEME_NAME`으로 바꾼다.

- todo, water, dday: `blue` `smoke` `ember` `sunset`
- plan: `mint` `blue` `smoke` `ember` `sunset`
- clock-alarm: `period` `mint` `blue` `smoke` `ember` `sunset`
- money: `period` `mint` `blue`
- period, period-log: 파랑 그라데이션 고정 (`#23509A` → `#397FC8`)

## Alarm

Scripting: 스크립트 이름 → Intent 설정에서 입력 **Text** 켜기.

## **단축어 `알람 보내기`**

1. Find Alarms
2. Repeat with Each (Alarms)
   - Text: `[Label]|[Hours]:[Minutes]|[Is Enabled]`
3. End Repeat
4. Combine Text (New Lines)
5. Scripting · Run Intent Script → `clock-alarm`, 입력: Combined Text

## **단축어 `알람 전환`** (위젯이 `이름|on` 또는 `이름|off`를 넘김)

1. Split Text (Shortcut Input, Custom `|`)
2. Get First Item from Split Text
3. Find Alarms where Label is (First Item)
4. Get Last Item from Split Text
5. If (Last Item) is `on` → Turn Alarms On / Otherwise → Turn Alarms Off / End If
6. Run Shortcut `알람 보내기`
7. Go to Home Screen

## **자동화**: App → Clock → Is Closed → Run Immediately → Run Shortcut `알람 보내기`

## brief 설정

Scripting: 스크립트 이름 → Intent 설정에서 입력 **Text** 켜기.

## **단축어 `브리핑`**

1. Get Current Location
2. Text: `[Latitude],[Longitude]`
3. Scripting · Run Intent Script → `brief`, 입력: Text
4. Show Notification → Run Intent Script 결과

## **자동화**: Time of Day → 22:00 / 07:30 → Run Immediately → Run Shortcut `브리핑`

- 낮 12시 전 실행: 오늘 브리핑, 이후: 내일 브리핑
- 날씨: Open-Meteo (API 키 불필요). 위치를 못 받으면 서울 시청 기준
- 앱에서 직접 실행하면 미리보기 화면과 알림 테스트 버튼이 나옴


