// 고정지출과 백업(파일 저장·불러오기). app.js 다음에 불러옵니다.
const FIXED_KEY = "gagyebu-fixed";
let fixed = JSON.parse(localStorage.getItem(FIXED_KEY) || "[]");
let editingFixedId = null;
// 경조사는 매달 반복하지 않고, 나갈 때마다 그 날짜로 기록 (fixedId가 ONCE인 내역)
const ONCE_KEY = "gagyebu-once-category"; // 경조사 분류의 이름을 바꿔도 반복하지 않게 이름을 기억
let ONCE_CATEGORY = localStorage.getItem(ONCE_KEY) || "경조사";
function setOnceCategory(name) {
  ONCE_CATEGORY = name;
  localStorage.setItem(ONCE_KEY, name);
}
const ONCE = "once";
let editingOnceId = null;

const FIXED_CATEGORIES = ["경조사", "관리비", "교육", "렌탈", "보험", "세금", "연금", "통신", "기타"]; // ㄱㄴㄷ 순
loadCategories(FIXED_CATEGORIES, "fixed");
for (const c of FIXED_CATEGORIES) $("fixed-category").append(new Option(tr(c), c));
$("fixed-category").value = defaultFixedCategory();

// 분류가 없는 예전 항목은 이름으로 짐작
function guessFixedCategory(name) {
  const rules = [
    ["관리비", /관리비/], ["연금", /연금/], ["보험", /보험/], ["통신", /통신|휴대폰|핸드폰|인터넷|요금제/],
    ["렌탈", /렌탈|렌트|정수기/], ["경조사", /경조|축의|부의|조의/], ["교육", /교육|학원|학비|등록금|학습지/], ["세금", /세금|주민세|재산세|자동차세|소득세/],
  ];
  return rules.find(([, re]) => re.test(name))?.[0] || "기타";
}
const fixedCategoryOf = (f) => [f.category, guessFixedCategory(f.name), "기타"].find((c) => FIXED_CATEGORIES.includes(c));
function defaultFixedCategory() {
  return FIXED_CATEGORIES.includes("관리비") ? "관리비" : FIXED_CATEGORIES[0];
}

// 이름이 없는 고정지출은 분류 이름으로 보여줌
const fixedTitle = (f) => f.name || tr(fixedCategoryOf(f));

function saveFixed() {
  keep(FIXED_KEY, fixed);
}

// 매달 반복으로 저장된 경조사는 '한 번 기록'으로 바꿈. 처음 적은 날의 금액과 이미 기록한 금액은 남고, 다음 달 반복만 없어짐
function migrateEvents() {
  const events = fixed.filter((f) => fixedCategoryOf(f) === ONCE_CATEGORY);
  if (!events.length) return;
  const BACKUP_KEY = "gagyebu-fixed-events-backup"; // 바꾸기 전 모습을 따로 남겨 둠
  localStorage.setItem(BACKUP_KEY, JSON.stringify([...JSON.parse(localStorage.getItem(BACKUP_KEY) || "[]"), ...events]));
  for (const f of events) {
    const once = { memo: f.name, fixedId: ONCE, category: ONCE_CATEGORY };
    const start = fixedStart(f);
    const hasStart = items.some((x) => x.fixedId === f.id && x.date.startsWith(start));
    items = items.map((x) => (x.fixedId === f.id ? { ...x, ...once, memo: x.memo } : x));
    if (!hasStart) {
      const [y, m] = start.split("-").map(Number);
      const date = toKey(new Date(y, m - 1, Math.min(f.day, new Date(y, m, 0).getDate())));
      items.push({ id: Math.max(Date.now(), ...items.map((x) => x.id + 1)), type: "expense", amount: f.amount, orig: f.orig, date, ...once });
    }
  }
  fixed = fixed.filter((f) => !events.includes(f));
  save();
  saveFixed();
}

// ----- 고정지출 -----
// 보고 있는 달의 결제일 (31일이 없는 달은 마지막 날)
function fixedDate(day) {
  const last = new Date(viewYear, viewMonth + 1, 0).getDate();
  return toKey(new Date(viewYear, viewMonth, Math.min(day, last)));
}

function makeButton(text, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.addEventListener("click", onClick);
  return b;
}

