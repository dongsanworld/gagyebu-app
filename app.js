// 가계부 앱 - 데이터는 브라우저의 localStorage에 저장됩니다.
const STORAGE_KEY = "gagyebu-items";
const TITLE_KEY = "gagyebu-title";
const LAST_YEAR = 2037;
const WEEK = WEEKDAYS;


// 저장된 내역 불러오기 (없으면 빈 목록)
let items = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

const $ = (id) => document.getElementById(id);
const form = $("form");
const memoInput = $("memo");
const amountInput = $("amount");

// 날짜를 "2026-12-13" 모양의 글자로 바꾸기 (로컬 시간 기준)
function toKey(d) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

let today = toKey(new Date());
let selected = today; // 지금 선택한 날짜
let viewYear = new Date().getFullYear(); // 달력에 보이는 연도
let viewMonth = new Date().getMonth(); // 달력에 보이는 월 (0 = 1월)

let editingId = null; // 지금 수정 중인 내역 (없으면 null)

// 분류 선택 상자 (지출일 때만 보임)
for (const c of CATEGORIES) $("category").append(new Option(tr(c), c));
let categoryPicked = false; // 직접 골랐으면 자동 짐작을 멈춤

function setCategory(value, picked) {
  $("category").value = CATEGORIES.includes(value) ? value : "기타";
  categoryPicked = picked;
  $("submit-btn").textContent = tr(editingId !== null ? "수정 완료" : "변동지출 저장");
}

// 색이 있는 금액 (수입은 빨간색, 지출은 파란색)
function amountTag(type, n) {
  const el = document.createElement("strong");
  el.className = "amount-" + type;
  el.textContent = won(n);
  return el;
}

// 달력 칸은 좁아서 큰 금액은 "200만"처럼 줄여서 표시
function short(value) {
  const n = fromWon(value);
  if (LANG === "en" && CUR !== "KRW") return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: n < 100 ? 1 : 0 }).format(n);
  if (LANG !== "ko") return new Intl.NumberFormat(LANG === "ja" ? "ja-JP" : "en-US", n < 100000 ? { maximumFractionDigits: 0 } : { notation: "compact", maximumFractionDigits: 1 }).format(n);
  if (n < 100000) return n.toLocaleString("ko-KR");
  // 천만 원부터는 소수점을 빼야 폰의 달력 칸에 들어감
  return new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: n < 10000000 ? 1 : 0 }).format(n);
}

function label(key) {
  const [y, m, d] = key.split("-").map(Number);
  const week = WEEK[new Date(y, m - 1, d).getDay()];
  if (LANG === "en") return `${week}, ${monthName(m - 1)} ${d}`;
  if (LANG === "ja") return `${m}月${d}日(${week})`;
  return `${m}월 ${d}일 (${week})`;
}

function sum(list, type) {
  return list.filter((x) => x.type === type).reduce((s, x) => s + worth(x), 0);
}

// 고정지출 내역 = 고정지출의 '기록'으로 만든 지출. 나머지 지출은 모두 변동지출.
const isFixedItem = (x) => x.type === "expense" && Boolean(x.fixedId);
const isVariableItem = (x) => x.type === "expense" && !x.fixedId;

// 고정지출의 한 달 합계: 등록한 항목마다 기록한 금액(아직 기록 전이면 예정 금액)을 더함
function monthFixedTotal(month) {
  const recorded = items.filter((x) => isFixedItem(x) && x.date.startsWith(month));
  const list = typeof fixed !== "undefined" ? fixed : []; // extra.js가 아직이면 빈 목록
  const planned = list.filter((f) => isActiveFixed(f, month) && !recorded.some((x) => x.fixedId === f.id))
    .reduce((s, f) => s + worth(f), 0);
  return sum(recorded, "expense") + planned;
}

// 고정지출은 등록한 달부터 계산 (그 전 달에는 넣지 않음). 예전 항목은 번호(만든 시각)로 판단
const fixedStart = (f) => f.start || toKey(new Date(f.id)).slice(0, 7);
const isActiveFixed = (f, month) => month >= fixedStart(f);

