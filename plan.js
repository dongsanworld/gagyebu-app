// 연간계획 메모: 연도마다 올해 목표와 1~12월 계획을 적습니다.
const PLAN_KEY = "gagyebu-plan"; // { "2027": { goal: "...", months: ["1월 계획", ...] } }
const $ = (id) => document.getElementById(id);
let plans = JSON.parse(localStorage.getItem(PLAN_KEY) || "{}");
let year = Math.min(2037, Math.max(2026, new Date().getFullYear()));

for (let y = 2026; y <= 2037; y++) $("plan-year").append(new Option(tr("{y} 계획", { y: yearName(y) }), y));

// 참고 자료: 달마다 내는 세금 (일반적인 납부 기한). '사업자' 표시는 장사·사업을 하는 경우만
const TAXES = [
  ["자동차세 연납(할인) · 16~31일", "등록면허세 · 16~31일", "[사업] 부가세 확정 · 25일"],
  ["연말정산 결과 · 2월 월급 반영", "[사업] 사업장현황신고 · 10일"],
  ["자동차세 연납 · 16~31일", "[법인] 법인세 · 31일"],
  ["[사업] 부가세 예정 · 25일", "[법인] 법인지방소득세 · 30일"],
  ["종합소득세(부업 등) · 31일까지"],
  ["자동차세 1기분 · 16~30일", "자동차세 연납 · 16~30일", "[사업] 성실신고 소득세 · 30일"],
  ["재산세(주택½·건물) · 16~31일", "[사업] 부가세 확정 · 25일"],
  ["주민세 개인분 · 16~31일", "[사업] 주민세 사업소분 · 31일"],
  ["재산세(주택½·토지) · 16~30일", "자동차세 연납 · 16~30일"],
  ["[사업] 부가세 예정 · 25일"],
  ["[사업] 소득세 중간예납 · 30일"],
  ["자동차세 2기분 · 16~31일", "종부세(대상자만) · 1~15일"],
];

// 입력 칸 괄호 안에 보여줄, 가정에서 그 달에 주로 챙기는 일
const HOME = [
  "자동차세 연납, 등록면허세, 새해 예산 짜기",
  "설 명절 비용, 연말정산 확인, 새 학기 준비",
  "새 학기 교육비, 보험 점검",
  "봄맞이 집 정리, 옷·생활용품",
  "어린이날·어버이날, 종합소득세",
  "자동차세 1기분, 상반기 결산",
  "재산세 1차, 여름휴가 비용",
  "주민세, 여름 전기요금",
  "추석 명절 비용, 재산세 2차",
  "겨울옷·난방 준비, 건강검진",
  "김장 비용, 난방비",
  "자동차세 2기분, 종합부동산세(대상자), 연말 결산",
];

const local = typeof LOCAL === "object" ? LOCAL[LANG] : undefined; // 한국어면 없음
// 참고 상자를 그 나라 정보로 바꿈
if (local) {
  const ref = document.querySelector("section.tax-ref");
  const title = document.createElement("strong");
  title.textContent = local.title;
  const list = document.createElement("ul");
  list.append(...local.lines.map((text) => Object.assign(document.createElement("li"), { textContent: text })));
  const note = document.createElement("p");
  note.append(...local.note.map((part) => (typeof part === "string" ? part
    : Object.assign(document.createElement("a"), { textContent: part[0], href: part[1], target: "_blank", rel: "noopener" }))));
  ref.replaceChildren(title, list, note);
}

// 항목마다 '실행' 버튼: 한 줄이 한 항목. 누르면 '완료'가 되고 글에 빨간 줄이 그어짐 (다시 누르면 취소)
// 저장 모양: months[m]은 항목을 줄바꿈으로 이은 글, done[칸]은 항목 순서대로 완료 여부 (옛 기록도 그대로 읽음)
const lists = []; // { key: "goal" 또는 달 번호, host, hint }
const textOf = (row) => row.children[0].value.trim();

function fit(area) {
  area.style.height = "auto";
  if (area.scrollHeight) area.style.height = area.scrollHeight + "px";
}

function paint(row) {
  const [area, struck, button, del] = row.children;
  const written = !!area.value.trim();
  const on = written && row.done;
  button.hidden = !written;
  button.textContent = tr(on ? "✅ 완료" : "▶ 실행");
  button.setAttribute("aria-pressed", on);
  area.hidden = on;
  struck.hidden = !on;
  struck.textContent = on ? area.value : ""; // 완료한 항목은 가운데에 빨간 줄을 그은 글로 보여줌
  del.hidden = !on; // 완료한 줄에만 삭제 버튼
  row.classList.toggle("done", on);
  if (!on) fit(area);
}

// 맨 아래에는 항상 빈 줄 하나 (여기에 적으면 새 항목)
function tail(list) {
  const rows = [...list.host.children];
  while (rows.length > 1 && !textOf(rows.at(-1)) && !textOf(rows.at(-2))) rows.pop().remove();
  if (!rows.length || textOf(rows.at(-1))) list.host.append(itemRow(list));
  const last = list.host.lastElementChild;
  for (const row of list.host.children) row.children[0].placeholder = row === last ? (list.host.children.length === 1 ? list.hint : tr("메모 적기")) : "";
}

