// 가계부 앱 - 데이터는 브라우저의 localStorage에 저장됩니다.
const STORAGE_KEY = "gagyebu-items";
const TITLE_KEY = "gagyebu-title";
const LAST_YEAR = 2037;
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];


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

function won(n) {
  return n.toLocaleString("ko-KR") + "원";
}

// 분류 선택 상자 (지출일 때만 보임)
for (const c of CATEGORIES) $("category").append(new Option(c, c));
let categoryPicked = false; // 직접 골랐으면 자동 짐작을 멈춤

function setCategory(value, picked) {
  $("category").value = CATEGORIES.includes(value) ? value : "기타";
  categoryPicked = picked;
  const isExpense = form.querySelector("input[name=type]:checked").value === "expense";
  $("category-row").hidden = !isExpense;
  $("submit-btn").textContent = editingId !== null ? "수정 완료" : isExpense ? "변동지출 저장" : "수입 저장";
}

// 달력 칸은 좁아서 큰 금액은 "200만"처럼 줄여서 표시
function short(n) {
  if (n < 100000) return n.toLocaleString("ko-KR");
  return new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

function label(key) {
  const [y, m, d] = key.split("-").map(Number);
  return `${m}월 ${d}일 (${WEEK[new Date(y, m - 1, d).getDay()]})`;
}

function sum(list, type) {
  return list.filter((x) => x.type === type).reduce((s, x) => s + x.amount, 0);
}

// 고정지출 내역 = 고정지출의 '기록'으로 만든 지출. 나머지 지출은 모두 변동지출.
const isFixedItem = (x) => x.type === "expense" && Boolean(x.fixedId);
const isVariableItem = (x) => x.type === "expense" && !x.fixedId;

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function renderSummary() {
  const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const monthItems = items.filter((x) => x.date.startsWith(prefix));
  const income = sum(monthItems, "income");
  const expense = sum(monthItems, "expense");
  $("sum-income").textContent = won(income);
  $("sum-fixed").textContent = won(sum(monthItems.filter(isFixedItem), "expense"));
  $("sum-variable").textContent = won(sum(monthItems.filter(isVariableItem), "expense"));
  $("sum-balance").textContent = won(income - expense);
  $("total-balance").textContent = "전체 잔액 " + won(sum(items, "income") - sum(items, "expense"));
}

function renderCalendar() {
  // 연도 목록에 없는 해(옛 내역)라면 추가
  const yearSelect = $("year-select");
  if (![...yearSelect.options].some((o) => Number(o.value) === viewYear)) {
    yearSelect.prepend(new Option(viewYear + "년", viewYear));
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
      el.textContent = HOLIDAYS[key][0];
      cell.append(el);
    }

    if (income) {
      const el = document.createElement("small");
      el.className = "plus";
      el.textContent = "+" + short(income);
      cell.append(el);
    }
    // 고정지출과 변동지출은 따로 계산해서 따로 표시
    for (const [list, className, mark] of [[dayItems.filter(isFixedItem), "fix", "📌"], [dayItems.filter(isVariableItem), "minus", "-"]]) {
      const total = sum(list, "expense");
      if (!total) continue;
      const el = document.createElement("small");
      el.className = className;
      el.textContent = mark + short(total);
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

// 선택한 날짜의 내역 목록
function renderDay() {
  const holiday = HOLIDAYS[selected] ? " · " + HOLIDAYS[selected][1] : "";
  $("day-title").textContent = label(selected) + holiday + " 내역";
  $("form-date").textContent = label(selected) + "에 적어요";
  const listEl = $("list");
  const dayItems = items.filter((x) => x.date === selected).sort((a, b) => b.id - a.id);

  // 하루 총액: 지출은 고정지출과 변동지출로 나눔
  const fixedList = typeof fixed !== "undefined" ? fixed : []; // extra.js가 아직이면 빈 목록
  const groups = [
    ["📌 고정지출", dayItems.filter(isFixedItem)],
    ["🛒 변동지출", dayItems.filter(isVariableItem)],
    ["💰 수입", dayItems.filter((x) => x.type === "income")],
  ];
  const income = sum(dayItems, "income");
  const expense = sum(dayItems, "expense");
  $("day-fixed").textContent = won(sum(groups[0][1], "expense"));
  $("day-variable").textContent = won(sum(groups[1][1], "expense"));
  $("day-income").textContent = won(income);
  $("day-count").textContent = `총 ${dayItems.length}건 · 수입 - 지출 ${won(income - expense)}`;

  listEl.innerHTML = "";
  const addLine = (className, text) => {
    const el = document.createElement("li");
    el.className = className;
    el.textContent = text;
    listEl.append(el);
  };
  // 이 날이 결제일인데 아직 기록하지 않은 고정지출
  const planned = fixedList.filter((f) => fixedDate(f.day) === selected &&
    !items.some((x) => x.fixedId === f.id && x.date.startsWith(selected.slice(0, 7))));

  const makeItem = (it) => {
    const li = document.createElement("li");
    li.className = "item";

    const name = document.createElement("span");
    name.className = "info";
    name.textContent = it.memo; // textContent: 입력값이 HTML로 해석되지 않아 안전
    if (it.type === "expense") {
      const tag = document.createElement("small");
      tag.className = "tag";
      tag.textContent = it.fixedId ? "고정지출" : it.category || "기타";
      name.append(tag);
    }

    const amt = document.createElement("span");
    amt.className = "amt " + it.type;
    amt.textContent = (it.type === "income" ? "+" : "-") + won(it.amount);

    const edit = document.createElement("button");
    edit.type = "button";
    edit.textContent = "수정";
    edit.addEventListener("click", () => startEdit(it));

    const del = document.createElement("button");
    del.textContent = "삭제";
    del.addEventListener("click", () => {
      items = items.filter((x) => x.id !== it.id);
      if (editingId === it.id) stopEdit();
      save();
      render();
    });

    li.append(name, amt, edit, del);
    listEl.append(li);
  };

  // 고정지출 → 변동지출 → 수입 순서. 변동지출은 비어 있어도 구분해서 보여줌
  const [fixedGroup, variableGroup, incomeGroup] = groups;
  if (fixedGroup[1].length || planned.length) {
    addLine("group", fixedGroup[0]);
    fixedGroup[1].forEach(makeItem);
    for (const f of planned) addLine("planned", `${f.name} ${won(f.amount)} · 예정 (아직 기록 전)`);
  }
  addLine("group", variableGroup[0] + " 내역");
  variableGroup[1].forEach(makeItem);
  if (!variableGroup[1].length) addLine("planned", "이 날은 아직 변동지출 내역이 없어요.");
  if (incomeGroup[1].length) {
    addLine("group", incomeGroup[0]);
    incomeGroup[1].forEach(makeItem);
  }
}

// 수정 시작: 입력 칸에 기존 내용을 채우기
function startEdit(it) {
  editingId = it.id;
  form.querySelector(`input[name=type][value=${it.type}]`).checked = true;
  memoInput.value = it.memo;
  amountInput.value = it.amount;
  setCategory(it.category, true);
  $("edit-date").value = it.date;
  $("edit-date").hidden = false;
  $("edit-date").required = true;
  $("cancel-btn").hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

// 수정 끝: 입력 칸을 "추가" 상태로 되돌리기
function stopEdit() {
  if (editingId === null) return;
  editingId = null;
  form.reset();
  setCategory("기타", false);
  $("edit-date").hidden = true;
  $("edit-date").required = false;
  $("cancel-btn").hidden = true;
}

function render() {
  $("today-label").textContent = `오늘은 ${new Date().getFullYear()}년 ${label(today)}`;
  renderSummary();
  renderCalendar();
  renderDay();
  if (typeof renderFixed === "function") renderFixed();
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
for (let y = 2025; y <= LAST_YEAR; y++) $("year-select").append(new Option(y + "년", y));
for (let m = 0; m < 12; m++) $("month-select").append(new Option(m + 1 + "월", m));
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
    type: form.querySelector("input[name=type]:checked").value,
    memo: memoInput.value.trim(),
    amount: Number(amountInput.value),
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
  memoInput.blur(); // 폰 키보드를 내려서 달력이 보이게
});

$("cancel-btn").addEventListener("click", stopEdit);

memoInput.addEventListener("input", () => {
  if (!categoryPicked) setCategory(guessCategory(memoInput.value), false);
});
$("category").addEventListener("change", () => (categoryPicked = true));
form.querySelectorAll("input[name=type]").forEach((r) =>
  r.addEventListener("change", () => setCategory($("category").value, categoryPicked)));
setCategory("기타", false);

// ----- 제목 글씨와 크기 바꾸기 -----
let title = JSON.parse(localStorage.getItem(TITLE_KEY) || "null") || { text: "내 가계부", size: 32 };

function showTitle(text, size) {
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
  $("title-input").value = title.text;
  $("title-size").value = title.size;
  $("title-form").hidden = false;
});

// 크기 막대를 움직이면 바로 미리 보기
$("title-size").addEventListener("input", () => {
  $("app-title").style.fontSize = $("title-size").value + "px";
});

$("title-form").addEventListener("submit", (e) => {
  e.preventDefault();
  title = { text: $("title-input").value.trim() || "내 가계부", size: Number($("title-size").value) };
  localStorage.setItem(TITLE_KEY, JSON.stringify(title));
  closeTitleForm();
});

showTitle(title.text, title.size);
render();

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
  form.querySelector("input[name=type][value=expense]").checked = true;
  memoInput.value = r.memo;
  amountInput.value = r.amount;
  setCategory(guessCategory(r.memo), false);
  smsMessage("내용을 확인하고 '변동지출 저장'을 눌러 주세요.");
  form.scrollIntoView({ behavior: "smooth", block: "center" });
}

// 카드 승인 문자는 읽자마자 달력에 저장합니다. 여러 통을 한 번에 붙여넣어도 됩니다.
function applySms(text) {
  const results = text.split(/(?=[\[(]Web발신[\])])/).filter((t) => t.trim()).map((t) => parseCardSms(t));
  const good = results.filter((r) => !r.error);
  if (!good.length) return smsMessage(results[0]?.error || "문자 내용이 비어 있어요.");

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
  let message = added.length === 1 ? `${label(added[0].date)} ${added[0].memo} ${won(added[0].amount)}을 기록했어요.` : added.length ? `${added.length}건을 기록했어요.` : "새로 기록한 내역이 없어요.";
  if (duplicated) message += ` 이미 있는 ${duplicated}건은 건너뛰었어요.`;
  if (skipped) message += ` ${skipped}건은 자동으로 기록하지 않았어요. (취소·승인 아닌 문자 등)`;
  smsMessage(message);

  if (added.length) {
    const undo = document.createElement("button");
    undo.type = "button";
    undo.textContent = "되돌리기";
    undo.addEventListener("click", () => {
      items = items.filter((x) => !added.some((a) => a.id === x.id));
      save();
      render();
      smsMessage("방금 기록한 내용을 지웠어요.");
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

// 서비스 워커 등록 (설치형 앱 + 오프라인 사용을 위해)
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
