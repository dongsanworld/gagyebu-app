// 연간계획 메모: 연도마다 올해 목표와 1~12월 계획을 적습니다.
const PLAN_KEY = "gagyebu-plan"; // { "2027": { goal: "...", months: ["1월 계획", ...] } }
const $ = (id) => document.getElementById(id);
let plans = JSON.parse(localStorage.getItem(PLAN_KEY) || "{}");
let year = Math.min(2037, Math.max(2025, new Date().getFullYear()));

for (let y = 2025; y <= 2037; y++) $("plan-year").append(new Option(y + "년 계획", y));

const boxes = [];
for (let m = 0; m < 12; m++) {
  const section = document.createElement("section");
  section.className = "plan-card";
  const label = document.createElement("label");
  label.htmlFor = "plan-" + m;
  label.textContent = m + 1 + "월";
  const area = document.createElement("textarea");
  area.id = "plan-" + m;
  area.rows = 3;
  area.placeholder = "이 달의 계획 (예: 여행 적금, 자동차세)";
  section.append(label, area);
  $("plan-months").append(section);
  boxes.push(area);
}

function show() {
  const plan = plans[year] || {};
  $("plan-year").value = year;
  $("goal-label").textContent = `${year}년 목표`;
  $("plan-goal").value = plan.goal || "";
  boxes.forEach((box, m) => (box.value = plan.months?.[m] || ""));
}

function save() {
  plans[year] = { goal: $("plan-goal").value, months: boxes.map((b) => b.value) };
  try {
    localStorage.setItem(PLAN_KEY, JSON.stringify(plans));
    $("plan-msg").textContent = "저장했어요.";
  } catch {
    $("plan-msg").textContent = "저장하지 못했어요. 폰의 저장 공간을 확인해 주세요.";
  }
}

function goTo(y) {
  year = Math.min(2037, Math.max(2025, y));
  $("plan-msg").textContent = "";
  show();
}

for (const box of [$("plan-goal"), ...boxes]) box.addEventListener("input", save);
$("plan-year").addEventListener("change", () => goTo(Number($("plan-year").value)));
$("prev-year").addEventListener("click", () => goTo(year - 1));
$("next-year").addEventListener("click", () => goTo(year + 1));
// 백업을 불러온 뒤 '뒤로 가기'로 돌아와도 새 내용이 보이게
window.addEventListener("pageshow", () => {
  plans = JSON.parse(localStorage.getItem(PLAN_KEY) || "{}");
  show();
});

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
show();
