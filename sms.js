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

if (typeof module !== "undefined") module.exports = parseCardSms; // PC에서 시험할 때 사용
