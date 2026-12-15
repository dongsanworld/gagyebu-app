// 여행계획 메모: 여행지, 기간, 항목별 예상 경비, 메모를 저장합니다.
const TRIP_KEY = "gagyebu-trips"; // [{ id, place, start, end, costs: { 항공권: { amount, cur } }, memo }]
const COSTS = ["항공권", "숙박비", "렌트", "교통비", "식비", "관광·입장료", "쇼핑", "여행자보험", "기타"];
const $ = (id) => document.getElementById(id);
let trips = JSON.parse(localStorage.getItem(TRIP_KEY) || "[]");
let editingId = null;
const BASE_TRIPS = 20; // 처음 보이는 칸 수. 넘으면 '추가 기록' 칸이 이어짐
const MAX_TRIPS = 100; // 폰 저장 공간을 지키기 위한 넉넉한 한도

// 달러·엔은 마지막으로 받은 환율로 원화 계산 (예상 경비라 볼 때마다 새 환율 적용)
function costWon(cost) {
  if (!cost || !(cost.amount > 0)) return 0;
  if (cost.cur !== "KRW" && !fx) return 0;
  const raw = cost.cur === "KRW" ? cost.amount : cost.cur === "USD" ? cost.amount * fx.krw : (cost.amount / fx.jpy) * fx.krw;
  const orig = cost.cur === "KRW" ? undefined : { currency: cost.cur, amount: cost.amount };
  return worth({ amount: CUR === "KRW" ? Math.round(raw) : raw, orig }); // 합계 = 보이는 줄의 합
}
const totalOf = (costs) => COSTS.reduce((s, name) => s + costWon(costs?.[name]), 0);

const rows = COSTS.map((name) => {
  const row = document.createElement("div");
  row.className = "cost-row";
  const label = document.createElement("span");
  label.textContent = tr(name);
  const pick = document.createElement("select");
  pick.setAttribute("aria-label", tr("{name} 통화", { name: tr(name) }));
  pick.append(new Option(tr("원"), "KRW"), new Option(tr("달러"), "USD"), new Option(tr("엔"), "JPY"));
  pick.value = CUR; // 고른 버전의 통화부터
  const input = document.createElement("input");
  input.type = "text"; // 숫자 칸은 쉼표를 넣을 수 없어서 글자 칸을 씀
  input.inputMode = "decimal";
  input.placeholder = "0";
  input.setAttribute("aria-label", tr("{name} 금액", { name: tr(name) }));
  row.append(label, pick, input);
  $("trip-costs").append(row);
  input.addEventListener("input", () => {
    showCommas(input);
    renderTotal();
  });
  pick.addEventListener("change", renderTotal);
  return { name, pick, input };
});

// 1000000 → "1,000,000" (소수점 아래는 적은 그대로)
function withCommas(text) {
  const [whole, ...rest] = String(text).replace(/[^0-9.]/g, "").split(".");
  const head = whole.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+$)/g, ",");
  return rest.length ? `${head}.${rest.join("")}` : head;
}

// 적는 동안 쉼표를 넣음. 커서는 앞에 있던 숫자 개수에 맞춰 둠
function showCommas(input) {
  let before = input.value.slice(0, input.selectionStart).replace(/[^0-9.]/g, "").length;
  input.value = withCommas(input.value);
  let pos = 0;
  while (before > 0 && pos < input.value.length) if (input.value[pos++] !== ",") before--;
  input.setSelectionRange(pos, pos);
}

function readCosts() {
  const costs = {};
  for (const r of rows) {
    const amount = Number(r.input.value.replaceAll(",", ""));
    if (amount > 0) costs[r.name] = { amount, cur: r.pick.value };
  }
  return costs;
}

function daysText(start, end) {
  if (!start || !end || end < start) return "";
  const nights = Math.round((Date.parse(end) - Date.parse(start)) / 86400000);
  if (nights === 1) return tr("1박 2일"); // 영어는 1일 때 단수형
  return nights ? tr("{n}박 {d}일", { n: nights, d: nights + 1 }) : tr("당일치기");
}

function renderTotal() {
  const costs = readCosts();
  $("trip-total").textContent = won(totalOf(costs));
  const foreign = Object.values(costs).some((c) => c.cur !== "KRW");
  $("trip-rate").textContent = !foreign ? ""
    : fx ? tr("환율 {date} 기준으로 원화 계산 (참고용)", { date: fx.date })
      : tr("환율을 아직 받지 못해 달러·엔 금액은 합계에서 빠졌어요.");
  $("trip-days").textContent = daysText($("trip-start").value, $("trip-end").value);
}

