// 분류 직접 수정하기: 이름 바꾸기, 추가, 삭제. ('기타'는 항상 남습니다)
let editingKind = null; // "fixed" 또는 "variable"

const listOf = (kind) => (kind === "fixed" ? FIXED_CATEGORIES : CATEGORIES);

function addCategoryRow(name, old) {
  const row = document.createElement("div");
  row.className = "cat-row";
  const input = document.createElement("input");
  input.type = "text";
  input.maxLength = 8;
  input.value = tr(name);
  input.dataset.shown = input.value; // 번역해서 보여준 이름을 그대로 두면 원래 이름 유지
  input.placeholder = tr("새 분류 이름");
  input.dataset.old = old; // 원래 이름 (새로 만든 줄은 빈 값)
  const del = makeButton(tr("삭제"), () => row.remove());
  row.append(input, del);
  input.addEventListener("change", sortCategoryRows); // 이름을 적으면 바로 제자리로
  $("cat-rows").append(row);
  return input;
}

// 수정창의 줄을 ㄱㄴㄷ 순으로 (이름이 빈 새 줄은 맨 아래, '기타'는 저장할 때 항상 끝)
function sortCategoryRows() {
  const name = (row) => row.querySelector("input").value.trim();
  $("cat-rows").append(...[...$("cat-rows").children]
    .sort((a, b) => !name(a) - !name(b) || name(a).localeCompare(name(b), LANG)));
}

function openCategoryEditor(kind) {
  editingKind = kind;
  $("cat-title").textContent = tr(kind === "fixed" ? "고정지출 분류 수정" : "변동지출 분류 수정");
  $("cat-rows").replaceChildren();
  for (const c of listOf(kind)) if (c !== "기타") addCategoryRow(c, c);
  sortCategoryRows();
  $("cat-msg").textContent = tr("'기타'는 항상 남아요. 삭제한 분류의 내역은 '기타'로 옮겨져요.");
  $("cat-form").hidden = false;
  $("cat-form").scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeCategoryEditor() {
  editingKind = null;
  $("cat-form").hidden = true;
}

// 선택 상자를 새 분류 목록으로 다시 채우기
function refreshSelects() {
  $("category").replaceChildren(...CATEGORIES.map((c) => new Option(tr(c), c)));
  $("fixed-category").replaceChildren(...FIXED_CATEGORIES.map((c) => new Option(tr(c), c)));
  stopEdit();
  setCategory("기타", false);
  resetFixedForm();
}

function saveCategories() {
  localStorage.setItem(CATEGORY_KEY, JSON.stringify({ variable: CATEGORIES, fixed: FIXED_CATEGORIES }));
}

$("cat-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const rows = [...$("cat-rows").querySelectorAll("input")]
    .map((i) => ({ name: i.dataset.old && i.value === i.dataset.shown ? i.dataset.old : i.value.trim(), old: i.dataset.old }))
    .filter((r) => r.name);
  const names = rows.map((r) => r.name);
  if (names.includes("기타") || names.includes(tr("기타")) || new Set(names).size !== names.length) {
    $("cat-msg").textContent = tr("같은 이름이 두 번 있거나 '기타'가 들어 있어요. 이름을 바꿔 주세요.");
    return;
  }

  const list = listOf(editingKind);
  // 옛 이름 → 새 이름 (삭제했거나 이름을 비운 것은 '기타')
  const renamed = new Map(list.map((c) => [c, "기타"]));
  renamed.set("기타", "기타");
  for (const r of rows) if (r.old) renamed.set(r.old, r.name);

  if (editingKind === "fixed") {
    fixed = fixed.map((f) => ({ ...f, category: renamed.get(fixedCategoryOf(f)) }));
    saveFixed();
    // 한 번 기록한 내역과 지운 항목의 남은 기록도 새 분류 이름을 따라감
    items = items.map((x) => (isFixedItem(x) && x.category && renamed.has(x.category) ? { ...x, category: renamed.get(x.category) } : x));
    if (renamed.has(ONCE_CATEGORY)) {
      const next = renamed.get(ONCE_CATEGORY);
      setOnceCategory(next === "기타" ? "경조사" : next);
    }
    save();
  } else {
    items = items.map((x) => (isVariableItem(x) && renamed.has(x.category) ? { ...x, category: renamed.get(x.category) } : x));
    save();
  }

  list.splice(0, list.length, ...sortCategories(names));
  saveCategories();
  refreshSelects();
  closeCategoryEditor();
  render();
});

$("cat-add").addEventListener("click", () => addCategoryRow("", "").focus());
$("cat-cancel").addEventListener("click", closeCategoryEditor);
// 달력 옆 카드의 버튼과 아래 입력 칸의 버튼 모두 같은 편집창을 엶
for (const id of ["fixed-cat-edit", "fixed-cat-edit-2"]) $(id).addEventListener("click", () => openCategoryEditor("fixed"));
for (const id of ["variable-cat-edit", "variable-cat-edit-2"]) $(id).addEventListener("click", () => openCategoryEditor("variable"));
