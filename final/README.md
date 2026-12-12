# 최종안 프로토타입 (졸업전시)

설계 문서: `docs/superpowers/specs/2026-12-10-final-prototype-design.md`

주소: https://sanddeut.github.io/test/final/

## 캡처하기

| 주소 | 화면 |
|---|---|
| `?s=1` … `?s=11` | 기본 흐름 (시작 → 호출 완료) |
| `?s=12` | 멈췄을 때 |
| `?s=13` | 기기 뒤로 가기 (방금 한 일 되돌리기) |
| `?s=14` | 지난 대화 보기 |
| `?s=15` | 앱 화면 보기 |
| `?s=16` | 듣는 중 (말로 하기) |
| `&mode=text` | 글로 쓰기 입력 (기본은 `voice`) |
| `&play=1` | 자동 재생 (대본대로 진행) |
| `#s8-text-play` | # 주소로도 같은 기능 (아티팩트 링크용) |

## 키보드

- `Space`: 자동 재생 켜기/끄기
- `←` `→`: 이전/다음 단계
- `1`–`9`, `0`(=10): 해당 화면으로 이동

## 버튼

멈추기, 앱 화면 보기, 지난 대화 보기, 마이크, 보조 버튼, 기기 뒤로 가기는 실제로 눌러서 진행돼요. 돌아오면 그 지점부터 흐름이 이어져요.

## 파일

- `js/script.js` 대사·시각화·버튼 문구 (문구는 이 파일 한 곳에서 고쳐요)
- `js/engine.js` 상태 기계 (DOM 없음, `node --test tests/final/*.test.js`)
- `js/view.js` 화면 그리기, `js/appscreen.js` 앱 화면 그림, `js/main.js` 진행 제어
- `css/tokens.css` 디자인 토큰 (시각 디자인은 마지막에 이 파일에서 다듬어요)

## 테스트

```bash
node --test tests/final/*.test.js
node tests/final/smoke.mjs
```
