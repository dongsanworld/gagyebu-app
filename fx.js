// 합계 금액을 달러($)와 엔화(¥)로도 보여줍니다. 입력과 저장은 원화 그대로입니다.
// 환율은 무료 서비스(Frankfurter)에서 받아옵니다. 가계부 내용은 보내지 않습니다.
const FX_KEY = "gagyebu-fx";
const FX_URL = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=KRW,JPY";
const FX_TARGETS = ["sum-income", "sum-balance", "sum-fixed", "sum-variable", "cal-income", "cal-expense"];
let fx = JSON.parse(localStorage.getItem(FX_KEY) || "null"); // 마지막으로 받은 환율

function renderFx() {
  for (const id of FX_TARGETS) {
    const source = $(id);
    let line = source.parentElement.querySelector(".fx");
    if (!line) {
      line = document.createElement("small");
      line.className = "fx";
      source.after(line);
    }
    if (!fx) {
      line.textContent = "";
      continue;
    }
    const won = Number(source.textContent.replace(/[^0-9-]/g, ""));
    const usd = won / fx.krw;
    const sign = usd < 0 ? "-" : "";
    const money = (n, digits) => Math.abs(n).toLocaleString("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
    // 두 금액이 한 줄에 안 들어가면 통화 단위로 줄이 바뀜
    line.replaceChildren(...[`${sign}$${money(usd, 2)}`, `${sign}¥${money(usd * fx.jpy, 0)}`].map((text) => {
      const span = document.createElement("span");
      span.textContent = text;
      return span;
    }));
  }
  $("fx-note").textContent = fx
    ? `환율 ${fx.date} 기준: 1달러 = ${Math.round(fx.krw).toLocaleString("ko-KR")}원, 100엔 = ${Math.round((fx.krw / fx.jpy) * 100).toLocaleString("ko-KR")}원 (참고용)`
    : "환율을 아직 받지 못해 달러·엔화는 표시하지 않아요. 인터넷에 연결해 주세요.";
}

fetch(FX_URL)
  .then((res) => res.json())
  .then((data) => {
    const next = { date: data.date, krw: data.rates.KRW, jpy: data.rates.JPY };
    if (!(next.krw > 0 && next.jpy > 0)) return;
    fx = next;
    localStorage.setItem(FX_KEY, JSON.stringify(fx));
    renderFx();
  })
  .catch(() => {}); // 인터넷이 없으면 마지막으로 받은 환율을 그대로 사용

renderFx();
