// 고정지출과 백업(파일 저장·불러오기). app.js 다음에 불러옵니다.
const FIXED_KEY = "gagyebu-fixed";
let fixed = JSON.parse(localStorage.getItem(FIXED_KEY) || "[]");
let editingFixedId = null;

function saveFixed() {
  localStorage.setItem(FIXED_KEY, JSON.stringify(fixed));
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
  $("fixed-month-title").textContent = `📌 ${viewMonth + 1}월 고정지출`;
  $("variable-month-title").textContent = `🛒 ${viewMonth + 1}월 변동지출`;

  // 변동지출 = 이 달 지출 중 고정지출로 기록한 것을 뺀 나머지
  const monthExpense = items.filter((x) => x.type === "expense" && x.date.startsWith(month));
  const isFixed = (x) => sorted.some((f) => f.id === x.fixedId);
  const variableItems = monthExpense.filter((x) => !isFixed(x));
  const variable = sum(variableItems, "expense");
  const categoryOf = (x) => (CATEGORIES.includes(x.category) ? x.category : "기타");
  $("variable-list").replaceChildren(...CATEGORIES.map((c) => {
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = c;
    const amt = document.createElement("span");
    amt.textContent = won(sum(variableItems.filter((x) => categoryOf(x) === c), "expense"));
    li.append(name, amt);
    return li;
  }));
  // 고정 쪽은 이미 기록했으면 기록한 금액, 아직이면 예정 금액
  const fixedSum = sorted.reduce((s, f) => {
    const done = monthExpense.filter((x) => x.fixedId === f.id);
    return s + (done.length ? sum(done, "expense") : f.amount);
  }, 0);
  $("variable-total").textContent = won(variable);
  $("fixed-sum").textContent = won(fixedSum);

  const cells = document.querySelectorAll("#days .day");
  cells.forEach((c) => c.querySelector(".pin")?.remove());

  const list = $("fixed-month-list");
  list.innerHTML = "";
  for (const f of sorted) {
    const day = Number(fixedDate(f.day).slice(8));
    const recorded = items.some((x) => x.fixedId === f.id && x.date.startsWith(month));

    const li = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = `${day}일 ${f.name}`;
    const amt = document.createElement("span");
    amt.textContent = won(f.amount) + (recorded ? " ✓" : "");
    li.append(name, amt);
    list.append(li);

    const cell = cells[day - 1];
    if (cell && !cell.querySelector(".pin")) {
      const pin = document.createElement("small");
      pin.className = "pin";
      pin.textContent = "📌" + f.name;
      cell.append(pin);
    }
  }
  if (!sorted.length) {
    const li = document.createElement("li");
    li.textContent = "아래 '고정지출'에서 추가하면 여기에 보여요.";
    list.append(li);
  }
}

function renderFixed() {
  const month = fixedDate(1).slice(0, 7);
  renderFixedMonth(month);
  $("fixed-total").textContent = won(fixed.reduce((s, f) => s + f.amount, 0));
  $("fixed-empty").hidden = fixed.length > 0;

  const list = $("fixed-list");
  list.innerHTML = "";
  for (const f of [...fixed].sort((a, b) => a.day - b.day)) {
    const li = document.createElement("li");
    li.className = "item fixed-item";

    const info = document.createElement("span");
    info.className = "info";
    info.textContent = f.name;
    const small = document.createElement("small");
    small.textContent = `매월 ${f.day}일`;
    info.append(small);

    const amt = document.createElement("span");
    amt.className = "amt expense";
    amt.textContent = won(f.amount);

    const recorded = items.some((x) => x.fixedId === f.id && x.date.startsWith(month));
    const record = makeButton(recorded ? "기록됨 ✓" : `${viewMonth + 1}월에 기록`, () => {
      items.push({ id: Date.now(), type: "expense", memo: f.name, amount: f.amount, date: fixedDate(f.day), fixedId: f.id });
      save();
      render();
    });
    record.disabled = recorded;

    const edit = makeButton("수정", () => {
      editingFixedId = f.id;
      $("fixed-name").value = f.name;
      $("fixed-amount").value = f.amount;
      $("fixed-day").value = f.day;
      $("fixed-submit").textContent = "수정 완료";
      $("fixed-cancel").hidden = false;
      $("fixed-form").scrollIntoView({ behavior: "smooth", block: "center" });
    });

    const del = makeButton("삭제", () => {
      if (!confirm(`고정지출 "${f.name}"을(를) 삭제할까요?`)) return;
      fixed = fixed.filter((x) => x.id !== f.id);
      if (editingFixedId === f.id) resetFixedForm();
      saveFixed();
      renderFixed();
    });

    const actions = document.createElement("div");
    actions.className = "actions";
    actions.append(record, edit, del);
    li.append(info, amt, actions);
    list.append(li);
  }
}

