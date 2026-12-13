// 가계부 앱 - 데이터는 브라우저의 localStorage에 저장됩니다.
const STORAGE_KEY = "gagyebu-items";

// 저장된 내역 불러오기 (없으면 빈 목록)
let items = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

const form = document.getElementById("form");
const memoInput = document.getElementById("memo");
const amountInput = document.getElementById("amount");
const dateInput = document.getElementById("date");
const listEl = document.getElementById("list");
const emptyEl = document.getElementById("empty");

// 오늘 날짜를 기본값으로 (로컬 시간 기준)
function today() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}
dateInput.value = today();

function won(n) {
  return n.toLocaleString("ko-KR") + "원";
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function render() {
  // 최신 날짜가 위로 오게 정렬
  const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  listEl.innerHTML = "";
  for (const it of sorted) {
    const li = document.createElement("li");
    li.className = "item";

    const info = document.createElement("div");
    info.className = "info";
    const name = document.createElement("span");
    name.textContent = it.memo; // textContent: 입력값이 HTML로 해석되지 않아 안전
    const small = document.createElement("small");
    small.textContent = it.date;
    info.append(name, small);

    const amt = document.createElement("span");
    amt.className = "amt " + it.type;
    amt.textContent = (it.type === "income" ? "+" : "-") + won(it.amount);

    const del = document.createElement("button");
    del.textContent = "삭제";
    del.addEventListener("click", () => {
      items = items.filter((x) => x.id !== it.id);
      save();
      render();
    });

    li.append(info, amt, del);
    listEl.append(li);
  }
  emptyEl.style.display = items.length ? "none" : "block";

  // 합계 계산
  const income = items.filter((x) => x.type === "income").reduce((s, x) => s + x.amount, 0);
  const expense = items.filter((x) => x.type === "expense").reduce((s, x) => s + x.amount, 0);
  document.getElementById("sum-income").textContent = won(income);
  document.getElementById("sum-expense").textContent = won(expense);
  document.getElementById("sum-balance").textContent = won(income - expense);
}

form.addEventListener("submit", (e) => {
  e.preventDefault(); // 페이지 새로고침 막기
  const type = form.querySelector("input[name=type]:checked").value;
  items.push({
    id: Date.now(),
    type,
    memo: memoInput.value.trim(),
    amount: Number(amountInput.value),
    date: dateInput.value,
  });
  save();
  render();
  memoInput.value = "";
  amountInput.value = "";
  memoInput.focus();
});

render();

// 서비스 워커 등록 (설치형 앱 + 오프라인 사용을 위해)
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
