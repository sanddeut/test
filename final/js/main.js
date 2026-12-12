// 진행 제어 — 자동 재생(대본), 클릭, 키보드, ?s=N 캡처.
// 타이머는 만든 시점의 epoch를 기억하고, 상태가 바뀌었으면(epoch 다름) 아무것도 하지 않아요.
(function () {
  // ?s=8&mode=text&play=1 또는 #s8-text-play (아티팩트 링크에서는 # 주소만 전달돼요)
  var params = new URLSearchParams(location.search);
  var h = location.hash.slice(1);
  if (h) {
    var hs = h.match(/s(\d+)/); if (hs) params.set("s", hs[1]);
    if (/text/.test(h)) params.set("mode", "text");
    if (/play/.test(h)) params.set("play", "1");
  }
  window.addEventListener("hashchange", function () { location.reload(); });
  var mode = params.get("mode") === "text" ? "text" : "voice";
  var engine = createEngine(SCENARIO, { mode: mode });
  var phone = document.getElementById("phone");
  var ui = { playing: params.get("play") === "1", dictation: "", pin: 0, draft: "" };
  var timers = [], lastEpoch = -1, lastPlaying = null;

  var DICTATION = {
    start: function () { return engine.steps[1].userLine; },
    fixOrigin: function (s) { return s.userLine; },
    fare: function (s, st) { return st.facts.coupon ? "잠깐 멈춰 줘" : s.couponLine; },
    permission: function () { return "응, 대신 눌러 줘"; },
    car: function () { return "응, 모범택시로 해 줘"; },
    final: function () { return "응, 불러 줘"; },
    done: function (s, st) { return st.facts.cancelled ? "고마워" : "방금 호출 취소해 줘"; },
  };
  function step() { var st = engine.getState(); return engine.steps[st.stepIndex]; }
  function dictationFor() {
    var s = step(), f = DICTATION[s.id];
    return f ? f(s, engine.getState()) : "잠깐 멈춰 줘";
  }

  function later(ms, fn) {
    var ep = engine.getState().epoch;
    timers.push(setTimeout(function () { if (engine.getState().epoch === ep) fn(); }, ms));
  }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  // 지난 대화: 시작 다음 단계부터 지금 단계 바로 앞까지, 한 단계씩
  function pastTurns() { var n = engine.getState().stepIndex, a = []; for (var i = 1; i < n; i++) a.push(i); return a; }
  function snapshot(idx) {
    var e = createEngine(SCENARIO, { mode: engine.getState().mode });
    e.dispatch({ type: "JUMP", index: idx });
    return { state: e.getState(), step: e.steps[idx] };
  }
  function turnNav(dir) {
    var st = engine.getState(), list = pastTurns();
    if (st.overlay !== "history") {
      if (dir < 0 && list.length) { ui.viewAt = list.length - 1; act({ type: "OPEN", overlay: "history" }); }
      return;
    }
    ui.viewAt += dir;
    if (ui.viewAt >= list.length) { act({ type: "CLOSE" }); return; }
    if (ui.viewAt < 0) ui.viewAt = 0;
    draw();
  }

  function draw() {
    var st = engine.getState();
    var list = pastTurns();
    if (st.overlay === "history") {
      if (ui.viewAt == null || ui.viewAt >= list.length) ui.viewAt = list.length - 1;
      ui.past = list.length ? snapshot(list[ui.viewAt]) : null;
      ui.turn = { i: ui.viewAt, n: list.length };
    } else {
      ui.viewAt = null; ui.past = null;
      ui.turn = { i: list.length, n: list.length };
    }
    var changed = st.epoch !== lastEpoch;
    if (changed) { ui.pin = 0; if (st.overlay !== "listening") ui.dictation = ""; }
    render(phone, st, SCENARIO, ui);
    if (changed || ui.playing !== lastPlaying) {
      lastEpoch = st.epoch; lastPlaying = ui.playing;
      clearTimers();
      schedule(changed);
    }
  }
  function act(a) { engine.dispatch(a); draw(); }

  // 현재 줄을 한 글자씩 (자동 재생 중에만)
  function typeSay() {
    var el = phone.querySelector("#answer .say");
    if (!el) return;
    var full = el.dataset.full, i = 0;
    el.textContent = "";
    (function tick() {
      el = phone.querySelector("#answer .say");
      if (!el || el.dataset.full !== full) return;
      el.textContent = full.slice(0, ++i);
      if (i < full.length) later(35, tick);
    })();
  }

  function schedule(entered) {
    var st = engine.getState(), s = step();
    if (!ui.playing || st.overlay) return;
    if (entered) typeSay();
    if (s.kind === "announce") {
      later(s.waitMs, function () { act({ type: "NEXT" }); });
      if (s.id === "origin" && st.facts.origin === "wrong") later(3000, function () { act({ type: "CHIP", action: "fixOrigin" }); });
      if (s.id === "fare" && !st.facts.coupon) later(3000, function () { act({ type: "CHIP", action: "applyCoupon" }); });
    } else if (s.kind === "start") {
      later(2500, function () { scripted(s); });
    } else if (s.kind === "ask") {
      later(3000, function () { scripted(s); });
    }
  }

  // 개입 지점에서 사용자가 하는 일 (대본)
  function scripted(s) {
    if (s.id === "pay") {
      [1, 2, 3, 4].forEach(function (d, i) { later(450 * (i + 1), function () { press(String(d)); }); });
    } else if (s.id === "fixOrigin" || s.kind === "start") {
      var line = s.userLine || engine.steps[1].userLine;
      if (engine.getState().mode === "voice") { talk(); typeInto("dictation", line, function () { talkDone(); }); }
      else typeInto("draft", line, function () { send(); });
    } else {
      var primary = (s.chips || []).filter(function (c) { return c.primary; })[0];
      if (primary) act({ type: "CHIP", action: primary.action });
    }
  }
  function typeInto(field, text, then) {
    var i = 0;
    ui[field] = "";
    (function tick() {
      ui[field] = text.slice(0, ++i);
      if (field === "draft") { var ta = phone.querySelector("#input textarea"); if (ta) ta.value = ui.draft; }
      else draw();
      if (i < text.length) later(110, tick); else later(900, then);
    })();
  }

  function talk() { ui.dictation = ""; act({ type: "OPEN", overlay: "listening" }); if (!ui.playing) { ui.dictation = dictationFor(); draw(); } }
  function talkDone() { submit(ui.dictation || dictationFor()); }
  function send() {
    var ta = phone.querySelector("#input textarea");
    var text = ((ta && ta.value) || "").trim();
    if (!text) return;
    ui.draft = "";
    if (ta) ta.value = "";
    submit(text);
  }
  function submit(text) {
    var st = engine.getState();
    var src = phone.querySelector("#input .heard, #input textarea");
    var from = src && src.getBoundingClientRect();
    if (st.overlay === "listening") engine.dispatch({ type: "CLOSE" });
    if (step().kind === "start") {
      engine.dispatch({ type: "START", mode: st.mode });
      draw();
      flyToBubble(from, text);
      return;
    }
    engine.dispatch({ type: "SUBMIT", text: text });
    if (/멈춰/.test(text)) engine.dispatch({ type: "CHIP", action: "stop" });
    else if (/취소/.test(text) && step().id === "done") engine.dispatch({ type: "CHIP", action: "cancelCall" });
    draw();
  }
  // 입력한 글이 입력창에서 위쪽 내 말풍선 자리로 옮겨 감
  function flyToBubble(from, text) {
    var to = phone.querySelector("#mine .me");
    var box = phone.querySelector("#answer");
    if (box && box.animate) box.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 450, delay: 250, easing: "ease-out", fill: "backwards" });
    if (!from || !to || !to.animate || to.classList.contains("empty")) return;
    var end = to.getBoundingClientRect();
    var ghost = document.createElement("div");
    ghost.className = "me-fly";
    ghost.textContent = to.textContent;
    document.body.appendChild(ghost);
    to.style.visibility = "hidden";
    var a = ghost.animate([
      { left: from.left + "px", top: from.top + "px", width: from.width + "px", background: "rgba(90,63,209,0)", color: "#17161C" },
      { left: end.left + "px", top: end.top + "px", width: end.width + "px", background: "rgba(90,63,209,1)", color: "#fff" },
    ], { duration: 500, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" });
    a.onfinish = function () { ghost.remove(); to.style.visibility = ""; };
  }
  function press(k) {
    if (k === "del") ui.pin = Math.max(0, ui.pin - 1);
    else if (ui.pin < 4) ui.pin++;
    draw();
    if (ui.pin === 4) later(500, function () { act({ type: "NEXT" }); });
  }

  phone.addEventListener("click", function (e) {
    var b = e.target.closest("[data-action]");
    if (!b) return;
    var parts = b.dataset.action.split(":"), cmd = parts[0], arg = parts[1];
    switch (cmd) {
      case "start": act({ type: "START", mode: arg }); break;
      case "chip": act({ type: "CHIP", action: arg }); break;
      case "open": act({ type: "OPEN", overlay: arg }); break;
      case "history": turnNav(-1); break;
      case "turn": turnNav(arg === "prev" ? -1 : 1); break;
      case "close": act({ type: "CLOSE" }); break;
      case "back": act({ type: "BACK_CHOICE", choice: arg }); break;
      case "mode": act({ type: "MODE", mode: arg }); break;
      case "navback":
        act(engine.getState().overlay ? { type: "CLOSE" } : { type: "OPEN", overlay: "back" });
        break;
      case "talk": talk(); break;
      case "talk-done": talkDone(); break;
      case "send": send(); break;
      case "key": press(arg); break;
    }
  });
  phone.addEventListener("input", function (e) { if (e.target.tagName === "TEXTAREA") ui.draft = e.target.value; });
  phone.addEventListener("keydown", function (e) {
    if (e.target.tagName === "TEXTAREA" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  });

  document.addEventListener("keydown", function (e) {
    if (e.target.tagName === "TEXTAREA") return;
    if (e.key === " ") { e.preventDefault(); ui.playing = !ui.playing; draw(); }
    else if (e.key === "ArrowRight") act({ type: "NEXT" });
    else if (e.key === "ArrowLeft") act({ type: "PREV" });
    else if (/^[0-9]$/.test(e.key)) jump(e.key === "0" ? 10 : +e.key);
  });

  function jump(n) {
    goToScreen(engine, n);
    if (engine.getState().overlay === "listening") ui.dictation = dictationFor();
    lastEpoch = -1;
    draw();
  }

  var s = parseInt(params.get("s"), 10);
  if (s >= 1 && s <= 16) jump(s); else draw();
})();