function resetFixedForm() {
  editingFixedId = null;
  $("fixed-form").reset();
  $("fixed-submit").textContent = "고정지출 저장";
  $("fixed-cancel").hidden = true;
}

$("fixed-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const data = {
    name: $("fixed-name").value.trim(),
    amount: Number($("fixed-amount").value),
    day: Number($("fixed-day").value),
  };
  if (editingFixedId === null) fixed.push({ id: Date.now(), ...data });
  else fixed = fixed.map((x) => (x.id === editingFixedId ? { ...x, ...data } : x));
  saveFixed();
  resetFixedForm();
  renderFixed();
});
$("fixed-cancel").addEventListener("click", resetFixedForm);

// ----- 백업: 파일로 저장 / 불러오기 -----
$("backup-save").addEventListener("click", () => {
  const data = { app: "gagyebu", version: 1, items, fixed, title };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `가계부-백업-${toKey(new Date())}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("backup-msg").textContent = `내역 ${items.length}건, 고정지출 ${fixed.length}건을 파일로 저장했어요. '다운로드' 폴더를 확인하세요.`;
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

$("backup-load").addEventListener("click", () => $("backup-file").click());
$("backup-file").addEventListener("change", async () => {
  const file = $("backup-file").files[0];
  if (!file) return;
  try {
    const data = readBackup(await file.text());
    const question = `백업 파일에는 내역 ${data.items.length}건, 고정지출 ${data.fixed.length}건이 있어요.\n지금 내용(내역 ${items.length}건)은 지워지고 파일 내용으로 바뀝니다. 불러올까요?`;
    if (confirm(question)) {
      stopEdit();
      resetFixedForm();
      items = data.items;
      fixed = data.fixed;
      save();
      saveFixed();
      if (data.title && typeof data.title.text === "string") {
        title = { text: data.title.text, size: Number(data.title.size) || 32 };
        localStorage.setItem(TITLE_KEY, JSON.stringify(title));
        showTitle(title.text, title.size);
      }
      render();
      $("backup-msg").textContent = "불러왔어요.";
    }
  } catch {
    $("backup-msg").textContent = "가계부 백업 파일이 아니거나 내용이 손상됐어요.";
  }
  $("backup-file").value = ""; // 같은 파일을 다시 고를 수 있게
});

// ----- 인쇄 -----
function fillPrintReport() {
  const month = fixedDate(1).slice(0, 7);
  $("print-month").textContent = `${viewYear}년 ${viewMonth + 1}월`;
  const rows = items.filter((x) => x.date.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  $("print-table").tBodies[0].replaceChildren(...rows.map((x) => {
    const tr = document.createElement("tr");
    const category = x.type === "income" ? "수입" : x.fixedId ? "고정지출" : x.category || "기타";
    for (const text of [label(x.date), x.memo, category, (x.type === "income" ? "+" : "-") + won(x.amount)]) {
      const td = document.createElement("td");
      td.textContent = text;
      tr.append(td);
    }
    return tr;
  }));
}
window.addEventListener("beforeprint", fillPrintReport); // Ctrl+P로 인쇄해도 채워지게
$("print-btn").addEventListener("click", () => {
  fillPrintReport();
  window.print(); // 인쇄 창에서 컴퓨터에 연결된 프린터를 고릅니다.
});

renderFixed();