// 달력 옆(폰에서는 아래)의 이번 달 고정지출과 날짜 칸의 📌 표시
function renderFixedMonth(month) {
  const sorted = [...fixed].sort((a, b) => a.day - b.day);
  $("fixed-month-title").textContent = tr("📌 {m} 고정지출", { m: monthName(viewMonth) });
  $("variable-month-title").textContent = tr("🛒 {m} 변동지출", { m: monthName(viewMonth) });

  // 변동지출 = 이 달 지출 중 고정지출로 기록한 것을 뺀 나머지
  const monthExpense = items.filter((x) => x.type === "expense" && x.date.startsWith(month));
  const variableItems = monthExpense.filter(isVariableItem);
  const variable = sum(variableItems, "expense");
  const categoryOf = (x) => (CATEGORIES.includes(x.category) ? x.category : "기타");
  $("variable-list").replaceChildren(...CATEGORIES.map((c) => {
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = tr(c);
    const amt = document.createElement("span");
    amt.textContent = won(sum(variableItems.filter((x) => categoryOf(x) === c), "expense"));
    li.append(name, amt);
    return li;
  }));

  const cells = document.querySelectorAll("#days .day");
  cells.forEach((c) => c.querySelector(".pin")?.remove());

  $("variable-total").textContent = won(variable);
  // 아래 변동지출 입력 칸에는 선택한 날의 하루 합계를 표시
  const holiday = HOLIDAYS[selected] ? ` · ${tr(HOLIDAYS[selected][1])}` : "";
  $("form-date").replaceChildren(tr("{d} 합계 ", { d: label(selected) + holiday }),
    amountTag("expense", sum(variableItems.filter((x) => x.date === selected), "expense")));

  // 분류별 금액 = 기록한 내역 + 아직 기록 전인 예정 금액 (다 더하면 항상 합계와 같음)
  const recorded = monthExpense.filter(isFixedItem);
  const lines = [
    ...recorded.map((x) => {
      const def = fixed.find((f) => f.id === x.fixedId);
      return { category: fixedCategoryOf(def || { category: x.category, name: x.memo }), amount: worth(x), date: x.date, name: x.memo };
    }),
    ...sorted.filter((f) => isActiveFixed(f, month) && !recorded.some((x) => x.fixedId === f.id))
      .map((f) => ({ category: fixedCategoryOf(f), amount: worth(f), date: fixedDate(f.day), name: f.name })),
  ];
  $("fixed-month-list").replaceChildren(...FIXED_CATEGORIES.map((c) => {
    const total = lines.filter((l) => l.category === c).reduce((s, l) => s + l.amount, 0);
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = tr(c);
    const amt = document.createElement("span");
    amt.textContent = won(total);
    li.append(name, amt);
    return li;
  }));
  $("fixed-sum").textContent = won(monthFixedTotal(month));

  // 달력 날짜 칸에는 그날의 고정지출 금액 (여러 건이면 더해서)
  for (const date of new Set(lines.map((l) => l.date))) {
    const cell = cells[Number(date.slice(8)) - 1];
    if (!cell) continue;
    const dayLines = lines.filter((l) => l.date === date);
    const pin = document.createElement("small");
    pin.className = "pin";
    pin.textContent = "-" + short(dayLines.reduce((s, l) => s + l.amount, 0)); // 📌 그림은 넓은 화면에서만 (style.css)
    pin.title = dayLines.map((l) => `${l.name || tr(l.category)} ${won(l.amount)}`).join(", ");
    cell.append(pin);
  }
}