// 처음 적은 달부터 month까지의 잔액을 모두 더함 (위쪽 '월 잔액'과 같은 방식)
function balanceUntil(month) {
  const list = typeof fixed !== "undefined" ? fixed : [];
  const starts = [...items.map((x) => x.date.slice(0, 7)), ...list.map(fixedStart)].sort();
  let total = 0;
  for (let m = starts[0]; m && m <= month; m = toKey(new Date(Number(m.slice(0, 4)), Number(m.slice(5)), 1)).slice(0, 7)) {
    const monthItems = items.filter((x) => x.date.startsWith(m));
    total += sum(monthItems, "income") - monthFixedTotal(m) - sum(monthItems.filter(isVariableItem), "expense");
  }
  return total;
}

// 이 기기에 저장. 저장이 안 되면 알려 줌 (시크릿 모드, 저장 공간 부족 등)
let keepAsked = false;
let justSaved = false; // 저장 버튼을 누른 뒤 "저장했어요"를 띄울지
function keep(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    justSaved = true;
  } catch {
    justSaved = false;
    alert(tr("저장하지 못했어요. 폰의 저장 공간을 확인해 주세요."));
    return;
  }
  // 공간이 모자랄 때 브라우저가 기록을 마음대로 지우지 않게 한 번 요청
  if (!keepAsked) {
    keepAsked = true;
    navigator.storage?.persist?.().catch(() => {});
  }
}

function save() {
  keep(STORAGE_KEY, items);
}

function renderSummary() {
  const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const monthItems = items.filter((x) => x.date.startsWith(prefix));
  const income = sum(monthItems, "income");
  const fixedTotal = monthFixedTotal(prefix);
  const variable = sum(monthItems.filter(isVariableItem), "expense");
  $("sum-income").textContent = won(income);
  $("sum-fixed").textContent = won(fixedTotal);
  $("sum-variable").textContent = won(variable);
  $("sum-balance").textContent = won(income - fixedTotal - variable);
  // 달력 아래: 이 달의 수입과 지출(고정 + 변동)을 하나씩
  $("cal-income-label").textContent = tr("{m} 수입 합계", { m: monthName(viewMonth) });
  $("cal-expense-label").textContent = tr("{m} 지출 합계", { m: monthName(viewMonth) });
  $("cal-income").textContent = won(income);
  $("cal-expense").textContent = won(fixedTotal + variable);
  $("total-balance").textContent = tr("{m}까지 모은 잔액 {a}", { m: monthName(viewMonth), a: won(balanceUntil(prefix)) });
}