function renderList() {
  const sorted = [...trips].sort((a, b) => a.start.localeCompare(b.start));
  const cards = sorted.map((t) => {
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
      for (const text of [tr(name) + original, won(costWon(c))]) {
        const span = document.createElement("span");
        span.textContent = text;
        line.append(span);
      }
    }
    const total = add("p", "", "card-total");
    const label = document.createElement("span");
    label.textContent = tr("예상 경비 합계");
    const amount = document.createElement("strong");
    amount.className = "amount-expense";
    amount.textContent = won(totalOf(t.costs));
    total.append(label, amount);
    if (t.memo) add("div", t.memo, "trip-memo");

    const actions = add("div", "", "trip-actions");
    for (const [text, run] of [[tr("수정"), () => startEdit(t)], [tr("삭제"), () => remove(t)]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.addEventListener("click", run);
      actions.append(b);
    }
    return li;
  });
  // 21번째부터는 '추가 기록' 구분선을 넣어 이어서 보여줌
  if (cards.length > BASE_TRIPS) {
    const more = document.createElement("li");
    more.className = "trip-more";
    more.textContent = tr("➕ 추가 기록 ({n}번째부터)", { n: BASE_TRIPS + 1 });
    cards.splice(BASE_TRIPS, 0, more);
  }
  $("trip-list").replaceChildren(...cards);
  // 남은 자리는 번호만 있는 빈 칸으로 보여줌 (기본 20칸, 가득 차면 다음 칸 하나)
  const slots = Math.min(MAX_TRIPS, Math.max(BASE_TRIPS, trips.length + 1));
  for (let n = trips.length + 1; n <= slots; n++) {
    const li = document.createElement("li");
    li.className = "trip-slot";
    li.textContent = tr("{n}. 비어 있음", { n });
    $("trip-list").append(li);
  }
  $("trip-count").textContent = tr("{n}곳", { n: trips.length });
}

function store() {
  try {
    localStorage.setItem(TRIP_KEY, JSON.stringify(trips));
    return true;
  } catch {
    $("trip-msg").textContent = tr("저장하지 못했어요. 폰의 저장 공간을 확인해 주세요.");
    return false;
  }
}

function resetForm() {
  editingId = null;
  $("trip-form").reset();
  for (const r of rows) r.pick.value = CUR;
  $("trip-end").min = "2025-01-01";
  $("trip-submit").textContent = tr("여행계획 저장");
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
    r.pick.value = t.costs?.[r.name]?.cur || CUR;
    r.input.value = withCommas(t.costs?.[r.name]?.amount ?? "");
  }
  $("trip-submit").textContent = tr("수정 완료");
  $("trip-cancel").hidden = false;
  $("trip-msg").textContent = "";
  renderTotal();
  $("trip-form").scrollIntoView({ behavior: "smooth", block: "start" });
}

function remove(t) {
  if (!confirm(tr('"{name}" 여행계획을 삭제할까요?', { name: t.place }))) return;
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
    $("trip-msg").textContent = tr("여행은 {max}곳까지 저장할 수 있어요. 지난 여행을 삭제해 주세요.", { max: MAX_TRIPS });
    return;
  }
  if (editingId === null) trips.push({ id: Math.max(Date.now(), ...trips.map((x) => x.id + 1)), ...data });
  else trips = trips.map((x) => (x.id === editingId ? { ...x, ...data } : x));
  if (!store()) return;
  resetForm();
  $("trip-msg").textContent = tr("저장했어요. 아래 '저장한 여행'에서 볼 수 있어요.");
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

// 日本語·English: 여행과 관련된 그 나라의 세금 안내
if (typeof LOCAL === "object" && LOCAL[LANG]) {
  const info = LOCAL[LANG].travel;
  const box = document.createElement("section");
  box.className = "plan-card travel-tax";
  const title = document.createElement("strong");
  title.textContent = info.title;
  const list = document.createElement("ul");
  list.append(...info.lines.map((text) => Object.assign(document.createElement("li"), { textContent: text })));
  const link = Object.assign(document.createElement("a"), { textContent: info.link[0], href: info.link[1], target: "_blank", rel: "noopener" });
  box.append(title, list, link);
  $("trip-form").before(box);
}

// 백업을 불러온 뒤 '뒤로 가기'로 돌아와도 새 내용이 보이게
window.addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  trips = JSON.parse(localStorage.getItem(TRIP_KEY) || "[]");
  resetForm();
  renderList();
});

// 다른 창에서 저장한 여행을 덮어쓰지 않게 바로 다시 읽음 (적던 칸은 그대로 둠)
window.addEventListener("storage", (e) => {
  if (e.key !== null && e.key !== TRIP_KEY) return;
  trips = JSON.parse(localStorage.getItem(TRIP_KEY) || "[]");
  if (editingId !== null && !trips.some((t) => t.id === editingId)) resetForm();
  renderList();
});

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
renderTotal();
renderList();
