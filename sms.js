// 카드 승인 문자에서 금액, 날짜, 가게 이름을 찾아냅니다.
// 문자 내용은 폰 안에서만 처리하고 어디에도 보내지 않습니다.
function parseCardSms(text, now = new Date()) {
  if (/취소/.test(text)) return { error: "승인 취소 문자예요. 해당 내역을 찾아 삭제해 주세요." };

  // 누적·잔액 금액은 결제 금액이 아니므로 먼저 지우기
  let rest = text
    .replace(/[\[(]?Web발신[\])]?/gi, "\n")
    .replace(/(누적|잔액|잔여|한도|포인트)[^\n0-9]{0,8}[0-9][0-9,]*\s*(원|P)?/g, " ");

  const money = rest.match(/([0-9][0-9,]*)\s*원/);
  const amount = money ? Number(money[1].replace(/,/g, "")) : 0;
  if (!amount) return { error: "원화 결제 금액을 찾지 못했어요. 직접 입력해 주세요." };
  rest = rest.replace(money[0], "\n");

  // 날짜 (예: 12/13). 문자에는 연도가 없어서, 미래 날짜면 작년으로 봅니다.
  let day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const md = rest.match(/(?<!\d)(\d{1,2})[\/.](\d{1,2})(?!\d)/);
  if (md && md[1] >= 1 && md[1] <= 12 && md[2] >= 1 && md[2] <= 31) {
    day = new Date(now.getFullYear(), md[1] - 1, Number(md[2]));
    if (day - now > 2 * 86400000) day.setFullYear(day.getFullYear() - 1);
    rest = rest.replace(md[0], "\n");
  }
  const pad = (n) => String(n).padStart(2, "0");
  const date = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;

  const time = (text.match(/(?<!\d)\d{1,2}:\d{2}(?!\d)/) || [""])[0];

  // 가게 이름: 카드사, 이름, 시간 같은 말을 지우고 남는 첫 부분
  const memo = rest
    .replace(/\d{1,2}:\d{2}/g, "\n")
    .replace(/\((금액|가맹점|일시불)\)|일시불|\d+개월/g, "\n")
    .replace(/\S*(카드|승인)\S*/g, "\n")
    .replace(/(삼성|현대|롯데|신한|국민|KB|하나|우리|농협|NH|BC|비씨|씨티)\s?\(?\d[\d*]{3}\)?/g, "\n")
    .replace(/\S*\*\S*|\S+님/g, "\n")
    .split("\n")
    .map((s) => s.replace(/^[\s\[\]():\-,]+|[\s\[\]:\-,]+$/g, ""))
    .find((s) => s.length > 1 && !/^(체크|신용|해외|국내|사용|결제|출금)$/.test(s));

  // "승인" 문자만 바로 저장하고, 그 밖의 문자는 확인을 받습니다.
  return { amount, date, time, approved: /승인/.test(text), memo: (memo || "카드 결제").slice(0, 30) };
}

// ----- 변동지출 분류 -----
const CATEGORIES = ["교통", "생활", "쇼핑", "식비", "여가", "외식", "육아", "의료", "기타"]; // ㄱㄴㄷ 순

// 직접 수정한 분류가 있으면 불러옵니다.
const CATEGORY_KEY = "gagyebu-categories";
// ㄱㄴㄷ 순, '기타'는 맨 끝
const sortCategories = (names) => [...names.filter((n) => n !== "기타").sort((a, b) => a.localeCompare(b, "ko")), "기타"];
function loadCategories(target, kind) {
  if (typeof localStorage === "undefined") return; // PC에서 시험할 때
  const saved = JSON.parse(localStorage.getItem(CATEGORY_KEY) || "null");
  if (Array.isArray(saved?.[kind])) target.splice(0, target.length, ...sortCategories(saved[kind]));
}
loadCategories(CATEGORIES, "variable");

// 가게 이름이나 내용으로 분류를 짐작합니다. 틀리면 '수정'에서 바꾸면 됩니다.
function guessCategory(memo) {
  const rules = [
    ["의료", /병원|의원|약국|치과|한의원/],
    ["육아", /어린이집|유치원|키즈|베이비|분유|기저귀/],
    ["여가", /CGV|메가박스|시네마|영화|노래|PC방|헬스|넷플릭스/i],
    ["교통", /택시|버스|지하철|주유|코레일|SRT|카카오T|톨게이트|주차/i],
    ["외식", /식당|김밥|분식|치킨|피자|버거|맥도날드|국밥|커피|카페|스타벅스|배달|배민|요기요|점심|저녁/],
    ["식비", /마트|GS25|CU|세븐일레븐|편의점|반찬|정육|청과/i],
    ["생활", /다이소|올리브영|세탁|관리비|통신|미용/],
    ["쇼핑", /쿠팡|무신사|백화점|아울렛|11번가|G마켓/i],
  ];
  return rules.find(([, re]) => re.test(memo))?.[0] || "기타";
}

if (typeof module !== "undefined") module.exports = parseCardSms; // PC에서 시험할 때 사용
