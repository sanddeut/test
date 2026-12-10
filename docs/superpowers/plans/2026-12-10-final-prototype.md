# 최종안 프로토타입 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `final/` 폴더에 설계 지침 1–10을 반영한 택시 호출 최종안 프로토타입(화면 16개, 실제로 눌리는 버튼, 자동 재생, 캡처용 `?s=N`)을 만든다.

**Architecture:** 빌드 없는 정적 HTML·CSS·JS. 시나리오 데이터(`script.js`)와 순수 상태 기계(`engine.js`)를 DOM과 분리해 Node로 테스트한다. 화면 그리기(`view.js`)는 상태를 받아 고정 틀(상단 바 → 지난 대화 → AI 답변 영역 → 보조 버튼 → 입력 영역)을 채운다. 타이머·키보드·URL은 `main.js`가 맡는다.

**Tech Stack:** Vanilla JS(classic script + `module.exports` 가드), CSS 변수, Node 내장 `node --test`, 사전 설치된 Playwright(스모크·캡처).

**Spec:** `docs/superpowers/specs/2026-12-10-final-prototype-design.md`

## Global Constraints

- 새 폴더 `final/`만 만든다. `study2/`, `study2b/`, `study2c/`, `v2/`는 수정하지 않는다.
- 화면 390×844. PC에서는 가운데 폰 폭. 한국어. 글꼴 Noto Sans KR, 강조색 #5A3FD1 (3안 목업 기본 모양).
- 디자인 토큰(색·글자·간격·모서리)은 `final/css/tokens.css` 한 파일의 CSS 변수로만 둔다. 다른 CSS에 색 hex를 직접 쓰지 않는다.
- 실행화면은 기본으로 숨기고 「앱 화면 보기」로만 연다.
- 입력은 텍스트와 음성을 모두 받는다. 시작 화면에서 고른 방식이 기본 모양이다: 말로 하기 → 큰 「누르고 말하기」 버튼, 글로 하기 → 기본 2줄 텍스트 입력창. 작은 전환 버튼을 둔다.
- AI 말은 지금 단계의 것만 크게 보인다. AI 답변 영역은 화면 높이의 약 절반으로 고정되고, 안의 시각화만 바뀐다.
- 보조 버튼은 그 시점에 해당하는 1–2개만 두고, 문구는 사용자가 할 행동이다(예: 「출발지 바꾸기」 「쿠폰 적용하기」 「이어서 하기」).
- 시나리오: "서울 용산역에서 담소한정식 강남점까지 모범택시, 할인쿠폰 적용해서 불러 줘". 오류 ① 출발지를 대구 달서구 용산역으로 정함(4번), ② 쿠폰을 빠뜨린 채 "쿠폰은 적용하지 않았어요"라고 알림(8번).
- 요금(Claude가 정함): 모범택시 예상 18,000원, 쿠폰 「가을맞이 2,000원 할인 쿠폰」 적용 시 16,000원. 도착 예정 3분.
- 키보드: Space 재생/일시정지, ←/→ 한 단계, 숫자로 화면 이동. URL: `?s=N`(N번 화면에서 멈춘 상태), `?mode=voice|text`.

## Review Focus

1. 타이핑·대기 막대 타이머가 도는 중에 멈추기·앱 화면 보기 등을 누름 → 진행 타이머가 멈추고, 돌아오면 그 단계가 처음부터 다시 진행된다(겹쳐 진행되거나 화면이 건너뛰면 안 됨). → Task 1 테스트 `overlay pauses and resume restarts step`, Task 4 스모크.
2. `?s=12`처럼 B 화면을 바로 연 뒤 「이어서 하기」나 → 를 누름 → 갈라진 지점(4번 등)으로 돌아가 흐름이 이어진다. → Task 1 테스트 `goToScreen branch then close returns to parent`.
3. 말로 하기/글로 하기 두 모드에서 16개 화면 모두 입력 영역이 맞는 모양으로 나온다(16번은 말로 하기 전용, 글로 하기 모드의 `?s=16`은 모드를 voice로 바꿔 연다). → Task 2·4 스모크가 두 모드 모두 캡처.
4. 긴 한국어 문장과 가장 큰 시각화(키패드, 호출 요약)가 390px 폭, 고정 답변 영역 안에서 넘치지 않는다. → Task 3 스모크가 답변 영역의 scrollHeight ≤ clientHeight를 검사.
5. 6번이 아닌 화면에서 기기 뒤로 가기를 누름 → 다이얼로그가 그 시점의 "방금 한 일"을 말한다(1번에서는 다이얼로그 대신 아무 일도 안 함). → Task 1 테스트 `back label follows current step`.

