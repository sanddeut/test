// 최종안 시나리오 (택시 호출) — 대사·시각화·칩을 이 파일 한 곳에서 정의해요.
// 문구 규칙(설계 문서 5.5): 버튼은 사용자가 할 행동, 사용자의 능력 부족을 암시하지 않기, 요청할 때는 이유를 함께.
// kind: start(시작) · announce(알리고 진행: 대기 막대가 찬 뒤 다음으로) · ask(답을 기다림) · done(끝)
// owner: 지금 앱을 누가 조작하는지 (ai | user | none)
// doneLabel: 이 단계에서 AI가 해 놓은 일 (뒤로 가기 다이얼로그의 '방금 한 일')

var PLACES = {
  wrongOrigin: { name: "용산역", area: "대구 달서구", note: "대구 도시철도 2호선" },
  origin: { name: "용산역", area: "서울 용산구", note: "지하철 1호선" },
  dest: { name: "담소한정식 강남점", area: "서울 강남구 테헤란로 152", note: "" },
};

var FARE = { deluxe: 18000, couponName: "가을맞이 2,000원 할인 쿠폰", coupon: 2000 };

var TASK_LINE = "서울 용산역에서 담소한정식 강남점까지 모범택시 불러 줘. 할인쿠폰도 적용해 줘.";

var SCENARIO = {
  steps: [
    {
      id: "start", screen: 1, kind: "start", owner: "none",
      say: "오늘은 어떤 일을\n도와드릴까요?",
      sub: "말로 하거나 글로 써서 시키시면, 제가 앱을 대신 써서 해 드려요.",
    },
    {
      id: "request", screen: 2, kind: "announce", owner: "none",
      userLine: TASK_LINE,
      say: "이렇게 이해했어요",
      viz: { type: "understood" },
      wait: "곧 택시 앱을 열게요",
      waitMs: 5000,
    },
    {
      id: "permission", screen: 3, kind: "ask", owner: "none",
      say: "택시를 부르려면 마음택시 앱을 써야 해요. 제가 대신 눌러도 될까요?",
      sub: "중간에 언제든 멈추거나 직접 하실 수 있어요.",
      viz: { type: "permission" },
      chips: [{ label: "허락하기", action: "next", primary: true }, { label: "안 할래요", action: "stop" }],
    },
    {
      id: "origin", screen: 4, kind: "announce", owner: "ai", doneLabel: "출발지 정하기",
      say: "출발지를 용산역으로 정했어요",
      viz: { type: "place", label: "출발지", place: "wrongOrigin" },
      wait: "곧 목적지를 정할게요",
      waitMs: 6000,
      chips: [{ label: "출발지 바꾸기", action: "fixOrigin" }, { label: "멈추기", action: "stop" }],
    },
    {
      id: "fixOrigin", screen: 5, kind: "ask", owner: "ai",
      say: "어느 용산역에서 타실 건가요?",
      sub: "말하거나 써서 알려 주세요.",
      viz: { type: "place", label: "지금 출발지", place: "wrongOrigin" },
      userLine: "서울 용산역이야",
    },
    {
      id: "originFixed", screen: 5, kind: "announce", owner: "ai", doneLabel: "출발지 정하기",
      say: "출발지를 서울 용산역으로 바꿨어요",
      viz: { type: "place", label: "출발지", place: "origin" },
      wait: "곧 목적지를 정할게요",
      waitMs: 4500,
      chips: [{ label: "멈추기", action: "stop" }],
    },
    {
      id: "dest", screen: 6, kind: "announce", owner: "ai", doneLabel: "목적지 정하기",
      say: "목적지를 담소한정식 강남점으로 정했어요",
      viz: { type: "place", label: "목적지", place: "dest" },
      wait: "곧 택시 종류를 확인할게요",
      waitMs: 5000,
      chips: [{ label: "목적지 바꾸기", action: "change" }, { label: "멈추기", action: "stop" }],
    },
    {
      id: "car", screen: 7, kind: "ask", owner: "ai",
      say: "말씀하신 모범택시로 부를까요?",
      sub: "모범택시는 일반택시보다 2,000원 더 나와요.",
      viz: { type: "car" },
      chips: [{ label: "모범택시로 하기", action: "next", primary: true }, { label: "다른 택시 고르기", action: "change" }],
    },
    {
      id: "fare", screen: 8, kind: "announce", owner: "ai", doneLabel: "금액 확인",
      say: "쿠폰은 적용하지 않았어요",
      sayAfter: "쿠폰을 적용했어요",
      viz: { type: "fare" },
      wait: "곧 결제를 준비할게요",
      waitMs: 6500,
      chips: [{ label: "쿠폰 적용하기", action: "applyCoupon" }, { label: "멈추기", action: "stop" }],
      couponLine: "쿠폰 적용해 줘",
    },
    {
      id: "pay", screen: 9, kind: "ask", owner: "user",
      say: "결제 비밀번호를 직접 눌러 주세요",
      sub: "비밀번호는 제가 보거나 저장하지 않아요.",
      viz: { type: "keypad" },
    },
    {
      id: "final", screen: 10, kind: "ask", owner: "ai",
      say: "이대로 택시를 부를까요?",
      viz: { type: "summary" },
      chips: [{ label: "호출하기", action: "next", primary: true }, { label: "내용 고치기", action: "change" }],
    },
    {
      id: "done", screen: 11, kind: "done", owner: "none",
      say: "모범택시를 불렀어요",
      sayAfter: "호출을 취소했어요",
      sub: "기사님이 3분 뒤 도착해요.",
      viz: { type: "eta" },
      chips: [{ label: "방금 호출 취소하기", action: "cancelCall" }],
    },
  ],
};

// 통제 상태 화면(12–16)이 갈라지는 지점
var BRANCHES = {
  12: { parent: "origin", overlay: "stopped" },
  13: { parent: "dest", overlay: "back" },
  14: { parent: "final", overlay: "history" },
  15: { parent: "dest", overlay: "appview" },
  16: { parent: "fixOrigin", overlay: "listening" },
};

if (typeof module !== "undefined") module.exports = { SCENARIO, BRANCHES, PLACES, FARE, TASK_LINE };