function renderCalendar() {
  // 연도 목록에 없는 해(옛 내역)라면 추가
  const yearSelect = $("year-select");
  if (![...yearSelect.options].some((o) => Number(o.value) === viewYear)) {
    yearSelect.prepend(new Option(yearName(viewYear), viewYear));
  }
  yearSelect.value = viewYear;
  $("month-select").value = viewMonth;
  $("forecast-note").hidden = viewYear < 2028;
  const days = $("days");
  days.innerHTML = "";

  // 1일이 시작하는 요일만큼 빈 칸 넣기
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  for (let i = 0; i < firstWeekday; i++) days.append(document.createElement("div"));

  const lastDay = new Date(viewYear, viewMonth + 1, 0).getDate();
  for (let d = 1; d <= lastDay; d++) {
    const key = toKey(new Date(viewYear, viewMonth, d));
    const dayItems = items.filter((x) => x.date === key);
    const income = sum(dayItems, "income");

    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "day";
    if (key === today) cell.classList.add("today");
    if (key === selected) cell.classList.add("selected");

    const num = document.createElement("span");
    num.className = "num";
    num.textContent = d;
    cell.append(num);

    if (HOLIDAYS[key]) {
      cell.classList.add("holiday");
      const el = document.createElement("small");
      el.className = "hname";
      el.textContent = cellName(HOLIDAYS[key][0]);
      cell.append(el);
    }

    if (income) {
      const el = document.createElement("small");
      el.className = "plus";
      el.textContent = "+" + short(income);
      cell.append(el);
    }
    // 날짜별 지출 금액은 변동지출만 계산 (고정지출은 📌 이름으로 표시하고 월 합계로 계산)
    const variable = sum(dayItems.filter(isVariableItem), "expense");
    if (variable) {
      const el = document.createElement("small");
      el.className = "minus";
      el.textContent = "-" + short(variable);
      cell.append(el);
    }
    cell.addEventListener("click", () => {
      stopEdit();
      selected = key;
      render();
      $("day-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    days.append(cell);
  }
}

// 분류 한 줄: 이름, 금액, 수정, 삭제. 누르면 그 분류의 내역(rows)이 펼쳐짐
const openGroups = new Set(); // 지우거나 고쳐도 펼친 상태를 기억
function foldGroup(key, title, totalText, rows, kind = "expense") {
  const single = rows.length === 1;
  const box = document.createElement("details");
  // 한 건이면 그 내역의 수정·삭제 버튼을 윗줄로 옮김.
  // 여러 건이면 어느 것을 고치거나 지울지 고를 수 있게 펼침 (한꺼번에 지우지 않음)
  const buttons = single ? [...rows[0].querySelectorAll(".edit, .del")] : [tr("수정"), tr("삭제")].map((text) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.addEventListener("click", () => (box.open = true));
    return b;
  });
  for (const b of buttons) b.remove();
  const more = !single || rows[0].textContent.trim() !== ""; // 펼쳐서 더 보여줄 것이 있는지

  const head = document.createElement(more ? "summary" : "div");
  head.className = "item cat-head";
  const name = document.createElement("span");
  name.className = "info";
  name.textContent = title;
  const amt = document.createElement("span");
  amt.className = "amt " + kind;
  amt.textContent = totalText;
  head.append(name, amt, ...buttons);
  const li = document.createElement("li");
  if (!more) {
    li.append(head);
    return li;
  }

  const entries = document.createElement("ul");
  entries.className = "list entries";
  entries.append(...rows);

  box.open = openGroups.has(key);
  box.addEventListener("toggle", () => (box.open ? openGroups.add(key) : openGroups.delete(key)));
  box.append(head, entries);
  li.append(box);
  return li;
}

// 선택한 날짜에 적은 변동지출: 같은 분류는 한 줄로 합쳐 보여주고, 누르면 펼쳐서 고치거나 지움
function renderDay() {
  const dayItems = items.filter((x) => x.date === selected && isVariableItem(x)).sort((a, b) => a.id - b.id);
  const categoryOf = (it) => (CATEGORIES.includes(it.category) ? it.category : "기타");
  $("list").replaceChildren(...CATEGORIES.flatMap((category) => {
    const list = dayItems.filter((x) => categoryOf(x) === category);
    if (!list.length) return [];
    const rows = list.map((it) => {
      const li = document.createElement("li");
      li.className = "item";

      const info = document.createElement("span");
      info.className = "info";
      info.textContent = shownMemo(it.memo || ""); // textContent: 입력값이 HTML로 해석되지 않아 안전
      li.append(info);
      if (list.length > 1) { // 한 건이면 금액은 윗줄에 이미 있음
        const amt = document.createElement("span");
        amt.className = "amt expense";
        amt.textContent = "-" + itemMoney(it);
        li.append(amt);
      }

      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "edit";
      edit.textContent = tr("수정");
      edit.addEventListener("click", () => startEdit(it));

      const del = document.createElement("button");
      del.type = "button";
      del.className = "del";
      del.textContent = tr("삭제");
      del.addEventListener("click", () => {
        // 실수로 눌러 기록이 사라지지 않게 먼저 물어봄
        if (!confirm(tr('"{name}" {a} 내역을 삭제할까요?', { name: it.memo ? shownMemo(it.memo) : tr(category), a: itemMoney(it) }))) return;
        items = items.filter((x) => x.id !== it.id);
        if (editingId === it.id) stopEdit();
        save();
        render();
      });

      li.append(edit, del);
      return li;
    });
    const total = list.length === 1 ? itemMoney(list[0]) : won(sum(list, "expense"));
    return [foldGroup(`${selected} ${category}`, tr(category), "-" + total, rows)];
  }));
}

// 수정 시작: 입력 칸에 기존 내용을 채우기
function startEdit(it) {
  if (it.type === "income") return startIncomeEdit(it); // 수입은 수입 칸에서 수정
  editingId = it.id;
  memoInput.value = it.memo;
  fillAmount(amountInput, it);
  setCategory(it.category, true);
  $("edit-date").value = it.date;
  $("cancel-btn").hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

// 수정 끝: 입력 칸을 "추가" 상태로 되돌리기
function stopEdit() {
  memoInput.value = ""; // 숨은 칸은 form.reset()으로 지워지지 않음
  if (editingId === null) return;
  editingId = null;
  form.reset();
  setCategory("기타", false);
  $("edit-date").value = selected;
  $("cancel-btn").hidden = true;
}

function render() {
  $("today-label").textContent = tr("오늘은 {y} {d}", { y: yearName(new Date().getFullYear()), d: label(today) });
  renderSummary();
  renderCalendar();
  if (editingId === null) $("edit-date").value = selected; // 고정지출처럼 날짜 칸에 고른 날짜를 채움
  renderDay();
  if (typeof renderFixed === "function") renderFixed();
  if (typeof renderIncome === "function") renderIncome();
  if (typeof renderChart === "function") renderChart();
}

// 달 이동: 이번 달이면 오늘을, 다른 달이면 1일을 선택
function showMonth(year, month) {
  stopEdit();
  const d = new Date(year, month, 1);
  if (d.getFullYear() > LAST_YEAR) return; // 달력은 2037년 12월까지
  viewYear = d.getFullYear();
  viewMonth = d.getMonth();
  selected = toKey(d).slice(0, 7) === today.slice(0, 7) ? today : toKey(d);
  render();
}

// 연도·월 선택 상자 채우기
for (let y = 2025; y <= LAST_YEAR; y++) $("year-select").append(new Option(yearName(y), y));
for (let m = 0; m < 12; m++) $("month-select").append(new Option(monthName(m), m));
for (const id of ["year-select", "month-select"]) {
  $(id).addEventListener("change", () => showMonth(Number($("year-select").value), Number($("month-select").value)));
}

$("prev").addEventListener("click", () => showMonth(viewYear, viewMonth - 1));
$("next").addEventListener("click", () => showMonth(viewYear, viewMonth + 1));
$("go-today").addEventListener("click", () => {
  const d = new Date();
  today = toKey(d);
  showMonth(d.getFullYear(), d.getMonth());
});

// 앱을 켜 둔 채 날짜가 바뀌면 "오늘" 표시를 새로 고침
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && toKey(new Date()) !== today) {
    today = toKey(new Date());
    render();
  }
});