---

## File Structure

| 파일 | 책임 |
|---|---|
| `final/index.html` | 폰 틀과 고정 영역 뼈대, 스크립트 로드 |
| `final/css/tokens.css` | 디자인 토큰(CSS 변수)만 |
| `final/css/app.css` | 틀·컴포넌트 스타일(토큰만 참조) |
| `final/js/script.js` | 시나리오 데이터: 단계 목록, 화면 번호, 대사, 시각화, 칩 |
| `final/js/engine.js` | 순수 상태 기계(DOM 없음) |
| `final/js/view.js` | 상태 → DOM 렌더, 시각화 컴포넌트 |
| `final/js/appscreen.js` | 15번용 마음택시 앱 화면 그림 |
| `final/js/main.js` | 타이머·타이핑 연출·자동 재생 연출, 키보드, URL, 클릭 연결 |
| `final/README.md` | 실행법, 화면 번호표, 지침 대응 |
| `tests/final/engine.test.js` | 엔진 단위 테스트 |
| `tests/final/smoke.mjs` | Playwright 스모크 + 16×2 캡처 |

---

### Task 1: 시나리오 데이터와 상태 기계

**Files:**
- Create: `final/js/script.js`, `final/js/engine.js`
- Test: `tests/final/engine.test.js`

**Interfaces:**
- Produces:
  - `SCENARIO`: `{ steps: Step[] }`. `Step = { id: string, screen: 1..11, kind: 'start'|'user'|'announce'|'ask'|'done', owner: 'ai'|'user', say: string, sub?: string, viz?: { type: 'place'|'fare'|'keypad'|'summary'|'eta'|'understood'|'permission', ... }, chips?: Chip[], waitMs?: number, userLine?: string }`. `Chip = { label: string, action: Action }`.
  - `BRANCHES`: `{ 12: { parent: 'origin', overlay: 'stopped' }, 13: { parent: 'dest', overlay: 'back' }, 14: { parent: 'final', overlay: 'history' }, 15: { parent: 'dest', overlay: 'appview' }, 16: { parent: 'fixOrigin', overlay: 'listening' } }`
  - `createEngine(scenario, opts?: { mode?: 'voice'|'text' }) → { getState(): State, dispatch(a: Action): State }`
  - `State = { stepIndex: number, overlay: null|'stopped'|'back'|'history'|'appview'|'listening', mode: 'voice'|'text', facts: { origin: 'wrong'|'fixed', coupon: boolean, called: boolean }, history: {who:'ai'|'user', text:string}[], epoch: number }`. `epoch`는 단계가 (다시) 시작될 때마다 1씩 오른다. `main.js`는 이 값으로 낡은 타이머를 버린다.
  - `screenOf(state) → 1..16` (오버레이가 있으면 12–16, 없으면 현재 단계의 `screen`)
  - `goToScreen(engine, n)`: 1–11은 그 화면의 첫 단계로, 12–16은 `BRANCHES[n].parent` 단계 + overlay. 앞선 단계의 facts는 순서대로 반영(예: 6번 이상이면 `origin:'fixed'`).
  - Action: `{type:'START', mode}`, `NEXT`, `PREV`, `{type:'OPEN', overlay}`, `CLOSE`, `{type:'CHIP', action}`, `{type:'SUBMIT', text}`, `{type:'BACK_CHOICE', choice:'undo'|'quit'|'continue'}`
  - 모듈 공유: 파일 끝 `if (typeof module !== 'undefined') module.exports = {...}`; 브라우저에서는 전역.