function renderFixed() {
  fillFixedDate();
  showOnceNote();
  const month = fixedDate(1).slice(0, 7);
  renderFixedMonth(month);
  $("fixed-total").textContent = won(monthFixedTotal(month)); // 달력 옆 카드와 같은 합계

  const rows = []; // { category, li, counted: 합계에 넣는 원화, text: 화면에 보이는 금액 }
  const thisMonth = items.filter((x) => isFixedItem(x) && x.date.startsWith(month));
  for (const f of [...fixed].sort((a, b) => a.day - b.day)) {
    const li = document.createElement("li");
    li.className = "item fixed-item";

    // 이 달에 이미 기록했으면 기록한 금액, 아직이면 예정 금액 (시작 전이면 합계에서 뺌)
    const mine = thisMonth.filter((x) => x.fixedId === f.id);
    const active = isActiveFixed(f, month);
    const date = mine[0]?.date || fixedDate(f.day);
    const counted = mine.length ? sum(mine, "expense") : active ? worth(f) : 0;

    const info = document.createElement("span");
    info.className = "info";
    info.textContent = f.name; // 분류 이름은 윗줄에 있음
    const small = document.createElement("small");
    small.textContent = `${label(date)} · ${tr("매월")}` 
      + (mine.length || active ? "" : ` · ${tr("시작 전")}`);
    info.append(small);

    const amt = document.createElement("span");
    amt.className = "amt expense";
    amt.textContent = mine.length ? won(counted) : itemMoney(f);

    const recorded = items.some((x) => x.fixedId === f.id && x.date.startsWith(month));
    const edit = makeButton(tr("수정"), () => {
      resetFixedForm();
      editingFixedId = f.id;
      $("fixed-name").value = f.name;
      fillAmount($("fixed-amount"), f);
      // 시작한 달의 결제일 (그 달에 31일이 없으면 마지막 날)
      const [y, m] = fixedStart(f).split("-").map(Number);
      $("fixed-date").value = toKey(new Date(y, m - 1, Math.min(f.day, new Date(y, m, 0).getDate())));
      $("fixed-date").dataset.kept = $("fixed-date").value;
      $("fixed-category").value = fixedCategoryOf(f);
      showOnceNote();
      $("fixed-submit").textContent = tr("수정 완료");
      $("fixed-cancel").hidden = false;
      $("fixed-date").scrollIntoView({ behavior: "smooth", block: "center" });
    });

    const del = makeButton(tr("삭제"), () => {
      const also = recorded ? tr("\n{m}에 기록한 금액도 함께 지워져요. (지난 달 기록은 남아요)", { m: monthName(viewMonth) }) : "";
      if (!confirm(tr('고정지출 "{name}"을(를) 삭제할까요?', { name: fixedTitle(f) }) + also)) return;
      // 보고 있는 달의 기록은 지우고, 다른 달 기록에는 분류를 남겨 둠
      items = items.filter((x) => !(x.fixedId === f.id && x.date.startsWith(month)))
        .map((x) => (x.fixedId === f.id ? { ...x, category: fixedCategoryOf(f) } : x));
      save();
      fixed = fixed.filter((x) => x.id !== f.id);
      if (editingFixedId === f.id) resetFixedForm();
      saveFixed();
      render();
    });

    edit.className = "edit";
    del.className = "del";
    const actions = document.createElement("div");
    actions.className = "actions";
    actions.append(edit, del);
    li.append(info, amt, actions);
    rows.push({ category: fixedCategoryOf(f), li, counted, text: amt.textContent, amt });
  }
  // 경조사처럼 그때그때 기록한 내역과, 목록에서 지운 항목의 남은 기록
  for (const it of thisMonth.filter((x) => !fixed.some((f) => f.id === x.fixedId))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)) {
    const li = onceRow(it);
    const amt = li.querySelector(".amt");
    rows.push({ category: fixedCategoryOf({ category: it.category, name: it.memo }), li, counted: worth(it), text: amt.textContent, amt });
  }
  // 분류마다 한 줄. 누르면 펼쳐짐
  $("fixed-list").replaceChildren(...FIXED_CATEGORIES.flatMap((category) => {
    const list = rows.filter((r) => r.category === category);
    if (!list.length) return [];
    const counted = list.reduce((s, r) => s + r.counted, 0);
    let total = counted ? won(counted) : tr("시작 전");
    // 한 건이면 같은 금액을 두 번 보여주지 않음 (시작 전이라 합계가 0인 항목은 금액을 남김)
    if (list.length === 1 && list[0].counted) {
      total = list[0].text;
      list[0].amt.remove();
    }
    return [foldGroup(`${month} ${category}`, tr(category), total, list.map((r) => r.li))];
  }));
}

// 그때그때 기록한 고정지출 한 줄
function onceRow(it) {
  const category = fixedCategoryOf({ category: it.category, name: it.memo });
  const li = document.createElement("li");
  li.className = "item";
  const name = document.createElement("span");
  name.className = "info";
  name.textContent = it.memo;
  const tag = document.createElement("small");
  tag.className = "tag";
  tag.textContent = label(it.date);
  name.append(tag);
  const amt = document.createElement("span");
  amt.className = "amt expense";
  amt.textContent = itemMoney(it);
  const edit = makeButton(tr("수정"), () => {
    resetFixedForm();
    editingOnceId = it.id;
    $("fixed-date").value = it.date;
    $("fixed-category").value = category;
    showOnceNote();
    fillAmount($("fixed-amount"), it);
    $("fixed-submit").textContent = tr("수정 완료");
    $("fixed-cancel").hidden = false;
    $("fixed-date").scrollIntoView({ behavior: "smooth", block: "center" });
  });
  const del = makeButton(tr("삭제"), () => {
    if (!confirm(tr('고정지출 "{name}"을(를) 삭제할까요?', { name: `${label(it.date)} ${tr(category)}` }))) return;
    items = items.filter((x) => x.id !== it.id);
    if (editingOnceId === it.id) resetFixedForm();
    save();
    render();
  });
  edit.className = "edit";
  del.className = "del";
  li.append(name, amt, edit, del);
  return li;
}