function itemRow(list, text = "", done = false) {
  const row = document.createElement("div");
  row.className = "plan-row";
  const area = Object.assign(document.createElement("textarea"), { rows: 1, value: text });
  area.setAttribute("aria-label", tr("계획 항목"));
  const struck = Object.assign(document.createElement("p"), { className: "done-text" });
  const button = Object.assign(document.createElement("button"), { type: "button", className: "done-btn" });
  const del = Object.assign(document.createElement("button"), { type: "button", className: "del-btn", textContent: tr("삭제") });
  row.append(area, struck, button, del);
  row.done = done;
  paint(row);

  area.addEventListener("input", () => {
    // 여러 줄을 붙여넣으면 한 줄씩 항목으로 나눔
    const parts = area.value.split(/\r?\n/).map((t) => t.trim());
    if (parts.length > 1) {
      area.value = parts[0];
      let prev = row;
      for (const t of parts.slice(1).filter(Boolean)) {
        const next = itemRow(list, t);
        prev.after(next);
        prev = next;
      }
    }
    paint(row);
    tail(list);
    save();
  });
  area.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault(); // 줄바꿈 대신 다음 항목으로
    if (!textOf(row)) return;
    tail(list);
    row.nextElementSibling?.children[0].focus();
  });
  area.addEventListener("focus", () => {
    // 다른 항목을 적기 시작하면 중간의 빈 줄은 치움
    for (const l of lists) for (const r of [...l.host.children]) if (r !== row && r !== l.host.lastElementChild && !textOf(r)) r.remove();
  });
  button.addEventListener("click", () => {
    row.done = !row.done;
    paint(row);
    save();
  });
  del.addEventListener("click", () => {
    if (!confirm(tr("완료한 이 항목을 삭제할까요? 되돌릴 수 없어요."))) return;
    row.remove();
    tail(list);
    save();
  });
  return row;
}

function fillList(list, text, flags) {
  const lines = String(text || "").split("\n").map((t) => t.trim()).filter(Boolean);
  const all = flags === true; // 처음 만든 방식: 칸 전체 완료
  list.host.replaceChildren(...lines.map((t, i) => itemRow(list, t, all || !!flags?.[i])));
  tail(list);
}

for (const list of [{ key: "goal", host: $("plan-goal"), hint: tr("예: 1년에 600만 원 모으기, 보험 점검하기") }]) lists.push(list);

for (let m = 0; m < 12; m++) {
  const section = document.createElement("section");
  section.className = "plan-card";
  const label = document.createElement("label");
  label.textContent = monthName(m);
  const host = document.createElement("div");
  host.className = "plan-items";
  const hint = tr("이 달의 계획 ({home})", { home: local ? local.home[m] : HOME[m] });
  const tax = document.createElement("div");
  tax.className = "tax-ref";
  const title = document.createElement("strong");
  title.textContent = tr("💡 이 달에 내는 세금");
  const list = document.createElement("ul");
  for (const text of (local ? local.taxes : TAXES)[m]) {
    // 왼쪽에는 세금 이름, 오른쪽에는 날짜를 줄 맞춰 표시
    const li = document.createElement("li");
    for (const part of text.split(" · ")) {
      const span = document.createElement("span");
      span.textContent = part;
      li.append(span);
    }
    list.append(li);
  }
  tax.append(title, list);
  tax.hidden = !list.children.length; // 낼 세금이 없는 달
  section.append(label, tax, host);
  $("plan-months").append(section);
  lists.push({ key: m, host, hint });
}

function show() {
  const plan = plans[year] || {};
  $("plan-year").value = year;
  $("goal-label").textContent = tr("{y} 목표", { y: yearName(year) });
  for (const list of lists) {
    fillList(list, list.key === "goal" ? plan.goal : plan.months?.[list.key], plan.done?.[list.key]);
  }
  for (const area of document.querySelectorAll(".plan-row textarea")) fit(area);
}

function save() {
  const out = { goal: "", months: [], done: {} };
  for (const list of lists) {
    const rows = [...list.host.children].filter(textOf);
    const text = rows.map(textOf).join("\n");
    if (list.key === "goal") out.goal = text;
    else out.months[list.key] = text;
    const flags = rows.map((r) => !!r.done);
    if (flags.some(Boolean)) out.done[list.key] = flags; // 지운 항목의 표시는 저절로 없어짐
  }
  plans[year] = out;
  try {
    localStorage.setItem(PLAN_KEY, JSON.stringify(plans));
    $("plan-msg").textContent = tr("저장했어요.");
  } catch {
    $("plan-msg").textContent = tr("저장하지 못했어요. 폰의 저장 공간을 확인해 주세요.");
  }
}

function goTo(y) {
  year = Math.min(2037, Math.max(2026, y));
  $("plan-msg").textContent = "";
  show();
}

$("plan-clear-done").addEventListener("click", () => {
  const done = [...document.querySelectorAll(".plan-row")].filter((r) => r.done && textOf(r));
  if (!done.length) return alert(tr("완료한 항목이 없어요."));
  if (!confirm(tr("{y}의 완료한 항목 {n}개를 모두 삭제할까요? 되돌릴 수 없어요.", { y: yearName(year), n: done.length }))) return;
  done.forEach((r) => r.remove());
  lists.forEach(tail);
  save();
});
$("plan-save").addEventListener("click", save); // 적는 대로 저장되지만, 눌러서 확인할 수도 있게
$("plan-year").addEventListener("change", () => goTo(Number($("plan-year").value)));
$("prev-year").addEventListener("click", () => goTo(year - 1));
$("next-year").addEventListener("click", () => goTo(year + 1));
// 백업을 불러온 뒤 '뒤로 가기'로 돌아와도 새 내용이 보이게
function reload() {
  plans = JSON.parse(localStorage.getItem(PLAN_KEY) || "{}");
  show();
}
window.addEventListener("pageshow", reload);
// 다른 창에서 저장한 내용을 덮어쓰지 않게 바로 다시 읽음
window.addEventListener("storage", (e) => (e.key === null || e.key === PLAN_KEY) && reload());

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
show();
