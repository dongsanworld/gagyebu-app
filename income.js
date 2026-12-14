// 수입 칸: 달력에서 보고 있는 달의 수입을 모아 보고, 적고, 고칩니다.
let editingIncomeId = null;
let incomeDefaultDate = ""; // 날짜 칸에 마지막으로 채워 준 날짜

function renderIncome() {
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const list = items.filter((x) => x.type === "income" && x.date.startsWith(month))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  $("income-total").textContent = won(sum(list, "income"));

  // 내역별 합계: 같은 이름으로 적은 수입은 하나로 합침
  const groups = new Map();
  for (const it of list) {
    const g = groups.get(it.memo.trim()) || { count: 0, amount: 0 };
    groups.set(it.memo.trim(), { count: g.count + 1, amount: g.amount + it.amount });
  }
  // 한 번만 적은 수입은 아래 목록에 있으니, 2건 이상 합친 것만 보여줌
  const repeated = [...groups].filter(([, g]) => g.count > 1);
  $("income-group").hidden = !repeated.length;
  $("income-group-title").textContent = tr("{m} 내역별 합계", { m: monthName(viewMonth) });
  $("income-group-list").replaceChildren(...repeated.sort((a, b) => a[0].localeCompare(b[0], "ko")).map(([memo, g]) => {
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = g.count > 1 ? tr("{memo} ({n}건)", { memo, n: g.count }) : memo;
    const amt = document.createElement("span");
    amt.textContent = won(g.amount);
    li.append(name, amt);
    return li;
  }));
  $("income-group-sum").textContent = won(sum(list, "income"));

  $("income-list").replaceChildren(...list.map((it) => {
    const li = document.createElement("li");
    li.className = "item";
    const name = document.createElement("span");
    name.className = "info";
    name.textContent = it.memo;
    const day = document.createElement("small");
    day.className = "tag";
    day.textContent = label(it.date);
    name.append(day);
    const amt = document.createElement("span");
    amt.className = "amt income";
    amt.textContent = "+" + itemMoney(it);
    const del = makeButton(tr("삭제"), () => {
      if (!confirm(tr('수입 "{name}"을(를) 삭제할까요?', { name: it.memo }))) return;
      items = items.filter((x) => x.id !== it.id);
      if (editingIncomeId === it.id) resetIncomeForm();
      save();
      render();
    });
    li.append(name, amt, makeButton(tr("수정"), () => startIncomeEdit(it)), del);
    return li;
  }));

  // 달력에서 다른 날짜를 고르면 날짜 칸도 따라감
  if (editingIncomeId === null && incomeDefaultDate !== selected) {
    incomeDefaultDate = selected;
    $("income-date").value = selected;
  }
}

function startIncomeEdit(it) {
  editingIncomeId = it.id;
  $("income-date").value = it.date;
  $("income-memo").value = it.memo;
  fillAmount($("income-amount"), it);
  $("income-submit").textContent = tr("수정 완료");
  $("income-cancel").hidden = false;
  $("income-form").scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetIncomeForm() {
  editingIncomeId = null;
  $("income-form").reset();
  $("income-date").value = selected;
  $("income-submit").textContent = tr("수입 저장");
  $("income-cancel").hidden = true;
}

$("income-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const data = { type: "income", memo: $("income-memo").value.trim(), ...readAmount($("income-amount")), date: $("income-date").value };
  if (editingIncomeId === null) items.push({ id: Math.max(Date.now(), ...items.map((x) => x.id + 1)), ...data });
  else items = items.map((x) => (x.id === editingIncomeId ? { ...x, ...data } : x));
  save();
  resetIncomeForm();
  // 적은 날짜의 달로 달력 이동
  goToDate(data.date);
});
$("income-cancel").addEventListener("click", resetIncomeForm);

renderIncome();