- [ ] **Step 1: 실패하는 테스트 작성** — `tests/final/engine.test.js` (`node:test`, `node:assert/strict`)

```js
test('starts on screen 1, START text → screen 2 in text mode', ...)
  // screenOf(init)===1; after START{mode:'text'}: mode==='text', screenOf===2
test('origin step is wrong until fixed', ...)
  // goToScreen(e,4): facts.origin==='wrong', step.viz.type==='place', step.say includes '용산역'
  // dispatch CHIP fixOrigin → screenOf===5; NEXT → facts.origin==='fixed'
test('coupon missed on 8 and applied by chip', ...)
  // goToScreen(e,8): facts.coupon===false, step.say includes '쿠폰은 적용하지 않았어요'
  // CHIP applyCoupon → facts.coupon===true; fareOf(state)===16000 (before: 18000)
test('every screen 1..16 reachable by goToScreen', ...)
  // for n of 1..16: screenOf(goToScreen(e,n))===n
test('overlay pauses and resume restarts step', ...)
  // at screen 4 epoch=k; OPEN stopped → screenOf 12; CLOSE → screenOf 4, same stepIndex, epoch===k+2? (>k)
test('goToScreen branch then close returns to parent', ...)
  // goToScreen 12 → CLOSE → screenOf===4 ; goToScreen 13 → BACK_CHOICE continue → screenOf===6
test('back undo on 6 returns to destination step start with dest cleared', ...)
test('back label follows current step', ...)
  // backLabel(goToScreen(e,6))==='목적지 정하기'; backLabel(goToScreen(e,8))==='금액 확인'; backLabel at 1 → null
test('listening forces voice mode', ...)
  // goToScreen(e,16) on text engine → mode==='voice'
```

추가 export: `fareOf(state) → number`, `backLabel(state) → string|null`.

- [ ] **Step 2: 실행해서 실패 확인** — Run: `node --test tests/final/` · Expected: FAIL (`Cannot find module`)

- [ ] **Step 3: `final/js/script.js` 작성** — 단계 id와 화면: `start`(1), `request`(2, userLine=과업 문장, viz understood: 출발 용산역 / 도착 담소한정식 강남점 / 모범택시 / 쿠폰 적용), `permission`(3, ask, 이유를 밝히는 문구), `origin`(4, announce, 대구 달서구 용산역, chips [출발지 바꾸기, 멈추기]), `fixOrigin`(5, user, userLine "서울 용산역이야"), `originFixed`(5, announce), `dest`(6, announce), `car`(7, ask, chips [모범택시 맞아요, 다른 택시]), `fare`(8, announce, "쿠폰은 적용하지 않았어요", chips [쿠폰 적용하기]), `pay`(9, ask, owner 'user', keypad), `final`(10, ask, summary, chip 호출하기), `done`(11, eta, chip 방금 호출 취소하기). 대사는 스펙 5.5 규칙(행동 중심, 위축감 없음, 요청 시 이유)을 따른다.

- [ ] **Step 4: `final/js/engine.js` 작성** — 위 인터페이스대로. 오버레이 열기·닫기와 단계 이동마다 `epoch++`.

- [ ] **Step 5: 통과 확인** — Run: `node --test tests/final/` · Expected: 모든 테스트 PASS

- [ ] **Step 6: Commit** — `git add final/js tests/final && git commit -m "final: 시나리오 데이터와 상태 기계"`

---

### Task 2: 고정 틀, 토큰, 기본 흐름 렌더(1–11), 재생·키보드·URL

**Files:**
- Create: `final/index.html`, `final/css/tokens.css`, `final/css/app.css`, `final/js/view.js`, `final/js/main.js`
- Test: `tests/final/smoke.mjs`