function resetFixedForm() {
  editingFixedId = null;
  editingOnceId = null;
  $("fixed-form").reset();
  $("fixed-name").value = ""; // 숨은 칸은 reset()으로 지워지지 않음
  $("fixed-category").value = defaultFixedCategory();
  $("fixed-submit").textContent = tr("고정지출 저장");
  $("fixed-cancel").hidden = true;
  delete $("fixed-date").dataset.kept;
  fixedDefaultDate = ""; // 날짜 칸을 선택한 날짜로 다시 채움
  fillFixedDate();
  showOnceNote();
}

// 수입 칸처럼 달력에서 고른 날짜를 날짜 칸에 채워 줌
let fixedDefaultDate = "";
function showOnceNote() {
  $("once-note").hidden = $("fixed-category").value !== ONCE_CATEGORY;
}
$("fixed-category").addEventListener("change", showOnceNote);

function fillFixedDate() {
  if (editingFixedId !== null || editingOnceId !== null || fixedDefaultDate === selected) return;
  fixedDefaultDate = selected;
  $("fixed-date").value = selected;
}

$("fixed-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const category = $("fixed-category").value;
  if (editingOnceId !== null || (editingFixedId === null && category === ONCE_CATEGORY)) {
    const date = $("fixed-date").value;
    const record = { type: "expense", memo: "", ...readAmount($("fixed-amount")), date, fixedId: ONCE, category };
    if (editingOnceId === null) items.push({ id: Math.max(Date.now(), ...items.map((x) => x.id + 1)), ...record });
    else items = items.map((x) => (x.id === editingOnceId ? { ...x, ...record } : x));
    save();
    resetFixedForm();
    goToDate(date); // 적은 날짜의 달로 이동
    return;
  }
  const data = {
    name: $("fixed-name").value.trim(),
    ...readAmount($("fixed-amount")),
    day: Number($("fixed-date").value.slice(8)),
    category: $("fixed-category").value,
  };
  const start = $("fixed-date").value.slice(0, 7); // 고른 날짜의 달부터 계산
  // 번호는 항상 이전 것보다 크게 (겹치면 기록 여부가 섞임)
  if (editingFixedId === null) {
    fixed.push({ id: Math.max(Date.now(), ...fixed.map((x) => x.id + 1)), ...data, start });
  }
  else {
    // 날짜를 바꾸지 않았으면 결제일과 시작 달은 그대로 둠 (31일이 줄어들지 않게)
    const unchanged = $("fixed-date").value === $("fixed-date").dataset.kept;
    if (unchanged) data.day = fixed.find((x) => x.id === editingFixedId).day;
    fixed = fixed.map((x) => (x.id === editingFixedId ? { ...x, ...data, ...(unchanged ? {} : { start }) } : x));
    // 보고 있는 달에 이미 기록했다면 그 내역도 같이 고침
    const month = fixedDate(1).slice(0, 7);
    items = items.map((x) => (x.fixedId === editingFixedId && x.date.startsWith(month)
      ? { ...x, memo: data.name, amount: data.amount, orig: data.orig, date: fixedDate(data.day) } : x));
    save();
  }
  saveFixed();
  migrateEvents(); // 수정하면서 경조사로 바꾼 항목도 반복하지 않음
  resetFixedForm();
  render();
});
$("fixed-cancel").addEventListener("click", resetFixedForm);

