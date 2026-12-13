// 여행계획 메모: 여행지, 기간, 항목별 예상 경비, 메모를 저장합니다.
const TRIP_KEY = "gagyebu-trips"; // [{ id, place, start, end, costs: { 항공권: { amount, cur } }, memo }]
const COSTS = ["항공권", "숙박비", "렌트", "교통비", "식비", "관광·입장료", "쇼핑", "여행자보험", "기타"];
const $ = (id) => document.getElementById(id);
let trips = JSON.parse(localStorage.getItem(TRIP_KEY) || "[]");
let fx = JSON.parse(localStorage.getItem("gagyebu-fx") || "null"); // 가계부와 같은 환율
let editingId = null;
const MAX_TRIPS = 20;

const won = (n) => Math.round(n).toLocaleString("ko-KR") + "원";

// 달러·엔은 마지막으로 받은 환율로 원화 계산 (예상 경비라 볼 때마다 새 환율 적용)
function toWon(cost) {
  if (!cost || !(cost.amount > 0)) return 0;
  if (cost.cur === "KRW") return cost.amount;
  if (!fx) return 0;
  return cost.cur === "USD" ? cost.amount * fx.krw : (cost.amount / fx.jpy) * fx.krw;
}
const totalOf = (costs) => COSTS.reduce((s, name) => s + toWon(costs?.[name]), 0);

const rows = COSTS.map((name) => {
  const row = document.createElement("div");
  row.className = "cost-row";
  const label = document.createElement("span");
  label.textContent = name;
  const pick = document.createElement("select");
  pick.setAttribute("aria-label", name + " 통화");
  pick.append(new Option("원", "KRW"), new Option("달러", "USD"), new Option("엔", "JPY"));
  const input = document.createElement("input");
  input.type = "number";
  input.min = "0";
  input.step = "any";
  input.inputMode = "decimal";
  input.placeholder = "0";
  input.setAttribute("aria-label", name + " 금액");
  row.append(label, pick, input);
  $("trip-costs").append(row);
  input.addEventListener("input", renderTotal);
  pick.addEventListener("change", renderTotal);
  return { name, pick, input };
});

function readCosts() {
  const costs = {};
  for (const r of rows) {
    const amount = Number(r.input.value);
    if (amount > 0) costs[r.name] = { amount, cur: r.pick.value };
  }
  return costs;
}

function daysText(start, end) {
  if (!start || !end || end < start) return "";
  const nights = Math.round((Date.parse(end) - Date.parse(start)) / 86400000);
  return nights ? `${nights}박 ${nights + 1}일` : "당일치기";
}

function renderTotal() {
  const costs = readCosts();
  $("trip-total").textContent = won(totalOf(costs));
  const foreign = Object.values(costs).some((c) => c.cur !== "KRW");
  $("trip-rate").textContent = !foreign ? ""
    : fx ? `환율 ${fx.date} 기준으로 원화 계산 (참고용)`
      : "환율을 아직 받지 못해 달러·엔 금액은 합계에서 빠졌어요.";
  $("trip-days").textContent = daysText($("trip-start").value, $("trip-end").value);
}

