// 금액을 원화·달러·엔화 중에서 골라 봅니다. 앱을 켤 때는 항상 원화이고, 입력과 저장도 원화입니다.
// 환율은 무료 서비스(Frankfurter)에서 받아옵니다. 가계부 내용은 보내지 않습니다.
const FX_URL = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=KRW,JPY";

function renderFxNote() {
  for (const b of document.querySelectorAll("#currency button")) {
    b.disabled = b.dataset.currency !== "KRW" && !fx; // 환율을 못 받으면 원화만
    b.classList.toggle("on", b.dataset.currency === currency);
  }
  const num = (n) => Math.round(n).toLocaleString("ko-KR");
  $("fx-note").textContent = !fx
    ? "환율을 아직 받지 못해 원화만 볼 수 있어요."
    : currency === "KRW"
      ? ""
      : `환율 ${fx.date} 기준: 1달러 = ${num(fx.krw)}원, 100엔 = ${num((fx.krw / fx.jpy) * 100)}원 (참고용, 입력은 원화로)`;
  $("chart-unit").textContent = { KRW: "원", USD: "달러", JPY: "엔" }[currency];
}

for (const b of document.querySelectorAll("#currency button")) {
  b.addEventListener("click", () => {
    currency = b.dataset.currency;
    render();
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
