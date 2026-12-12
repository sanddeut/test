// 화면 그리기 — 상태(state)와 화면 전용 값(ui)을 받아 고정 프레임의 각 영역을 채워요.
(function (root) {
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function won(n) { return n.toLocaleString("ko-KR") + "원"; }
  function row(k, v, cls) { return '<div class="row' + (cls ? " " + cls : "") + '"><span class="k">' + esc(k) + '</span><span class="v">' + esc(v) + "</span></div>"; }
  function btn(label, action, cls) { return '<button class="' + (cls || "chip") + '" data-action="' + action + '">' + esc(label) + "</button>"; }

  var MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

  // 출발지·목적지 간략 지도 (역은 철길, 식당은 골목)
  var PIN = function (x, y) {
    return '<g transform="translate(' + x + " " + y + ')"><path d="M0 0c-9-11-14-17-14-24a14 14 0 0 1 28 0c0 7-5 13-14 24z" fill="#5A3FD1"/><circle cy="-24" r="5.5" fill="#fff"/></g>';
  };
  function mapArt(kind) {
    var base = '<rect width="340" height="120" fill="#ECEDE7"/>' +
      '<rect x="18" y="14" width="86" height="38" rx="6" fill="#E2E4DC"/><rect x="232" y="70" width="92" height="40" rx="6" fill="#E2E4DC"/>';
    var art;
    if (kind === "dest") {
      art = base + '<path d="M0 84H340M150 0V120M262 0V120M0 30H150" stroke="#fff" stroke-width="12"/>' +
        '<rect x="168" y="28" width="78" height="40" rx="6" fill="#DADDD2"/>' + PIN(207, 66);
    } else {
      art = base + '<path d="M0 66H340M96 0V120M250 0V120" stroke="#fff" stroke-width="12"/>' +
        '<path d="M0 38L340 96" stroke="#B9BCB2" stroke-width="5"/><path d="M0 38L340 96" stroke="#ECEDE7" stroke-width="2" stroke-dasharray="7 7"/>' +
        '<rect x="140" y="46" width="70" height="26" rx="13" fill="#fff" stroke="#B9BCB2"/>' + PIN(175, 60);
    }
    return '<svg class="map" viewBox="0 0 340 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + art + "</svg>";
  }
  function placeLine(p) { return p.area + (p.note ? " · " + p.note : ""); }

  // 답변 영역 안의 단계별 시각화
  function renderViz(viz, state, ui) {
    var P = root.PLACES, F = root.FARE;
    var origin = state.facts.origin === "fixed" ? P.origin : P.wrongOrigin;
    var total = root.fareOf(state);
    switch (viz.type) {
      case "understood":
        return '<div class="rows">' + row("출발", "서울 용산역") + row("도착", P.dest.name) + row("택시", "모범택시") + row("할인", "쿠폰 적용") + "</div>";
      case "permission":
        return '<div class="card app-tile"><div class="app-icon">택</div><div><div class="v">마음택시</div><div class="area">택시 호출 앱</div></div></div>';
      case "place": {
        var p = P[viz.place];
        return '<div class="card big place">' + mapArt(viz.place) + '<div class="place-text"><div class="k">' + esc(viz.label) + '</div><div class="v">' + esc(p.name) + '</div><div class="area">' + esc(placeLine(p)) + "</div></div></div>";
      }
      case "car":
        return '<div class="card choice on"><div><div class="v">모범택시</div><div class="area">' + won(F.deluxe) + '</div></div><span class="tag">말씀하신 택시</span></div>' +
          '<div class="card choice"><div><div class="v">일반택시</div><div class="area">' + won(F.deluxe - 2000) + "</div></div></div>";
      case "fare":
        return '<div class="rows">' + row("모범택시 요금", won(F.deluxe)) +
          (state.facts.coupon ? row("할인 쿠폰", "−" + won(F.coupon), "good") : row("할인 쿠폰", "적용 안 함", "flag")) +
          row("결제할 금액", won(total), "total") + "</div>";
      case "keypad": {
        var n = (ui && ui.pin) || 0, dots = "";
        for (var i = 0; i < 4; i++) dots += '<i class="' + (i < n ? "on" : "") + '"></i>';
        var keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map(function (k) {
          if (!k) return '<button class="key" tabindex="-1" aria-hidden="true"></button>';
          return '<button class="key" data-action="key:' + k + '" data-key="' + k + '"' + (k === "del" ? ' aria-label="지우기"><span class="del">지우기</span>' : ">" + k) + "</button>";
        }).join("");
        return '<div class="dots" aria-label="입력한 자리 ' + n + '개">' + dots + '</div><div class="keys">' + keys + "</div>";
      }
      case "summary":
        return '<div class="rows">' + row("출발", origin.area.split(" ")[0] + " " + origin.name) + row("도착", P.dest.name) + row("택시", "모범택시") +
          row("쿠폰", state.facts.coupon ? "적용됨" : "적용 안 함") + row("결제할 금액", won(total), "total") + "</div>";
      case "eta":
        if (state.facts.cancelled) return '<div class="card big"><div class="k">호출</div><div class="v">취소됨</div><div class="area">요금은 나가지 않아요</div></div>';
        return '<div class="card big"><div class="k">도착까지</div><div class="v">3분</div><div class="area">서울 32바 1234 · 흰색 모범택시</div></div>';
    }
    return "";
  }

  function sayOf(step, state) {
    if (step.id === "fare" && state.facts.coupon) return step.sayAfter;
    if (step.id === "done" && state.facts.cancelled) return step.sayAfter;
    return step.say;
  }

  // 직전 사용자 말 (방금 말한 것에 AI가 답하는 경우)
  function lastUserLine(state) {
    var h = state.history;
    for (var i = h.length - 1; i >= 0; i--) if (h[i].who === "user") return h[i].text;
    return "";
  }

  function ownerOf(state, step) {
    if (state.overlay === "stopped" || state.overlay === "back") return "paused";
    return step.owner;
  }
  var OWNER_TEXT = { ai: "AI가 앱을 쓰는 중", user: "내가 입력하는 중", none: "AI 도우미", paused: "AI가 멈춰 있어요" };

  // 내가 한 말: 하얀 AI 박스 바깥 위, 오른쪽 고정 자리
  function mineHTML(state, step, ui) {
    if (state.overlay === "history" && ui.past) return mineHTML(ui.past.state, ui.past.step, { past: true });
    var o = state.overlay;
    var mine = o === "stopped" ? "멈춰 줘" : o === "back" ? "뒤로 가기" : step.kind === "start" ? "" : lastUserLine(state);
    return '<div class="me' + (mine ? "" : " empty") + '">' + esc(mine) + "</div>";
  }

  function answerHTML(state, step, ui) {
    if (state.overlay === "history" && ui.past) {
      return answerHTML(ui.past.state, ui.past.step, { past: true, typed: null, pin: 0 });
    }
    // 듣는 중에는 답변 영역은 지금 단계 그대로, 입력 영역만 바뀜
    var o = state.overlay === "listening" ? null : state.overlay, fullSay, h = "";
    if (o === "stopped") {
      fullSay = "멈췄어요";
      h += '<div class="viz"><div class="card"><div class="k">멈춘 곳</div><div class="v">' + esc(root.backLabel(state) || "시작 전") + "</div></div></div>";
    } else if (o === "back") {
      fullSay = "방금 한 일을 되돌릴까요?";
      h += '<div class="viz"><div class="card big"><div class="k">방금 한 일</div><div class="v">' + esc(root.backLabel(state)) + '</div></div>' + "</div>";
    } else if (o === "appview") {
      return '<div class="appshot" id="appshot"></div>';
    } else {
      fullSay = sayOf(step, state);
    }
    var shown = ui.typed == null ? fullSay : fullSay.slice(0, ui.typed);
    var head = '<div class="turn-ai"><div class="say" data-full="' + esc(fullSay) + '">' + esc(shown) + "</div></div>";
    if (o) return head + h;

    var body = "";
    if (step.kind === "start") {
      body += '<div class="start-choices">' +
        '<button class="' + (state.mode === "voice" ? "primary" : "") + '" data-action="start:voice">말로 하기</button>' +
        '<button class="' + (state.mode === "text" ? "primary" : "") + '" data-action="start:text">글로 쓰기</button></div>';
    } else if (step.viz) {
      body += '<div class="viz">' + renderViz(step.viz, state, ui) + "</div>";
    }
    if (step.kind === "announce" && !ui.past && !state.overlay) {
      body += '<div class="wait' + (ui.playing ? " run" : "") + '" style="--wait-ms:' + step.waitMs + 'ms"><div class="label">' + esc(step.wait) +
        '</div><div class="bar"><div class="fill"></div></div></div>';
    }
    return head + body;
  }

  function chipsHTML(state, step) {
    var o = state.overlay;
    if (o === "stopped") return btn("이어서 하기", "close", "chip primary") + btn("처음부터 다시 하기", "back:quit");
    if (o === "back") return btn("계속하기", "back:continue", "chip primary") + btn("방금 한 일 되돌리기", "back:undo");
    if (o === "history") return btn("지금으로 돌아가기", "close", "chip primary");
    if (o === "appview") return btn("대화로 돌아가기", "close", "chip primary");
    if (o === "listening") return btn("취소", "close");
    return (step.chips || []).filter(function (c) {
      if (c.action === "applyCoupon" && state.facts.coupon) return false;
      if (c.action === "cancelCall" && state.facts.cancelled) return false;
      return true;
    }).map(function (c) { return btn(c.label, "chip:" + c.action, c.primary ? "chip primary" : "chip"); }).join("");
  }

  function inputHTML(state, step, ui) {
    if (step.kind === "start" && !state.overlay) return "";
    if (state.mode === "voice") {
      var on = state.overlay === "listening";
      if (on) {
        return '<div class="listen-field"><span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
          '<span class="heard">' + (ui.dictation ? esc(ui.dictation) : '<span class="hint">말씀하세요</span>') + '<span class="caret"></span></span>' +
          '<button class="listen-done" data-action="talk-done" aria-label="다 말했어요">완료</button></div>';
      }
      return '<button class="talk-btn' + (on ? " on" : "") + '" data-action="' + (on ? "talk-done" : "talk") + '" aria-label="' + (on ? "다 말했어요" : "누르고 말하기") + '">' + MIC + "</button>" +
        '<div class="talk-label">' + (on ? "다 말했으면 한 번 더 누르세요" : "누르고 말하기") + "</div>";
    }
    return '<div class="text-box"><textarea rows="2" placeholder="여기에 써서 시킬 수 있어요" aria-label="AI에게 쓰기">' + esc(ui.draft || "") + "</textarea>" +
      '<button class="send-btn" data-action="send">보내기</button></div>';
  }

  var ARROW_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var CHEV_UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
  var CHEV_DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  var NAV = '<button data-action="navback" aria-label="뒤로 가기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 5l-7 7 7 7"/></svg></button>' +
    '<button aria-label="홈" tabindex="-1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7"/></svg></button>' +
    '<button aria-label="최근 앱" tabindex="-1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="6" width="12" height="12" rx="2"/></svg></button>';

  function render(rootEl, state, scenario, ui) {
    ui = ui || {};
    var steps = scenario.steps, step = steps[state.stepIndex];
    var screen = root.screenOf(state);
    document.body.dataset.screen = String(screen);
    var q = function (sel) { return rootEl.querySelector(sel); };

    var owner = ownerOf(state, step);
    var top = q("#topbar");
    top.dataset.owner = owner;
    top.innerHTML = "";

    var turns = q("#turns"), t = ui.turn || { i: 0, n: 0 };
    turns.hidden = step.kind === "start" && !state.overlay;
    var past = state.overlay === "history";
    turns.innerHTML =
      '<button data-action="turn:prev" aria-label="이전 대화"' + (t.i <= 0 ? " disabled" : "") + ">" + ARROW_L + "<span>이전</span></button>" +
      '<span class="where">' + (past ? "지난 대화 " + (t.i + 1) + " / " + t.n : "") + "</span>" +
      '<button data-action="turn:next" aria-label="다음 대화"' + (past ? "" : " disabled") + "><span>다음</span>" + ARROW_R + "</button>";

    q("#mine").innerHTML = mineHTML(state, step, ui);
    q("#answer").innerHTML = answerHTML(state, step, ui);
    if (state.overlay === "appview") root.drawTaxiApp(q("#appshot"), state);
    q("#answer").classList.toggle("past", state.overlay === "history");
    rootEl.classList.toggle("appview", state.overlay === "appview");
    q("#aux").innerHTML = chipsHTML(state, step);
    var input = q("#input");
    var key = state.mode + "|" + (state.overlay === "listening") + "|" + (step.kind === "start" && !state.overlay);
    if (input.dataset.key !== key || state.mode === "voice") { input.innerHTML = inputHTML(state, step, ui); input.dataset.key = key; }
    var nav = q("#navbar");
    if (!nav.innerHTML) nav.innerHTML = NAV;
  }

  var api = { render: render, renderViz: renderViz };
  if (typeof module !== "undefined") module.exports = api;
  else for (var k in api) root[k] = api[k];
})(this);
