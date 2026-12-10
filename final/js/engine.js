// 최종안 상태 기계 — DOM 없이 순수하게 동작해요 (Node 테스트 가능).
(function (root) {
  var S = typeof module !== "undefined" ? require("./script.js") : root;
  var FARE_ = S.FARE;
  var BRANCHES_ = S.BRANCHES;

  var OVERLAY_SCREEN = { stopped: 12, back: 13, history: 14, appview: 15, listening: 16 };

  function createEngine(scenario, opts) {
    var steps = scenario.steps;
    var state = blank((opts && opts.mode) || "voice");

    function blank(mode) {
      return {
        stepIndex: 0, overlay: null, mode: mode,
        facts: { origin: "wrong", coupon: false, called: false, cancelled: false },
        history: [], epoch: 0,
      };
    }
    function idx(id) {
      for (var i = 0; i < steps.length; i++) if (steps[i].id === id) return i;
      return -1;
    }
    function ai(text) { state.history.push({ who: "ai", text: text }); }
    function user(text) { state.history.push({ who: "user", text: text }); }

    // 단계에 들어갈 때의 효과
    function enter(i) {
      state.stepIndex = i;
      state.epoch++;
      var s = steps[i];
      if (s.id === "originFixed") state.facts.origin = "fixed";
      if (s.id === "done") state.facts.called = true;
      if (s.userLine && s.kind === "announce") user(s.userLine);
      if (s.kind !== "start") ai(s.say);
    }
    // 단계를 떠날 때의 효과 (대본대로 사용자가 한 일)
    function leave(i, text) {
      var s = steps[i];
      if (s.id === "fixOrigin") user(text || s.userLine);
      if (s.id === "fare" && !state.facts.coupon) applyCoupon(false);
    }
    function applyCoupon(restart) {
      if (state.facts.coupon) return;
      var s = steps[idx("fare")];
      state.facts.coupon = true;
      user(s.couponLine);
      ai(s.sayAfter);
      if (restart) state.epoch++;
    }
    function advance(text) {
      if (state.stepIndex >= steps.length - 1) return;
      leave(state.stepIndex, text);
      enter(state.stepIndex + 1);
    }
    // 처음부터 i번째 단계까지 대본대로 다시 진행한 상태
    function replay(i) {
      var mode = state.mode, epoch = state.epoch;
      state = blank(mode);
      state.epoch = epoch;
      enter(0);
      // 4번(출발지 오류)을 지나 5번으로 가려면 '출발지 바꾸기'를 거침
      while (state.stepIndex < i) advance();
      state.overlay = null;
      state.epoch++;
    }

    function dispatch(a) {
      var s = steps[state.stepIndex];
      switch (a.type) {
        case "START":
          if (a.mode) state.mode = a.mode;
          if (state.stepIndex === 0) advance();
          break;
        case "NEXT":
          if (state.overlay) { state.overlay = null; state.epoch++; }
          else advance();
          break;
        case "PREV":
          if (state.overlay) { state.overlay = null; state.epoch++; }
          else if (state.stepIndex > 0) replay(state.stepIndex - 1);
          break;
        case "JUMP":
          replay(a.index);
          break;
        case "OPEN":
          if (a.overlay === "back" && backLabel(state) === null) break;
          state.overlay = a.overlay;
          if (a.overlay === "listening") state.mode = "voice";
          state.epoch++;
          break;
        case "CLOSE":
          state.overlay = null;
          state.epoch++;
          break;
        case "MODE":
          state.mode = a.mode;
          break;
        case "CHIP":
          chip(a.action);
          break;
        case "SUBMIT":
          if (state.overlay === "stopped" || state.overlay === "listening" && s.id !== "fixOrigin") {
            user(a.text);
            ai("알겠어요. 말씀하신 대로 반영할게요.");
            state.overlay = null; state.epoch++;
          } else if (s.id === "fixOrigin") {
            state.overlay = null;
            advance(a.text);
          } else if (s.id === "fare" && /쿠폰/.test(a.text || "")) {
            applyCoupon(true);
          } else if (s.kind === "ask" && s.id !== "pay") {
            user(a.text);
            advance();
          } else if (a.text) {
            user(a.text);
          }
          break;
        case "BACK_CHOICE":
          if (a.choice === "continue") { state.overlay = null; state.epoch++; }
          else if (a.choice === "quit") replay(0);
          else if (a.choice === "undo") {
            var t = state.stepIndex;
            while (t > 0 && !steps[t].doneLabel) t--;
            replay(t);
          }
          break;
      }
      return state;
    }

    function chip(action) {
      if (action === "next") dispatch({ type: "NEXT" });
      else if (action === "fixOrigin") { leave(state.stepIndex); enter(idx("fixOrigin")); }
      else if (action === "applyCoupon") applyCoupon(true);
      else if (action === "stop" || action === "change") dispatch({ type: "OPEN", overlay: "stopped" });
      else if (action === "cancelCall") {
        state.facts.called = false; state.facts.cancelled = true;
        ai(steps[state.stepIndex].sayAfter); state.epoch++;
      }
    }

    var engine = {
      getState: function () { return state; },
      dispatch: dispatch,
      steps: steps,
      indexOf: idx,
    };
    return engine;
  }

  function screenOf(state) {
    if (state.overlay) return OVERLAY_SCREEN[state.overlay];
    return currentSteps(state)[state.stepIndex].screen;
  }

  // screenOf는 상태만 받으므로, 시나리오는 모듈에서 가져와요
  function currentSteps() { return S.SCENARIO.steps; }

  function goToScreen(engine, n) {
    var steps = engine.steps;
    if (n >= 12) {
      var b = BRANCHES_[n];
      engine.dispatch({ type: "JUMP", index: engine.indexOf(b.parent) });
      engine.dispatch({ type: "OPEN", overlay: b.overlay });
    } else {
      for (var i = 0; i < steps.length; i++) if (steps[i].screen === n) break;
      engine.dispatch({ type: "JUMP", index: i });
    }
    return engine.getState();
  }

  function fareOf(state) {
    return FARE_.deluxe - (state.facts.coupon ? FARE_.coupon : 0);
  }

  function backLabel(state) {
    var steps = currentSteps(state);
    for (var t = state.stepIndex; t > 0; t--) if (steps[t].doneLabel) return steps[t].doneLabel;
    return null;
  }

  var api = { createEngine: createEngine, screenOf: screenOf, goToScreen: goToScreen, fareOf: fareOf, backLabel: backLabel };
  if (typeof module !== "undefined") module.exports = api;
  else for (var k in api) root[k] = api[k];
})(this);