// ----- 백업: 파일로 저장 / 불러오기 -----
function backupData() {
  return { app: "gagyebu", version: 1, items, fixed, title, categories: { variable: CATEGORIES, fixed: FIXED_CATEGORIES, once: ONCE_CATEGORY },
    plan: JSON.parse(localStorage.getItem("gagyebu-plan") || "{}"), // 연간계획 메모 (plan.js)
    trips: JSON.parse(localStorage.getItem("gagyebu-trips") || "[]") }; // 여행계획 (travel.js)
}
$("backup-save").addEventListener("click", () => {
  const data = backupData();
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = tr("가계부-백업-{d}.json", { d: toKey(new Date()) });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("backup-msg").textContent = tr("내역 {a}건, 고정지출 {b}건을 파일로 저장했어요. '다운로드' 폴더를 확인하세요.", { a: items.length, b: fixed.length });
});

const isMoney = (n) => Number.isFinite(n) && n > 0;

function readBackup(text) {
  const data = JSON.parse(text);
  const okItem = (x) => x && Number.isFinite(x.id) && (x.type === "income" || x.type === "expense") &&
    typeof x.memo === "string" && isMoney(x.amount) && /^\d{4}-\d{2}-\d{2}$/.test(x.date);
  const okFixed = (x) => x && Number.isFinite(x.id) && typeof x.name === "string" && isMoney(x.amount) &&
    Number.isInteger(x.day) && x.day >= 1 && x.day <= 31;
  if (data.app !== "gagyebu" || !data.items?.every(okItem) || !data.fixed?.every(okFixed)) throw new Error("형식 오류");
  return data;
}

// 읽은 백업 내용으로 바꿈 (파일·링크 공통)
function applyBackup(data) {
  stopEdit();
  resetFixedForm();
  items = data.items;
  fixed = data.fixed;
  save();
  saveFixed();
  const okNames = (a) => Array.isArray(a) && a.every((n) => typeof n === "string" && n);
  if (okNames(data.categories?.variable) && okNames(data.categories?.fixed)) {
    CATEGORIES.splice(0, CATEGORIES.length, ...sortCategories(data.categories.variable));
    FIXED_CATEGORIES.splice(0, FIXED_CATEGORIES.length, ...sortCategories(data.categories.fixed));
    setOnceCategory(typeof data.categories.once === "string" ? data.categories.once : "경조사");
    saveCategories();
    refreshSelects();
  }
  // 메모가 없는 예전 백업 파일이면 지금 메모를 그대로 둠
  if (data.plan && typeof data.plan === "object") localStorage.setItem("gagyebu-plan", JSON.stringify(data.plan));
  const okTrip = (t) => t && Number.isFinite(t.id) && typeof t.place === "string" && typeof t.start === "string" && typeof t.end === "string";
  if (Array.isArray(data.trips) && data.trips.every(okTrip)) localStorage.setItem("gagyebu-trips", JSON.stringify(data.trips));
  if (data.title && typeof data.title.text === "string") {
    title = { text: ["내 가계부", "동산월드 가계부"].includes(data.title.text) ? "가계부" : data.title.text, size: Number(data.title.size) || 32 };
    localStorage.setItem(TITLE_KEY, JSON.stringify(title));
    showTitle(title.text, title.size);
  }
  migrateEvents(); // 예전 백업에 있는 반복 경조사도 바꿈
  render();
}

$("backup-load").addEventListener("click", () => $("backup-file").click());
$("backup-file").addEventListener("change", async () => {
  const file = $("backup-file").files[0];
  if (!file) return;
  try {
    const data = readBackup(await file.text());
    const question = tr("백업 파일에는 내역 {a}건, 고정지출 {b}건이 있어요.\n지금 내용(내역 {c}건)은 지워지고 파일 내용으로 바뀝니다. 불러올까요?", { a: data.items.length, b: data.fixed.length, c: items.length });
    if (confirm(question)) {
      applyBackup(data);
      $("backup-msg").textContent = tr("불러왔어요.");
    }
  } catch {
    $("backup-msg").textContent = tr("가계부 백업 파일이 아니거나 내용이 손상됐어요.");
  }
  $("backup-file").value = ""; // 같은 파일을 다시 고를 수 있게
});