form.addEventListener("submit", (e) => {
  e.preventDefault(); // 페이지 새로고침 막기
  const data = {
    type: "expense", // 이 칸은 지출만. 수입은 달력 밑 '수입' 칸에서
    memo: memoInput.value.trim(),
    ...readAmount(amountInput),
    category: $("category").value,
  };

  if (editingId === null) {
    items.push({ id: Date.now(), ...data, date: selected });
    memoInput.value = "";
    amountInput.value = "";
    setCategory("기타", false);
  } else {
    const date = $("edit-date").value;
    items = items.map((x) => (x.id === editingId ? { ...x, ...data, date } : x));
    // 날짜를 옮겼으면 그 날짜의 달력으로 이동
    selected = date;
    viewYear = Number(date.slice(0, 4));
    viewMonth = Number(date.slice(5, 7)) - 1;
    stopEdit();
  }
  save();
  render();
  amountInput.blur(); // 폰 키보드를 내려서 달력이 보이게
});

$("cancel-btn").addEventListener("click", stopEdit);

// 날짜 칸에서 날짜를 바꾸면 달력도 그 날짜로 (수정 중에는 저장할 때 옮김)
$("edit-date").required = true;
$("edit-date").addEventListener("change", () => {
  const date = $("edit-date").value;
  if (editingId !== null || date < "2025-01-01" || date > "2037-12-31") return;
  selected = date;
  viewYear = Number(date.slice(0, 4));
  viewMonth = Number(date.slice(5, 7)) - 1;
  render();
});

$("category").addEventListener("change", () => (categoryPicked = true));
setCategory("기타", false);

// ----- 제목 글씨와 크기 바꾸기 -----
let title = JSON.parse(localStorage.getItem(TITLE_KEY) || "null") || { text: "가계부", size: 32 };
if (["내 가계부", "동산월드 가계부"].includes(title.text)) title.text = "가계부"; // 예전 기본 제목은 새 이름으로

function showTitle(text, size) {
  if (text === "가계부") text = tr(text); // 직접 정한 제목은 번역하지 않음
  $("app-title").textContent = text;
  $("app-title").style.fontSize = size + "px";
  document.title = text;
}

