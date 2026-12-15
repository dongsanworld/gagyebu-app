// 연간계획 메모: 연도마다 올해 목표와 1~12월 계획을 적습니다.
const PLAN_KEY = "gagyebu-plan"; // { "2027": { goal: "...", months: ["1월 계획", ...] } }
const $ = (id) => document.getElementById(id);
let plans = JSON.parse(localStorage.getItem(PLAN_KEY) || "{}");
let year = Math.min(2037, Math.max(2025, new Date().getFullYear()));

for (let y = 2025; y <= 2037; y++) $("plan-year").append(new Option(tr("{y} 계획", { y: yearName(y) }), y));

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

// 실행 표시: 내용을 적은 칸 아래에 버튼이 생기고, 누르면 '실행 완료'로 바뀜 (다시 누르면 취소)
const checks = []; // { key: "goal" 또는 달 번호, area, card, button }
function addCheck(key, area, card) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "done-btn";
  button.addEventListener("click", () => {
    const plan = (plans[year] ||= {});
    plan.done ||= {};
    plan.done[key] = !plan.done[key];
    save();
  });
  // 실행 완료한 칸은 입력 칸 대신 가운데에 빨간 줄을 그은 글로 보여줌 (고치려면 버튼을 다시 눌러 취소)
  const struck = document.createElement("p");
  struck.className = "done-text";
  area.after(struck, button);
  checks.push({ key, area, card, button, struck });
}
function mark() {
  for (const { key, area, card, button, struck } of checks) {
    const written = !!area.value.trim();
    const on = written && !!plans[year]?.done?.[key];
    button.hidden = !written;
    button.textContent = tr(on ? "✅ 실행 완료" : "☐ 실행했어요");
    button.setAttribute("aria-pressed", on);
    card.classList.toggle("done", on);
    area.hidden = on;
    struck.hidden = !on;
    struck.textContent = on ? area.value : "";
  }
}
addCheck("goal", $("plan-goal"), $("plan-goal").closest(".plan-card"));

const boxes = [];
for (let m = 0; m < 12; m++) {
  const section = document.createElement("section");
  section.className = "plan-card";
  const label = document.createElement("label");
  label.htmlFor = "plan-" + m;
  label.textContent = monthName(m);
  const area = document.createElement("textarea");
  area.id = "plan-" + m;
  area.rows = 3;
  area.placeholder = tr("이 달의 계획 ({home})", { home: local ? local.home[m] : HOME[m] });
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
  section.append(label, tax, area);
  $("plan-months").append(section);
  boxes.push(area);
  addCheck(m, area, section);
}

function show() {
  const plan = plans[year] || {};
  $("plan-year").value = year;
  $("goal-label").textContent = tr("{y} 목표", { y: yearName(year) });
  $("plan-goal").value = plan.goal || "";
  boxes.forEach((box, m) => (box.value = plan.months?.[m] || ""));
  mark();
}

function save() {
  const done = { ...plans[year]?.done };
  for (const { key, area } of checks) if (!area.value.trim() || !done[key]) delete done[key]; // 지운 내용의 표시는 없앰
  plans[year] = { goal: $("plan-goal").value, months: boxes.map((b) => b.value), done };
  mark();
  try {
    localStorage.setItem(PLAN_KEY, JSON.stringify(plans));
    $("plan-msg").textContent = tr("저장했어요.");
  } catch {
    $("plan-msg").textContent = tr("저장하지 못했어요. 폰의 저장 공간을 확인해 주세요.");
  }
}

function goTo(y) {
  year = Math.min(2037, Math.max(2025, y));
  $("plan-msg").textContent = "";
  show();
}

for (const box of [$("plan-goal"), ...boxes]) box.addEventListener("input", save);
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