function renderList() {
  const sorted = [...trips].sort((a, b) => a.start.localeCompare(b.start));
  $("trip-list").replaceChildren(...sorted.map((t) => {
    const li = document.createElement("li");
    li.className = "plan-card";
    const add = (tag, text, className) => {
      const el = document.createElement(tag);
      el.textContent = text;
      if (className) el.className = className;
      li.append(el);
      return el;
    };
    add("strong", `${sorted.indexOf(t) + 1}. ${t.place}`, "trip-place");
    add("div", `${t.start} ~ ${t.end} · ${daysText(t.start, t.end)}`, "money-hint");
    for (const name of COSTS) {
      const c = t.costs?.[name];
      if (!c) continue;
      const original = c.cur === "KRW" ? "" : ` (${c.cur === "USD" ? "$" : "¥"}${c.amount.toLocaleString("ko-KR")})`;
      const line = add("div", "", "cost-line");
      for (const text of [name + original, won(toWon(c))]) {
        const span = document.createElement("span");
        span.textContent = text;
        line.append(span);
      }
    }
    const total = add("p", "", "card-total");
    const label = document.createElement("span");
    label.textContent = "예상 경비 합계";
    const amount = document.createElement("strong");
    amount.className = "amount-expense";
    amount.textContent = won(totalOf(t.costs));
    total.append(label, amount);
    if (t.memo) add("div", t.memo, "trip-memo");

    const actions = add("div", "", "trip-actions");
    for (const [text, run] of [["수정", () => startEdit(t)], ["삭제", () => remove(t)]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.addEventListener("click", run);
      actions.append(b);
    }
    return li;
  }));
  // 남은 자리는 번호만 있는 빈 칸으로 보여줌 (모두 20칸)
  for (let n = trips.length + 1; n <= MAX_TRIPS; n++) {
    const li = document.createElement("li");
    li.className = "trip-slot";
    li.textContent = `${n}. 비어 있음`;
    $("trip-list").append(li);
  }
  $("trip-count").textContent = `${trips.length} / ${MAX_TRIPS}곳`;
}

function store() {
  try {
    localStorage.setItem(TRIP_KEY, JSON.stringify(trips));
    return true;
  } catch {
    $("trip-msg").textContent = "저장하지 못했어요. 폰의 저장 공간을 확인해 주세요.";
    return false;
  }
}

function resetForm() {
  editingId = null;
  $("trip-form").reset();
  $("trip-end").min = "2025-01-01";
  $("trip-submit").textContent = "여행계획 저장";
  $("trip-cancel").hidden = true;
  renderTotal();
}

function startEdit(t) {
  editingId = t.id;
  $("trip-place").value = t.place;
  $("trip-start").value = t.start;
  $("trip-end").min = t.start;
  $("trip-end").value = t.end;
  $("trip-memo").value = t.memo || "";
  for (const r of rows) {
    r.pick.value = t.costs?.[r.name]?.cur || "KRW";
    r.input.value = t.costs?.[r.name]?.amount ?? "";
  }
  $("trip-submit").textContent = "수정 완료";
  $("trip-cancel").hidden = false;
  $("trip-msg").textContent = "";
  renderTotal();
  $("trip-form").scrollIntoView({ behavior: "smooth", block: "start" });
}

function remove(t) {
  if (!confirm(`"${t.place}" 여행계획을 삭제할까요?`)) return;
  trips = trips.filter((x) => x.id !== t.id);
  if (editingId === t.id) resetForm();
  store();
  renderList();
}

$("trip-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const data = {
    place: $("trip-place").value.trim(),
    start: $("trip-start").value,
    end: $("trip-end").value,
    costs: readCosts(),
    memo: $("trip-memo").value.trim(),
  };
  if (editingId === null && trips.length >= MAX_TRIPS) {
    $("trip-msg").textContent = `여행은 ${MAX_TRIPS}곳까지 저장할 수 있어요. 지난 여행을 삭제해 주세요.`;
    return;
  }
  if (editingId === null) trips.push({ id: Math.max(Date.now(), ...trips.map((x) => x.id + 1)), ...data });
  else trips = trips.map((x) => (x.id === editingId ? { ...x, ...data } : x));
  if (!store()) return;
  resetForm();
  $("trip-msg").textContent = "저장했어요. 아래 '저장한 여행'에서 볼 수 있어요.";
  renderList();
});
$("trip-cancel").addEventListener("click", resetForm);
$("trip-start").addEventListener("change", () => {
  const start = $("trip-start").value;
  $("trip-end").min = start || "2025-01-01";
  if (!$("trip-end").value || $("trip-end").value < start) $("trip-end").value = start;
  renderTotal();
});
$("trip-end").addEventListener("change", renderTotal);

fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=KRW,JPY")
  .then((res) => res.json())
  .then((data) => {
    const next = { date: data.date, krw: data.rates.KRW, jpy: data.rates.JPY };
    if (!(next.krw > 0 && next.jpy > 0)) return;
    fx = next;
    localStorage.setItem("gagyebu-fx", JSON.stringify(fx));
    renderTotal();
    renderList();
  })
  .catch(() => {}); // 인터넷이 없으면 마지막으로 받은 환율 사용

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
renderTotal();
renderList();