function closeTitleForm() {
  $("title-form").hidden = true;
  showTitle(title.text, title.size);
}

$("title-edit").addEventListener("click", () => {
  if (!$("title-form").hidden) return closeTitleForm(); // 다시 누르면 취소
  $("title-input").value = title.text === "가계부" ? tr(title.text) : title.text;
  $("title-size").value = title.size;
  $("title-form").hidden = false;
});

// 크기 막대를 움직이면 바로 미리 보기
$("title-size").addEventListener("input", () => {
  $("app-title").style.fontSize = $("title-size").value + "px";
});

$("title-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("title-input").value.trim();
  title = { text: !text || text === tr("가계부") ? "가계부" : text, size: Number($("title-size").value) };
  keep(TITLE_KEY, title);
  closeTitleForm();
});

showTitle(title.text, title.size);
render();

// ----- 다른 창에서 저장한 내용 다시 읽기 -----
// 앱을 창 여러 개로 열어 두면, 오래된 창이 저장하면서 다른 창의 기록을 덮어쓸 수 있음.
// 그래서 다른 창이 저장할 때마다(그리고 '뒤로 가기'로 돌아올 때) 저장된 내용을 다시 읽음
function reloadSaved() {
  items = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  fixed = JSON.parse(localStorage.getItem(FIXED_KEY) || "[]");
  ONCE_CATEGORY = localStorage.getItem(ONCE_KEY) || "경조사";
  const names = () => JSON.stringify([CATEGORIES, FIXED_CATEGORIES]);
  const before = names();
  loadCategories(CATEGORIES, "variable");
  loadCategories(FIXED_CATEGORIES, "fixed");
  if (names() !== before) refreshSelects();
  const savedTitle = JSON.parse(localStorage.getItem(TITLE_KEY) || "null");
  if (savedTitle) {
    title = savedTitle;
    showTitle(title.text, title.size);
  }
  // 고치던 내역이 다른 창에서 지워졌으면 수정을 그만둠
  const has = (id) => items.some((x) => x.id === id);
  if (editingId !== null && !has(editingId)) stopEdit();
  if (editingIncomeId !== null && !has(editingIncomeId)) resetIncomeForm();
  if ((editingOnceId !== null && !has(editingOnceId)) || (editingFixedId !== null && !fixed.some((f) => f.id === editingFixedId))) resetFixedForm();
  render();
}
window.addEventListener("storage", (e) => {
  if (e.key === null || (e.key.startsWith("gagyebu-") && !["gagyebu-fx", "gagyebu-lang"].includes(e.key))) reloadSaved();
});
window.addEventListener("pageshow", (e) => e.persisted && reloadSaved());

// ----- 합계를 한 줄에 -----
// 금액이 커서 한 줄에 안 들어가면 들어갈 때까지 글씨를 줄임
function fitLine(el) {
  el.style.fontSize = "";
  if (!el.clientWidth) return;
  let size = parseFloat(getComputedStyle(el).fontSize);
  while (el.scrollWidth > el.clientWidth && size > 8) el.style.fontSize = (size -= 0.5) + "px";
}
const fitTotals = () => document.querySelectorAll(".card-total, #chart-total").forEach(fitLine);
// 합계 글자가 바뀌거나 화면 너비가 바뀔 때, 인쇄하기 전과 후에 다시 맞춤
const totalsWatcher = new MutationObserver(fitTotals);
for (const el of document.querySelectorAll(".card-total, #chart-total")) totalsWatcher.observe(el, { childList: true, characterData: true, subtree: true });
for (const name of ["resize", "load", "beforeprint", "afterprint"]) window.addEventListener(name, fitTotals);
matchMedia("print").addEventListener("change", fitTotals);
document.fonts?.ready.then(fitTotals);

// ----- 저장 확인 -----
// 저장 버튼을 눌러 실제로 저장됐을 때만 화면 아래에 잠깐 알려 줌
let toastTimer;
function showSaved() {
  const toast = $("toast");
  toast.textContent = "✓ " + tr("저장했어요.");
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.hidden = true), 2000);
}
// 누르기 직전에 표시를 지우고, 각 칸의 저장이 끝난 뒤(document까지 올라온 뒤) 확인
document.addEventListener("submit", () => (justSaved = false), true);
document.addEventListener("submit", () => justSaved && showSaved());