// ----- 인쇄 -----
function fillPrintReport() {
  const month = fixedDate(1).slice(0, 7);
  const weeks = Math.ceil((new Date(viewYear, viewMonth, 1).getDay() + new Date(viewYear, viewMonth + 1, 0).getDate()) / 7);
  document.documentElement.style.setProperty("--weeks", weeks);
  $("print-month").textContent = LANG === "en" ? `${monthName(viewMonth)} ${viewYear}` : `${yearName(viewYear)} ${monthName(viewMonth)}`;
  // 항목별 목록 대신 총 수입·총 지출만 (지출 = 고정지출 + 변동지출, 화면의 월 합계와 같음)
  const monthItems = items.filter((x) => x.date.startsWith(month));
  const totals = [
    [tr("총 수입"), sum(monthItems, "income"), "in"],
    [tr("총 지출"), monthFixedTotal(month) + sum(monthItems.filter(isVariableItem), "expense"), "out"],
  ];
  $("print-table").tBodies[0].replaceChildren(...totals.map(([name, amount, kind]) => {
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.textContent = name;
    const td = document.createElement("td");
    td.className = kind;
    td.textContent = won(amount);
    tr.append(th, td);
    return tr;
  }));
}
window.addEventListener("beforeprint", fillPrintReport); // Ctrl+P로 인쇄해도 채워지게
$("print-btn").addEventListener("click", () => {
  fillPrintReport();
  window.print(); // 인쇄 창에서 컴퓨터에 연결된 프린터를 고릅니다.
});

migrateEvents();
render();

// ----- 링크 하나로 옮기기 -----
// 기록을 주소의 # 뒤에 담음. # 뒤는 인터넷 서버로 전송되지 않고, 여는 기기에서만 읽음
const MOVE_URL = "https://dongsanworld.github.io/gagyebu-app/";
const MOVE_MARK = "#move=";

function toCode(bytes) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const fromCode = (code) => Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (ch) => ch.charCodeAt(0));
const squeeze = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

// 앞 글자: z = 줄인 것, p = 그대로 (줄이는 기능이 없는 오래된 브라우저)
async function packMove(text) {
  const bytes = new TextEncoder().encode(text);
  if (!window.CompressionStream) return "p" + toCode(bytes);
  return "z" + toCode(await squeeze(bytes, new CompressionStream("gzip")));
}
async function unpackMove(code) {
  let bytes = fromCode(code.slice(1));
  if (code[0] === "z") bytes = await squeeze(bytes, new DecompressionStream("gzip"));
  return new TextDecoder().decode(bytes);
}

$("move-make").addEventListener("click", async () => {
  const url = MOVE_URL + MOVE_MARK + await packMove(JSON.stringify(backupData()));
  const box = $("move-link");
  box.value = url;
  box.hidden = false;
  box.select();
  let message;
  try {
    await navigator.clipboard.writeText(url);
    message = tr("링크를 복사했어요. 카카오톡 '나와의 채팅'에 붙여넣어 본인에게만 보내세요.");
  } catch {
    message = tr("아래 글자를 모두 복사해서 본인에게만 보내세요.");
  }
  // 너무 긴 링크는 메신저에서 잘릴 수 있음
  if (url.length > 9000) message += " " + tr("기록이 많아 링크가 길어요. 잘려서 안 열리면 '파일로 저장하기'를 쓰세요.");
  $("backup-msg").textContent = message;
});

async function openMove(text) {
  const at = text.indexOf(MOVE_MARK);
  let data;
  try {
    if (at < 0) throw new Error("링크 아님");
    data = readBackup(await unpackMove(text.slice(at + MOVE_MARK.length).replace(/\s/g, "")));
  } catch {
    alert(tr("링크를 읽지 못했어요. 링크 전체를 빠짐없이 복사했는지 확인해 주세요."));
    return;
  }
  const question = tr("링크에는 내역 {a}건, 고정지출 {b}건이 있어요.\n이 기기의 지금 내용(내역 {c}건)은 지워지고 링크 내용으로 바뀝니다. 불러올까요?", { a: data.items.length, b: data.fixed.length, c: items.length });
  if (!confirm(question)) return;
  applyBackup(data);
  $("backup-msg").textContent = tr("불러왔어요.");
  showSaved();
}

$("move-paste").addEventListener("click", () => {
  const text = prompt(tr("받은 링크를 여기에 붙여넣으세요."));
  if (text) openMove(text);
});

// 링크를 눌러 들어온 경우. 카카오톡 안에서는 불러오지 않고 인터넷 앱으로 넘어간 뒤에 불러옴
function readMoveLink() {
  if (!location.hash.startsWith(MOVE_MARK) || /KAKAOTALK/i.test(navigator.userAgent)) return;
  const link = location.hash;
  history.replaceState(null, "", location.pathname + location.search); // 새로 고쳐도 다시 묻지 않게
  openMove(link);
}
window.addEventListener("hashchange", readMoveLink);
window.addEventListener("load", readMoveLink);
