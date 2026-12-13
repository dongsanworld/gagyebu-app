// 금액을 원화·달러·엔화 중에서 골라 봅니다. 앱을 켤 때는 항상 원화이고, 입력과 저장도 원화입니다.
// 환율은 무료 서비스(Frankfurter)에서 받아옵니다. 가계부 내용은 보내지 않습니다.
const FX_URL = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=KRW,JPY";

function renderFxNote() {
  for (const b of document.querySelectorAll("#currency button")) {
    b.disabled = b.dataset.currency !== "KRW" && !fx; // 환율을 못 받으면 원화만
    b.classList.toggle("on", b.dataset.currency === currency);
  }
  // 입력 칸의 달러·엔도 환율이 있어야 고를 수 있음
  for (const o of document.querySelectorAll(".money-row option")) o.disabled = o.value !== "KRW" && !fx;
  const num = (n) => Math.round(n).toLocaleString("ko-KR");
  $("fx-note").textContent = !fx
    ? "환율을 아직 받지 못해 원화만 볼 수 있어요."
    : currency === "KRW"
      ? ""
      : `환율 ${fx.date} 기준: 1달러 = ${num(fx.krw)}원, 100엔 = ${num((fx.krw / fx.jpy) * 100)}원 (참고용)`;
  $("chart-unit").textContent = { KRW: "원", USD: "달러", JPY: "엔" }[currency];
}

for (const b of document.querySelectorAll("#currency button")) {
  b.addEventListener("click", () => {
    currency = b.dataset.currency;
    render();
  });
}

// ----- 금액 입력: 칸마다 원·달러·엔을 고르고, 저장은 원화로 -----
const MONEY_INPUTS = ["amount", "fixed-amount", "income-amount"];
const pickOf = (input) => input.previousElementSibling;

function toWon(value, cur) {
  return Math.round(cur === "USD" ? value * fx.krw : cur === "JPY" ? (value / fx.jpy) * fx.krw : value);
}

// 고른 통화에 맞게 칸의 모양을 바꾸고, 원화로 얼마인지 아래에 미리 보여줌
function updateMoney(input) {
  const cur = pickOf(input).value;
  input.step = input.min = cur === "USD" ? "0.01" : "1";
  input.inputMode = cur === "USD" ? "decimal" : "numeric";
  const value = Number(input.value);
  input.parentElement.nextElementSibling.textContent =
    cur !== "KRW" && value > 0 ? `원화 약 ${toWon(value, cur).toLocaleString("ko-KR")}원으로 저장돼요.` : "";
}

// 저장할 때: 원화 금액과, 외화로 적었다면 원래 금액(orig)
function readMoney(input) {
  const cur = pickOf(input).value;
  const kept = input.dataset.kept && JSON.parse(input.dataset.kept);
  // 수정할 때 금액을 안 건드렸으면, 환율이 달라졌어도 처음 저장한 원화 금액을 그대로 둠
  if (kept && kept.value === input.value && kept.cur === cur) return { amount: kept.won, orig: kept.orig };
  const value = Number(input.value);
  return { amount: toWon(value, cur), orig: cur === "KRW" ? undefined : { currency: cur, amount: value } };
}

// 수정하거나 문자에서 채울 때
function setMoney(input, it) {
  pickOf(input).value = it.orig ? it.orig.currency : "KRW";
  input.value = it.orig ? it.orig.amount : it.amount;
  input.dataset.kept = JSON.stringify({ value: input.value, cur: pickOf(input).value, won: it.amount, orig: it.orig });
  updateMoney(input);
}

function clearMoney(input) {
  pickOf(input).value = "KRW";
  input.value = "";
  delete input.dataset.kept;
  updateMoney(input);
}

for (const id of MONEY_INPUTS) {
  const input = $(id);
  const row = document.createElement("div");
  row.className = "money-row";
  const pick = document.createElement("select");
  pick.setAttribute("aria-label", "통화");
  pick.append(new Option("원 ₩", "KRW"), new Option("달러 $", "USD"), new Option("엔 ¥", "JPY"));
  const hint = document.createElement("small");
  hint.className = "money-hint";
  input.before(row);
  row.append(pick, input);
  row.after(hint);
  pick.addEventListener("change", () => updateMoney(input));
  input.addEventListener("input", () => updateMoney(input));
  // 저장·취소로 칸이 비워지면 통화도 다시 원화
  input.form.addEventListener("reset", () => {
    delete input.dataset.kept;
    setTimeout(() => updateMoney(input));
  });
}

fetch(FX_URL)
  .then((res) => res.json())
  .then((data) => {
    const next = { date: data.date, krw: data.rates.KRW, jpy: data.rates.JPY };
    if (!(next.krw > 0 && next.jpy > 0)) return;
    fx = next;
    localStorage.setItem(FX_KEY, JSON.stringify(fx));
    render();
  })
  .catch(() => {}); // 인터넷이 없으면 마지막으로 받은 환율을 그대로 사용

renderFxNote();
