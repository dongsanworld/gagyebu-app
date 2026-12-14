// 수입 칸: 달력에서 보고 있는 달의 수입을 모아 보고, 적고, 고칩니다.
let editingIncomeId = null;
let incomeDefaultDate = ""; // 날짜 칸에 마지막으로 채워 준 날짜

function renderIncome() {
  const month = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const list = items.filter((x) => x.type === "income" && x.date.startsWith(month))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  $("income-total").textContent = won(sum(list, "income"));

  // 다른 칸과 같은 모양: 같은 내역(이름)은 한 줄로 합치고, 누르면 펼쳐짐
  const names = [...new Set(list.map((x) => x.memo.trim()))].sort((a, b) => a.localeCompare(b, "ko"));
  $("income-list").replaceChildren(...names.map((memo) => {
    const mine = list.filter((x) => x.memo.trim() === memo);
    const single = mine.length === 1;
    const rows = mine.map((it) => {
      const li = document.createElement("li");
      li.className = "item";
      const info = document.createElement("span");
      info.className = "info";
      const day = document.createElement("small");
      day.className = "tag";
      day.textContent = label(it.date);
      info.append(day);
      li.append(info);
      if (!single) { // 한 건이면 금액은 윗줄에 이미 있음
        const amt = document.createElement("span");
        amt.className = "amt income";
        amt.textContent = "+" + itemMoney(it);
        li.append(amt);
      }
      const edit = makeButton(tr("수정"), () => startIncomeEdit(it));
      edit.className = "edit";
      const del = makeButton(tr("삭제"), () => {
        if (!confirm(tr('수입 "{name}"을(를) 삭제할까요?', { name: it.memo || tr("수입") }))) return;
        items = items.filter((x) => x.id !== it.id);
        if (editingIncomeId === it.id) resetIncomeForm();
        save();
        render();
      });
      del.className = "del";
      li.append(edit, del);
      return li;
    });
    const total = single ? itemMoney(mine[0]) : won(sum(mine, "income"));
    return foldGroup(`${month} 수입 ${memo}`, memo || tr("수입"), "+" + total, rows, "income"); // 내용을 안 적었으면 '수입'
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
