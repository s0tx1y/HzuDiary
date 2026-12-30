# 혜주어리

캘린더처럼 일정을 정리하고 다이어리처럼 꾸미는 Windows 데스크탑 앱. 창을 닫아도 데스크탑 펫이 남아 일정을 알려준다.

- `npm start` 실행 · `npm test` 날짜/알림 계산 점검 · `npm run test:app` 실제 앱 점검 · `npm run build` 설치 파일(`release/`)
- 데이터: `%APPDATA%/혜주어리/diary.json` (직전 저장본은 `.bak`), 커스텀 스티커는 같은 폴더의 `stickers/`, 되돌리기 직전의 자동 백업은 `backups/`

| 파일 | 역할 |
| --- | --- |
| `main.js` | 창, 트레이, 저장, 알림 스케줄, 펫 창 이동 |
| `src/core.js` | 반복·알림·문장 계산 (테스트 대상) |
| `src/backup.js` | 백업 파일(`.hyeju`) 묶기와 풀기 |
| `src/art.js` | 스티커, 테이프, 테마, 펫 그림. 새 스티커/테마는 여기에 추가 |
| `src/calendar.js` · `src/decor.js` · `src/settings.js` | 달력 · 꾸미기 편집기 · 설정창 |
| `src/guide.js` | 첫 만남(이름 묻기)과 튜토리얼 |
| `build/installer.nsh` | 설치 창 디자인 (배경 그림은 `npm run icon`이 만든다) |
| `src/pet.*` · `src/sound.js` | 펫과 말풍선 · 알림음 |

`src/usagi/`와 `src/chiikawa/`의 그림은 개인용으로 넣은 것이라, 이 그림이 든 설치 파일은 배포하지 않는다. 나눠줄 때는 두 폴더와 `src/art.js`의 `usagi`, `CHI` 항목을 뺀다.

공휴일은 `src/core.js`의 `holidays`가 계산한다. 선거일과 임시공휴일은 `EXTRA`에 직접 적는다.

글꼴은 모두 SIL OFL 라이선스이며 `src/fonts`에 라이선스 파일이 함께 있다.