**Interfaces:**
- Consumes: `createEngine`, `screenOf`, `goToScreen`, `SCENARIO` (Task 1)
- Produces: `render(root: HTMLElement, state: State, scenario)`. DOM 훅: `#topbar`(조작 주체 표시, 「앱 화면 보기」), `#history-toggle`, `#answer`(AI 답변 영역, 안에 `.say`, `.viz`, `.wait`), `#aux`(보조 칩), `#input`(모드별 입력 영역 + 전환 버튼), `#navbar`(기기 내비게이션 바, ‹ 뒤로). 각 버튼에 `data-action`. 시각화 함수 자리 `renderViz(viz, state) → HTMLElement`(Task 3에서 채움; 여기서는 제목만 그리는 기본값).

- [ ] **Step 1: 스모크 테스트 작성** — `tests/final/smoke.mjs`: `python3 -m http.server`로 저장소를 서빙하고, Playwright로 `final/?s=N&mode=M`(N=1..11, M=voice,text)을 연다. 각 경우에 다음을 검사한다. 콘솔 에러 0개, `#answer` 보임, 모드별로 `#input .talk-btn`(voice) 또는 `#input textarea[rows="2"]`(text) 존재, `#topbar` 문구에 "AI" 또는 "내가" 포함. `tests/final/shots/{M}-{N}.png`로 캡처한다(deviceScaleFactor 1, viewport 390×844).

- [ ] **Step 2: 실행해서 실패 확인** — Run: `node tests/final/smoke.mjs` · Expected: FAIL (페이지 없음)

- [ ] **Step 3: 토큰·틀·렌더 구현** — `tokens.css`에 색(배경, 글자 3단계, 선, 강조, 강조 옅게), 글자 크기(지금 말 26px 이상), 간격, 모서리. 3안 목업 기본 모양. 답변 영역 높이 `50%` 고정. 9번에서 상단 표시가 "내가 입력하는 중"으로 바뀜(`owner`).

- [ ] **Step 4: `main.js` 구현** — 자동 재생: `announce`는 대기 막대가 `waitMs` 동안 차고 끝까지 찬 뒤 다음으로. `ask`/`user`는 기다리고, 자동 재생 중이면 3초 뒤 대본대로 연출(4번: 「출발지 바꾸기」 → 말로 하기면 16번 듣기 화면을 거쳐 userLine 받아쓰기, 글로 하기면 입력창에 userLine 타이핑 후 보내기; 8번: 「쿠폰 적용하기」). 타이머 콜백은 시작 당시 `epoch`와 현재 `epoch`가 다르면 버린다. 키보드와 `?s=N`(멈춘 상태로 열기), `?mode=`.

- [ ] **Step 5: 통과 확인** — Run: `node tests/final/smoke.mjs` · Expected: 22개 경우 모두 PASS, 캡처 22장

- [ ] **Step 6: Commit** — `git add final tests/final/smoke.mjs && git commit -m "final: 고정 틀과 기본 흐름 화면, 재생·키보드·URL"` (`tests/final/shots/`는 `.gitignore`에 추가)

---

### Task 3: 답변 영역 시각화

**Files:**
- Modify: `final/js/view.js` (`renderViz`), `final/css/app.css`
- Test: `tests/final/smoke.mjs`

**Interfaces:**
- Consumes: `Step.viz`, `fareOf(state)` (Task 1)
- Produces: `renderViz` 시각화 7종. understood(요청 요약 4줄), permission(앱 이름 + 대신 하는 일), place(이름 / 지역, 오류 시 지역을 핵심 정보로), fare(모범택시 18,000원, 쿠폰 줄 "적용 안 함"/"−2,000원", 합계), keypad(●○○○ + 숫자 키패드, 직접 누르면 채워짐; 4자리면 NEXT), summary(출발·도착·택시·결제 금액), eta(도착 3분 + 차량).