// ----- 카드 문자로 입력하기 -----
function smsMessage(text) {
  $("sms-msg").textContent = text;
  $("sms-msg").hidden = !text;
}

function goToDate(date) {
  stopEdit();
  selected = date;
  viewYear = Number(date.slice(0, 4));
  viewMonth = Number(date.slice(5, 7)) - 1;
  render();
}

// 승인 문자가 아닐 때: 입력 칸만 채우고, "변동지출 저장"을 눌러야 저장
function fillForm(r) {
  goToDate(r.date);
  memoInput.value = r.memo;
  fillAmount(amountInput, { amount: r.amount });
  setCategory(guessCategory(r.memo), false);
  smsMessage(tr("내용을 확인하고 '변동지출 저장'을 눌러 주세요."));
  form.scrollIntoView({ behavior: "smooth", block: "center" });
}

// 카드 승인 문자는 읽자마자 달력에 저장합니다. 여러 통을 한 번에 붙여넣어도 됩니다.
function applySms(text) {
  const results = text.split(/(?=[\[(]Web발신[\])])/).filter((t) => t.trim()).map((t) => parseCardSms(t));
  const good = results.filter((r) => !r.error);
  if (!good.length) return smsMessage(tr(results[0]?.error || "문자 내용이 비어 있어요."));

  if (results.length === 1 && !good[0].approved) return fillForm(good[0]);

  const added = [];
  let duplicated = 0;
  for (const r of good.filter((x) => x.approved)) {
    // 날짜·시간·금액·가게가 모두 같으면 같은 문자로 봅니다.
    const same = items.some((x) => x.date === r.date && x.amount === r.amount && x.memo === r.memo && x.smsTime === r.time);
    if (same) { duplicated++; continue; }
    const item = { id: Date.now() + added.length, type: "expense", memo: r.memo, amount: r.amount, date: r.date, smsTime: r.time, category: guessCategory(r.memo) };
    items.push(item);
    added.push(item);
  }
  save();
  goToDate(good[good.length - 1].date);

  const skipped = results.length - added.length - duplicated;
  let message = added.length === 1 ? tr("{d} {memo} {a}을 기록했어요.", { d: label(added[0].date), memo: shownMemo(added[0].memo), a: won(added[0].amount) })
    : added.length ? tr("{n}건을 기록했어요.", { n: added.length }) : tr("새로 기록한 내역이 없어요.");
  if (duplicated) message += tr(" 이미 있는 {n}건은 건너뛰었어요.", { n: duplicated });
  if (skipped) message += tr(" {n}건은 자동으로 기록하지 않았어요. (취소·승인 아닌 문자 등)", { n: skipped });
  smsMessage(message);

  if (added.length) {
    const undo = document.createElement("button");
    undo.type = "button";
    undo.textContent = tr("되돌리기");
    undo.addEventListener("click", () => {
      items = items.filter((x) => !added.some((a) => a.id === x.id));
      save();
      render();
      smsMessage(tr("방금 기록한 내용을 지웠어요."));
    });
    $("sms-msg").append(" ", undo);
  }
  $("sms-msg").scrollIntoView({ behavior: "smooth", block: "start" });
}

form.addEventListener("submit", () => smsMessage(""));

// 문자 앱에서 "공유"로 들어온 내용 (주소의 # 뒤는 인터넷으로 전송되지 않음)
function readShared() {
  if (!location.hash.startsWith("#sms=")) return;
  const text = decodeURIComponent(location.hash.slice(5));
  history.replaceState(null, "", location.pathname);
  applySms(text);
}
window.addEventListener("hashchange", readShared);
readShared();

// 복사해 둔 카드 문자를 한 번 눌러 기록. 복사한 글을 읽을 수 없으면 붙여넣는 칸을 보여줌
function pasteSms(text) {
  $("sms-box").hidden = true;
  $("sms-text").value = "";
  applySms(text);
}
$("sms-paste").addEventListener("click", async () => {
  const text = await navigator.clipboard?.readText().catch(() => "");
  if (text?.trim()) return pasteSms(text);
  $("sms-box").hidden = false;
  $("sms-text").focus();
});
$("sms-add").addEventListener("click", () => {
  if ($("sms-text").value.trim()) pasteSms($("sms-text").value);
});

// 서비스 워커 등록 (설치형 앱 + 오프라인 사용을 위해)
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
