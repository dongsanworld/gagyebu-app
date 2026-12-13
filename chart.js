// 12달 그래프: 달력에서 보고 있는 연도의 월별 수입·지출
// 지출 = 그 달의 고정지출 합계 + 변동지출 (위쪽 월 합계와 같은 계산)
function renderChart() {
  const months = Array.from({ length: 12 }, (_, i) => {
    const prefix = `${viewYear}-${String(i + 1).padStart(2, "0")}`;
    const list = items.filter((x) => x.date.startsWith(prefix));
    return {
      month: i,
      income: sum(list, "income"),
      expense: monthFixedTotal(prefix) + sum(list.filter(isVariableItem), "expense"),
    };
  });
  // 수입과 지출이 같은 눈금을 써야 길이를 비교할 수 있음
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));

  $("chart-title").textContent = tr("📊 {y} 12달 그래프", { y: yearName(viewYear) });
  $("chart-total").replaceChildren(
    tr("연 수입 "), amountTag("income", months.reduce((s, m) => s + m.income, 0)),
    tr(" · 연 지출 "), amountTag("expense", months.reduce((s, m) => s + m.expense, 0)));

  // 1월~12월을 가로로 놓고, 달마다 수입·지출 세로 막대 두 개
  const bar = (kind, value) => {
    const fill = document.createElement("span");
    fill.className = "fill " + kind;
    fill.style.height = (value / max) * 100 + "%";
    if (value) fill.style.minHeight = "3px"; // 작은 금액도 보이게
    return fill;
  };
  const amount = (kind, value) => {
    const line = document.createElement("span");
    line.className = "value";
    const dot = document.createElement("span");
    dot.className = "dot " + kind;
    line.append(dot, amountNumber(fromWon(value)));
    return line;
  };

  const chart = $("chart");
  chart.replaceChildren(...months.map((m) => {
    // 달을 누르면 달력이 그 달로 이동
    const col = document.createElement("button");
    col.type = "button";
    col.className = "chart-col" + (m.month === viewMonth ? " current" : "");
    const text = tr("{m} 수입 {a}, 지출 {b}", { m: monthName(m.month), a: won(m.income), b: won(m.expense) });
    col.setAttribute("aria-label", text);
    col.title = text;
    const bars = document.createElement("span");
    bars.className = "bars";
    bars.append(bar("in", m.income), bar("out", m.expense));
    const label = document.createElement("span");
    label.className = "month";
    label.textContent = monthName(m.month);
    col.append(bars, label, amount("in", m.income), amount("out", m.expense));
    col.addEventListener("click", () => showMonth(viewYear, m.month));
    return col;
  }));

  // 폰에서는 옆으로 밀어서 보므로, 보고 있는 달이 가운데 오게
  const current = chart.children[viewMonth];
  chart.scrollLeft = current.offsetLeft - (chart.clientWidth - current.offsetWidth) / 2;
}

renderChart();