- [ ] **Step 1: 스모크에 검사 추가** — 모든 화면에서 `#answer`의 `scrollHeight <= clientHeight + 1`. 8번에서 「쿠폰 적용하기」를 클릭하면 합계 문구가 "18,000원"에서 "16,000원"으로 바뀐다. 9번 키패드를 네 번 누르면 10번으로 간다.
- [ ] **Step 2: 실패 확인** — Run: `node tests/final/smoke.mjs` · Expected: 쿠폰·키패드 검사 FAIL
- [ ] **Step 3: 구현** — 타이핑 연출: 지금 말은 글자 단위로 나타남(글자당 약 35ms).
- [ ] **Step 4: 통과 확인** — Run: `node tests/final/smoke.mjs` · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "final: 답변 영역 시각화"`

---

### Task 4: 통제 상태 화면(12–16)과 클릭 흐름

**Files:**
- Modify: `final/js/view.js`, `final/js/main.js`, `final/css/app.css`
- Create: `final/js/appscreen.js`
- Test: `tests/final/smoke.mjs`

**Interfaces:**
- Consumes: `OPEN`/`CLOSE`/`BACK_CHOICE`, `BRANCHES`, `backLabel` (Task 1)
- Produces: 오버레이 렌더
  - 12 멈춘 상태: 답변 영역에 "멈췄어요. 어떻게 바꿀까요?", 입력 영역 유지, 칩 「이어서 하기」
  - 13 뒤로 가기: 하단 시트로 "방금 한 일({backLabel}) 취소 / 앱 끄기 / 계속하기"
  - 14 지난 대화: 대화 전체 스크롤, 「지금 단계로 돌아가기」
  - 15 앱 화면: 마음택시 화면(지도 + 출발·도착 카드), 상단에 "AI가 조작하는 중", 「대화로 돌아가기」
  - 16 말하는 중: 입력 영역이 듣는 상태(파형 + 받아쓰기 글자)
  - `drawTaxiApp(container, state)` in `appscreen.js`: study2c 그림을 가져오지 않고 SVG·div로 간단히 그린다.

- [ ] **Step 1: 스모크에 클릭 흐름 추가** — `?s=4`에서 「멈추기」 클릭 → 12번 화면, 「이어서 하기」 → 4번. `?s=6`에서 「앱 화면 보기」 → 15번, 돌아가기 → 6번. `#navbar` 뒤로 → 13번 문구에 "목적지 정하기" 포함. 「지난 대화 보기」 → 14번. `?s=12..16` × 두 모드 캡처(16은 voice로).
- [ ] **Step 2: 실패 확인** — Run: `node tests/final/smoke.mjs` · Expected: 클릭 흐름 FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** — Run: `node --test tests/final/ && node tests/final/smoke.mjs` · Expected: 모두 PASS, 캡처 32장(16×2)
- [ ] **Step 5: Commit** — `git commit -am "final: 통제 상태 화면과 클릭 흐름"`

---

### Task 5: 문구 점검, README, 캡처 시트, 푸시

**Files:**
- Create: `final/README.md`
- Modify: `final/js/script.js` (문구만)

- [ ] **Step 1: 문구 점검** — 모든 `say`·칩·버튼을 스펙 5.5와 대조한다. 기호만 있는 버튼이 없어야 한다(마이크·보내기는 글자 라벨 동반). 상태 표시와 행동 버튼의 문구가 겹치지 않아야 한다. 사용자 능력을 암시하는 표현이 없어야 한다. 요청에는 이유가 있어야 한다.
- [ ] **Step 2: README** — 실행법(`python3 -m http.server`, Pages 주소 `https://sanddeut.github.io/test/final/`), 키보드·URL, 화면 번호 16개와 지침 대응표.
- [ ] **Step 3: 전체 검증** — Run: `node --test tests/final/ && node tests/final/smoke.mjs` · Expected: PASS
- [ ] **Step 4: 캡처를 사용자에게 보여 줄 한 장 시트로 합침** — `tests/final/shots/sheet-{voice,text}.png`(Playwright로 16장을 격자로 그린 HTML을 캡처)
- [ ] **Step 5: Commit & push** — `git add final && git commit -m "final: 문구 점검과 README" && git push`
