<div align="center">

<img src="docs/icon.png" width="96" alt="혜주어리 아이콘">

# 혜주어리

**캘린더처럼 정리하고, 다이어리처럼 꾸미는 나만의 데스크탑 일정 앱**

창을 닫아도 우사기가 바탕화면에 남아서 일정을 알려줘요

<img src="docs/walk.webp" width="110" alt="걸어가는 우사기">

[설치하기](#-설치하기) · [기능](#-이런-걸-할-수-있어요) · [사용법](#-처음이라면) · [개발](#-개발)

</div>

<br>

<img src="docs/calendar.webp" alt="혜주어리 달력 화면">

<br>

## 🎀 이런 걸 할 수 있어요

### 🐰 우사기가 알려줘요

<img src="docs/pet.webp" width="300" align="right" alt="일정을 말해주는 우사기">

- 일정 시간이 되면 말풍선으로 알려주고, 10분 뒤에 다시 부를 수도 있어요
- 한 번 누르면 오늘 남은 일정을 말해줘요
- 평소에는 누워 쉬다가 가끔 일어나 산책해요
- 고양이, 곰돌이, 토끼로도 바꿀 수 있어요

<br clear="right">

### ✏️ 마음대로 꾸며요

<img src="docs/decorate.webp" alt="스티커를 붙이는 꾸미기 화면">

- 하치와레, 치이카와, 우사기, 모몽가 스티커와 직접 그린 스티커
- 글씨, 마스킹 테이프, 배경, 내 이미지
- 자석 맞춤, 크기와 회전, 움직이는 효과, 되돌리기

### 🌷 계절마다 옷을 갈아입어요

<img src="docs/themes.webp" alt="봄, 여름, 가을, 깊은 밤 테마">

- 봄, 여름, 가을, 겨울 테마가 달에 맞춰 저절로 바뀌어요
- 달력 캐릭터와 이 달의 문구도 바꿀 수 있어요

### 📔 하루를 남겨요

<img src="docs/mood.webp" width="250" align="right" alt="기분 스티커 고르기">

- 기분 스티커 하나와 한 줄 일기를 적어요
- 고른 기분이 달력에 모여서 한 달이 한눈에 보여요

### 🗓️ 일정도 꼼꼼하게

- 반복 일정, 여러 날 일정, 완료 체크, 메모
- 정시부터 일주일 전까지 원하는 때에 알림
- 공휴일과 대체공휴일 표시
- 파일 하나로 백업하고 되돌리기

<br clear="right">

## 💾 설치하기

1. [**Releases**](../../releases/latest)에서 `Setup` 파일을 내려받아요
2. 실행하면 바로 설치돼요. 쓰던 버전이 있으면 그 위에 설치되고 기록은 그대로 남아요

> Windows가 "PC 보호" 창을 띄우면 **추가 정보 → 실행**을 눌러요. 서명하지 않은 개인용 앱이라 나오는 안내예요.

## 🌱 처음이라면

| 하고 싶은 것 | 방법 |
| --- | --- |
| 일정 추가 | 날짜를 두 번 누르기 또는 <kbd>Ctrl</kbd> + <kbd>N</kbd> |
| 일정 옮기기 | 다른 날짜로 끌어다 놓기 |
| 달 넘기기 | <kbd>PageUp</kbd> / <kbd>PageDown</kbd>, 오늘로 가기는 <kbd>T</kbd> |
| 꾸미기 | 오른쪽 위 **꾸미기** |
| 펫 메뉴 | 펫을 우클릭 |
| 백업 | **설정 → 백업 → 저장** |

일정과 일기는 이 컴퓨터에만 저장돼요. 가끔 백업해서 다른 곳에도 보관해 두세요.

## 🛠 개발

<details>
<summary>펼쳐 보기</summary>

<br>

```bash
npm install
npm start          # 실행
npm test           # 날짜, 알림, 공휴일, 백업 점검
npm run test:app   # 실제 앱 점검
npm run build      # 설치 파일 만들기 (release/)
```

데이터는 `%APPDATA%/혜주어리/diary.json`에 저장돼요. 직전 저장본은 `.bak`, 내 스티커는 `stickers/`, 되돌리기 직전의 자동 백업은 `backups/`에 있어요.

| 파일 | 역할 |
| --- | --- |
| `main.js` | 창, 트레이, 저장, 알림, 백업, 펫 창 이동 |
| `src/core.js` | 반복, 알림, 공휴일, 문장 계산 |
| `src/backup.js` | 백업 파일(`.hyeju`) 묶기와 풀기 |
| `src/art.js` | 스티커, 테이프, 테마, 펫 그림 |
| `src/calendar.js` | 달력, 일정 편집, 하루 기록 |
| `src/decor.js` | 꾸미기 편집기 |
| `src/settings.js` | 설정창 |
| `src/guide.js` | 첫 만남과 튜토리얼 |
| `src/pet.*` · `src/sound.js` | 펫과 말풍선, 알림음 |
| `build/installer.nsh` | 설치 창 디자인 |

공휴일은 `src/core.js`의 `holidays`가 계산해요. 선거일과 임시공휴일은 `EXTRA`에 직접 적어요.

</details>

## 📌 알아두기

- **개인 소장용이에요.** 먼작귀(치이카와) 캐릭터의 권리는 원작자에게 있어요. 저장소와 설치 파일을 공개하거나 나눠주지 마세요.
- 나눠줄 버전을 만들려면 `src/usagi/`, `src/chiikawa/`, `docs/`의 그림과 `src/art.js`의 `usagi`, `CHI` 항목을 빼야 해요.
- 글꼴은 모두 SIL OFL 라이선스이고, 라이선스 파일은 `src/fonts`에 있어요.

<div align="center"><br>오늘도 좋은 하루 보내요 🌙</div>
