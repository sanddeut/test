// 「앱 화면 보기」에서만 보이는 마음택시 앱 화면 — 단순한 도형으로 그려요 (상시 노출하지 않음).
(function (root) {
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function appModel(state, steps, places, fare) {
    var id = steps[state.stepIndex].id;
    var order = steps.map(function (s) { return s.id; });
    var at = function (sid) { return state.stepIndex >= order.indexOf(sid); };
    var origin = state.facts.origin === "fixed" ? places.origin : places.wrongOrigin;
    return {
      origin: at("origin") ? origin.area + " " + origin.name : "",
      dest: at("dest") ? places.dest.name : "",
      car: at("car") ? "모범택시" : "",
      fare: at("fare") ? (fare.deluxe - (state.facts.coupon ? fare.coupon : 0)).toLocaleString("ko-KR") + "원" : "",
      coupon: at("fare") ? (state.facts.coupon ? "적용됨" : "선택 안 함") : "",
      focus: { origin: "origin", fixOrigin: "origin", originFixed: "origin", dest: "dest", car: "car", fare: "coupon", pay: "pay", final: "call", done: "call" }[id] || "",
    };
  }

  function drawTaxiApp(container, state) {
    var steps = root.SCENARIO.steps;
    var m = appModel(state, steps, root.PLACES, root.FARE);
    var field = function (key, label, value) {
      return '<div class="ta-field' + (m.focus === key ? " focus" : "") + '"><span>' + label + "</span><b>" + esc(value || "—") + "</b></div>";
    };
    container.innerHTML =
      '<div class="ta">' +
      '<div class="ta-head">마음택시</div>' +
      '<svg class="ta-map" viewBox="0 0 340 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<rect width="340" height="120" fill="#EEF0EC"/>' +
      '<path d="M0 80 L340 60 M120 0 L150 120 M250 0 L230 120" stroke="#fff" stroke-width="10"/>' +
      (m.dest ? '<path d="M70 86 C140 30 200 90 280 40" stroke="#5A3FD1" stroke-width="4" fill="none"/>' : "") +
      (m.origin ? '<circle cx="70" cy="86" r="7" fill="#1B1A1F"/>' : "") +
      (m.dest ? '<circle cx="280" cy="40" r="7" fill="#5A3FD1"/>' : "") +
      "</svg>" +
      '<div class="ta-body">' +
      field("origin", "출발", m.origin) +
      field("dest", "도착", m.dest) +
      field("car", "택시", m.car) +
      field("coupon", "쿠폰", m.coupon) +
      field("pay", "예상 금액", m.fare) +
      '<div class="ta-call' + (m.focus === "call" ? " focus" : "") + '">호출하기</div>' +
      "</div></div>";
  }

  var api = { drawTaxiApp: drawTaxiApp, appModel: appModel };
  if (typeof module !== "undefined") module.exports = api;
  else for (var k in api) root[k] = api[k];
})(this);
