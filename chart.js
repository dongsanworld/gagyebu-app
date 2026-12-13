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

  $("chart-title").textContent = `📊 ${viewYear}년 12달 그래프`;
  $("chart-total").textContent =
    `연 수입 ${won(months.reduce((s, m) => s + m.income, 0))} · 연 지출 ${won(months.reduce((s, m) => s + m.expense, 0))}`;

  const bar = (name, kind, value) => {
    const line = document.createElement("span");
    line.className = "bar-line";
    const track = document.createElement("span");
    track.className = "track";
    const fill = document.createElement("span");
    fill.className = "fill " + kind;
    fill.style.width = (value / max) * 100 + "%";
    if (value) fill.style.minWidth = "3px"; // 작은 금액도 보이게
    track.append(fill);
    const amount = document.createElement("span");
    amount.className = "value";
    amount.textContent = won(value);
    line.append(track, amount);
    line.title = `${name} ${won(value)}`;
    return line;
  };

  $("chart").replaceChildren(...months.map((m) => {
    // 달을 누르면 달력이 그 달로 이동
    const row = document.createElement("button");
    row.type = "button";
    row.className = "chart-row" + (m.month === viewMonth ? " current" : "");
    row.setAttribute("aria-label", `${m.month + 1}월 수입 ${won(m.income)}, 지출 ${won(m.expense)}`);
    const label = document.createElement("span");
    label.className = "month";
    label.textContent = m.month + 1 + "월";
    const bars = document.createElement("span");
    bars.className = "bars";
    bars.append(bar("수입", "in", m.income), bar("지출", "out", m.expense));
    row.append(label, bars);
    row.addEventListener("click", () => showMonth(viewYear, m.month));
    return row;
  }));
}

renderChart();
