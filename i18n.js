// 세 가지 버전: 원화(한국어) · 엔화(日本語) · 달러(English)
// 저장은 항상 원화이고, 화면의 글자와 금액만 고른 버전으로 바꿔 보여줍니다.
// 화면에 쓰는 한국어 문장이 그대로 번역표의 열쇠입니다. 직접 적은 내용은 번역하지 않습니다.
const LANG_KEY = "gagyebu-lang";
const FX_KEY = "gagyebu-fx";
// 맨 아래 '만든이·문의' 연결 주소 (비어 있으면 글자만 보임)
const INSTAGRAM_URL = "https://www.instagram.com/_______2020dongsan";
const KAKAO_URL = "https://pf.kakao.com/_XxgDAX/chat";
const LANG = ["ja", "en"].includes(localStorage.getItem(LANG_KEY)) ? localStorage.getItem(LANG_KEY) : "ko";
let fx = JSON.parse(localStorage.getItem(FX_KEY) || "null"); // { date, krw: 1달러의 원, jpy: 1달러의 엔 }
// 환율을 아직 못 받았으면 금액은 원화로 둠
const CUR = !fx ? "KRW" : LANG === "en" ? "USD" : LANG === "ja" ? "JPY" : "KRW";

// "한국어": ["English", "日本語"]
const DICT = {
  // 맨 아래
  "만든이": ["Made by", "制作"],
  "문의": ["Contact", "お問い合わせ"],
  "동산월드": ["Dongsanworld", "Dongsanworld"],
  "카카오톡 플러스 친구": ["KakaoTalk Channel", "カカオトークチャンネル"],

  // 가계부 화면
  "내 가계부": ["My Budget", "わたしの家計簿"],
  "가계부": ["Budget", "家計簿"],
  "제목 수정": ["Edit title", "タイトル編集"],
  "제목": ["Title", "タイトル"],
  "글씨 크기": ["Text size", "文字の大きさ"],
  "저장": ["Done", "決定"],
  "이전 달": ["Previous month", "前の月"],
  "다음 달": ["Next month", "次の月"],
  "연도": ["Year", "年"],
  "월 선택": ["Month", "月"],
  "오늘": ["Today", "今日"],
  "📝 연간계획 메모 쓰러 가기 ›": ["📝 Yearly plan notes ›", "📝 年間計画メモ ›"],
  "✈️ 여행계획 메모 쓰러 가기 ›": ["✈️ Travel plan notes ›", "✈️ 旅行計画メモ ›"],
  "월 수입": ["Monthly income", "今月の収入"],
  "월 잔액": ["Monthly balance", "今月の残高"],
  "월 고정지출": ["Monthly fixed expenses", "今月の固定支出"],
  "월 변동지출": ["Monthly variable expenses", "今月の変動支出"],
  "수입 합계": ["Total income", "収入合計"],
  "지출 합계": ["Total expenses", "支出合計"],
  "매달 합계": ["Monthly total", "毎月の合計"],
  "✏️ 분류 수정": ["✏️ Edit categories", "✏️ 分類を編集"],
  "월 합계": ["Month total", "月の合計"],
  "+ 분류 추가": ["+ Add category", "+ 分類を追加"],
  "분류 저장": ["Apply categories", "分類を確定"],
  "취소": ["Cancel", "キャンセル"],
  "2028년 이후 공휴일은 현재 법 기준 예상이에요. (선거일·임시공휴일 제외)": ["Korean holidays from 2028 are estimates based on current law (election days and temporary holidays not included).", "2028年以降の韓国の祝日は現行法にもとづく予定です(選挙日・臨時休日を除く)。"],
  "💰 수입": ["💰 Income", "💰 収入"],
  "월급, 용돈처럼 들어온 돈을 적어 두세요.": ["Record money you receive, such as salary or allowance.", "給料やお小遣いなど、入ったお金を記録します。"],
  "이번 달 수입": ["Income this month", "今月の収入"],
  "합계": ["Total", "合計"],
  "받은 날짜": ["Date received", "受け取った日"],
  "쓴 날짜": ["Date spent", "使った日"],
  "내용 (예: 월급, 용돈)": ["Description (e.g. salary, allowance)", "内容(例: 給料、お小遣い)"],
  "금액": ["Amount", "金額"],
  "수입 저장": ["Record income", "収入を記録"],
  "수정 취소": ["Cancel editing", "編集をやめる"],
  "📌 고정지출": ["📌 Fixed expenses", "📌 固定支出"],
  "월세, 통신비, 구독료처럼 매달 나가는 돈을 적어 두세요.": ["Record money paid every month, such as rent, phone bills or subscriptions.", "家賃・電話代・サブスクなど毎月の支払いを記録します。"],
  "한 달 합계": ["Monthly total", "1か月の合計"],
  "처음 나가는 날짜": ["First payment date", "最初の支払日"],
  "고정지출 분류": ["Fixed expense category", "固定支出の分類"],
  "고정지출 저장": ["Record fixed expense", "固定支出を記録"],
  "🛒 변동지출": ["🛒 Variable expenses", "🛒 変動支出"],
  "식비, 외식, 교통처럼 그때그때 쓰는 돈을 적어 두세요.": ["Record occasional spending such as food, dining out or transport.", "食費・外食・交通費のように、その都度使うお金を記録します。"],
  "지출 분류": ["Expense category", "支出の分類"],
  "변동지출 저장": ["Record variable expense", "変動支出を記録"],
  "이번 달 전체 내역": ["All entries this month", "今月の全内訳"],
  "📊 연간 그래프": ["📊 Yearly chart", "📊 年間グラフ"],
  "수입": ["Income", "収入"],
  "지출 (고정 + 변동)": ["Expenses (fixed + variable)", "支出(固定+変動)"],
  "합계 (수입 − 지출) · 단위: 원 · 옆으로 밀어 보세요": [`Total (income − expenses) · Unit: ${CUR === "KRW" ? "₩" : "$"} · Swipe sideways`, `合計(収入−支出)・単位: ${CUR === "KRW" ? "ウォン" : "円"}・横にスクロール`],
  "💾 저장 (백업)": ["💾 Backup", "💾 バックアップ"],
  "파일로 저장하기": ["Export to a file", "ファイルに書き出す"],
  "저장한 파일 불러오기": ["Load a backup file", "バックアップファイルを読み込む"],
  "🖨️ 이번 달 인쇄하기": ["🖨️ Print this month", "🖨️ 今月を印刷"],
  "입력한 내용은 자동으로 저장돼요. 폰을 바꾸거나 잃어버릴 때를 대비해 가끔 파일로 저장해 두세요.": ["Entries are recorded automatically. Export a backup file now and then in case you change or lose your phone.", "入力内容は自動で記録されます。機種変更や紛失に備えて、ときどきファイルに書き出してください。"],

  // 화면에서 만들어지는 문장
  "오늘은 {y} {d}": ["Today is {d}, {y}", "今日は{y}{d}"],
  "{m} 수입 합계": ["{m} income", "{m}の収入合計"],
  "{m} 지출 합계": ["{m} expenses", "{m}の支出合計"],
  "{m}까지 모은 잔액 {a}": ["Balance saved through {m}: {a}", "{m}までの累計残高 {a}"],
  "📌 {m} 고정지출": ["📌 {m} fixed expenses", "📌 {m}の固定支出"],
  "🛒 {m} 변동지출": ["🛒 {m} variable expenses", "🛒 {m}の変動支出"],
  "{d} 합계 ": ["{d} total ", "{d}の合計 "],
  "수정": ["Edit", "編集"],
  "삭제": ["Delete", "削除"],
  "수정 완료": ["Finish editing", "修正を完了"],
  "매월": ["Monthly", "毎月"],
  "시작 전": ["Not started", "開始前"],
  "기록됨 ✓ (취소)": ["Recorded ✓ (undo)", "記録済み ✓ (取消)"],
  "{m}에 기록": ["Record in {m}", "{m}に記録"],
  "{m}에 기록한 \"{name}\"을(를) 취소할까요?": ["Undo the {m} record of \"{name}\"?", "{m}に記録した「{name}」を取り消しますか?"],
  "\n{m}에 기록한 금액도 함께 지워져요. (지난 달 기록은 남아요)": ["\nThe amount recorded in {m} is removed too. (Earlier months are kept.)", "\n{m}に記録した金額も削除されます。(過去の月は残ります)"],
  "고정지출 \"{name}\"을(를) 삭제할까요?": ["Delete the fixed expense \"{name}\"?", "固定支出「{name}」を削除しますか?"],
  "{m} 경조사 내역": ["{m} events", "{m}の慶弔費"],
  "{m} 내역별 합계": ["{m} totals by item", "{m}の項目別合計"],
  "{memo} ({n}건)": ["{memo} ({n} items)", "{memo}({n}件)"],
  "수입 \"{name}\"을(를) 삭제할까요?": ["Delete the income \"{name}\"?", "収入「{name}」を削除しますか?"],
  "📊 {y} 연간 그래프": ["📊 {y} yearly chart", "📊 {y}の年間グラフ"],
  "연 수입 ": ["Year income ", "年間収入 "],
  " · 연 지출 ": [" · Year expenses ", "・年間支出 "],
  "{m} 수입 {a}, 지출 {b}, 합계 {c}": ["{m}: income {a}, expenses {b}, total {c}", "{m} 収入{a}、支出{b}、合計{c}"],
  "연 합계 ": ["Year total ", "年間合計 "],
  "총 수입": ["Total income", "総収入"],
  "총 지출": ["Total expenses", "総支出"],
  "기준 환율 ({date}): 1달러 = {usd}원 · 100엔 = {jpy}원": ["Exchange rate ({date}): $1 = ₩{usd}", "基準レート({date}): 100円 = {jpy}ウォン"],
  "환율을 받는 중이에요. 인터넷 연결을 확인해 주세요.": ["Getting the exchange rate. Please check your internet connection.", "為替レートを取得中です。インターネット接続を確認してください。"],

  // 분류 편집
  "새 분류 이름": ["New category name", "新しい分類名"],
  "고정지출 분류 수정": ["Edit fixed expense categories", "固定支出の分類を編集"],
  "변동지출 분류 수정": ["Edit variable expense categories", "変動支出の分類を編集"],
  "'기타'는 항상 남아요. 삭제한 분류의 내역은 '기타'로 옮겨져요.": ["\"Other\" always stays. Entries in a deleted category move to \"Other\".", "「その他」は常に残ります。削除した分類の内容は「その他」に移ります。"],
  "같은 이름이 두 번 있거나 '기타'가 들어 있어요. 이름을 바꿔 주세요.": ["A name is repeated or is \"Other\". Please change it.", "同じ名前があるか「その他」が含まれています。名前を変えてください。"],

  // 분류 이름
  "교통": ["Transport", "交通"], "생활": ["Living", "日用品"], "쇼핑": ["Shopping", "買い物"], "식비": ["Food", "食費"],
  "여가": ["Leisure", "活動"], "외식": ["Dining out", "外食"], "육아": ["Childcare", "育児"], "의료": ["Medical", "医療"], "기타": ["Other", "その他"],
  "경조사": ["Events", "慶弔費"], "관리비": ["Housing", "管理費"], "교육": ["Education", "教育"], "렌탈": ["Rentals", "レンタル"],
  "보험": ["Insurance", "保険"], "세금": ["Taxes", "税金"], "연금": ["Savings plan", "年金"], "통신": ["Phone/internet", "電話料金"],

  // 백업·문자
  "가계부-백업-{d}.json": ["budget-backup-{d}.json", "kakeibo-backup-{d}.json"],
  "내역 {a}건, 고정지출 {b}건을 파일로 저장했어요. '다운로드' 폴더를 확인하세요.": ["Exported {a} entries and {b} fixed expenses to a file. Check your Downloads folder.", "内容{a}件、固定支出{b}件をファイルに書き出しました。「ダウンロード」フォルダを確認してください。"],
  "백업 파일에는 내역 {a}건, 고정지출 {b}건이 있어요.\n지금 내용(내역 {c}건)은 지워지고 파일 내용으로 바뀝니다. 불러올까요?": ["The file has {a} entries and {b} fixed expenses.\nYour current data ({c} entries) will be replaced. Load it?", "ファイルには内容{a}件、固定費{b}件があります。\n現在のデータ({c}件)は置き換えられます。読み込みますか?"],
  "불러왔어요.": ["Loaded.", "読み込みました。"],
  "가계부 백업 파일이 아니거나 내용이 손상됐어요.": ["This is not a budget backup file, or it is damaged.", "家計簿のバックアップファイルではないか、破損しています。"],
  "내용을 확인하고 '변동지출 저장'을 눌러 주세요.": ["Check the details, then press \"Record variable expense\".", "内容を確認して「変動支出を記録」を押してください。"],
  "문자 내용이 비어 있어요.": ["The message is empty.", "メッセージが空です。"],
  "승인 취소 문자예요. 해당 내역을 찾아 삭제해 주세요.": ["This is a card approval cancellation message. Please find that entry and delete it.", "カード承認の取消メッセージです。該当の内容を探して削除してください。"],
  "원화 결제 금액을 찾지 못했어요. 직접 입력해 주세요.": ["No payment amount in won was found. Please enter it yourself.", "ウォンの支払金額が見つかりません。直接入力してください。"],
  "{d} {memo} {a}을 기록했어요.": ["Recorded {d} {memo} {a}.", "{d} {memo} {a}を記録しました。"],
  "{n}건을 기록했어요.": ["Recorded {n} entries.", "{n}件を記録しました。"],
  "새로 기록한 내역이 없어요.": ["Nothing new was recorded.", "新しく記録した内容はありません。"],
  " 이미 있는 {n}건은 건너뛰었어요.": [" Skipped {n} already recorded.", " 登録済みの{n}件はスキップしました。"],
  " {n}건은 자동으로 기록하지 않았어요. (취소·승인 아닌 문자 등)": [" {n} not recorded automatically (cancellations, non-approval messages, etc.).", " {n}件は自動で記録しませんでした。(取消・承認以外のメッセージなど)"],
  "되돌리기": ["Undo", "元に戻す"],
  "방금 기록한 내용을 지웠어요.": ["The new entries were removed.", "記録した内容を削除しました。"],

  // 공휴일
  "임시공휴일": ["Temporary holiday", "臨時休日"], "선거일": ["Election Day", "選挙日"], "대통령 선거일": ["Presidential Election Day", "大統領選挙日"],
  "지방선거일": ["Local Election Day", "地方選挙日"], "어린이날·부처님 오신 날": ["Children's Day & Buddha's Birthday", "こどもの日・釈迦誕生日"],
  "신정": ["New Year's Day", "元日"], "설날": ["Lunar New Year", "旧正月"], "설 연휴": ["Lunar New Year holiday", "旧正月連休"],
  "설날 대체공휴일": ["Lunar New Year (substitute)", "旧正月の振替休日"], "3·1절": ["March 1st Day", "三一節"], "3·1절 대체공휴일": ["March 1st (substitute)", "三一節の振替休日"],
  "노동절": ["Labor Day", "労働節"], "노동절 대체공휴일": ["Labor Day (substitute)", "労働節の振替休日"], "어린이날": ["Children's Day", "こどもの日"],
  "어린이날 대체공휴일": ["Children's Day (substitute)", "こどもの日の振替休日"], "부처님": ["Buddha's Day", "仏誕節"], "부처님 오신 날": ["Buddha's Birthday", "釈迦誕生日"],
  "부처님 오신 날 대체공휴일": ["Buddha's Birthday (substitute)", "釈迦誕生日の振替休日"], "현충일": ["Memorial Day", "顕忠日"],
  "제헌절": ["Constitution Day", "制憲節"], "제헌절 대체공휴일": ["Constitution Day (substitute)", "制憲節の振替休日"],
  "광복절": ["Liberation Day", "光復節"], "광복절 대체공휴일": ["Liberation Day (substitute)", "光復節の振替休日"],
  "추석": ["Chuseok", "秋夕"], "추석연휴": ["Chuseok holiday", "秋夕連休"], "추석 연휴": ["Chuseok holiday", "秋夕連休"], "추석 대체공휴일": ["Chuseok (substitute)", "秋夕の振替休日"],
  "개천절": ["Foundation Day", "開天節"], "개천절 대체공휴일": ["Foundation Day (substitute)", "開天節の振替休日"],
  "개천절·추석": ["Foundation Day & Chuseok", "開天節・秋夕"], "개천절·추석 연휴": ["Foundation Day & Chuseok holiday", "開天節・秋夕連休"],
  "한글날": ["Hangeul Day", "ハングルの日"], "한글날 대체공휴일": ["Hangeul Day (substitute)", "ハングルの日の振替休日"],
  "성탄절": ["Christmas", "クリスマス"], "성탄절 대체공휴일": ["Christmas (substitute)", "クリスマスの振替休日"], "대체휴일": ["Substitute holiday", "振替休日"],

  // 연간계획 메모
  "연간계획 메모": ["Yearly plan notes", "年間計画メモ"],
  "‹ 가계부로 돌아가기": ["‹ Back to budget", "‹ 家計簿に戻る"],
  "📝 연간계획 메모": ["📝 Yearly plan notes", "📝 年間計画メモ"],
  "적는 대로 자동으로 저장돼요.": ["Recorded automatically as you type.", "入力すると自動で記録されます。"],
  "이전 해": ["Previous year", "前の年"],
  "다음 해": ["Next year", "次の年"],
  "올해 목표": ["Goal for this year", "今年の目標"],
  "예: 1년에 600만 원 모으기, 보험 점검하기": ["e.g. Save $4,000 this year, review insurance", "例: 1年で60万円貯める、保険を見直す"],
  "{y} 계획": ["{y} plan", "{y}の計画"],
  "{y} 목표": ["{y} goal", "{y}の目標"],
  "이 달의 계획 ({home})": ["Plan for this month ({home})", "今月の計画({home})"],
  "저장했어요.": ["Recorded.", "記録しました。"],
  "저장하지 못했어요. 폰의 저장 공간을 확인해 주세요.": ["Could not record it. Please check your phone's storage.", "記録できませんでした。端末の空き容量を確認してください。"],
  "💡 참고: 매달 내는 세금": ["💡 For reference: taxes paid every month (Korea)", "💡 参考: 毎月納める税金(韓国)"],
  "월급의 소득세는 회사가 냅니다.": ["Your employer withholds and pays the income tax on your salary.", "給与の所得税は会社が納めます。"],
  "[사업] 직원 원천세 · 매월 10일": ["[Business] Employee withholding tax · 10th of every month", "[事業] 源泉税・毎月10日"],
  "기한이 주말·공휴일이면 다음 평일로 미뤄져요. 법이 바뀔 수 있으니 국세는": ["Deadlines on weekends or holidays move to the next weekday. Laws can change, so check national taxes at the", "期限が土日祝なら次の平日になります。法律は変わることがあるので、国税は"],
  "국세청": ["National Tax Service", "国税庁"],
  ", 지방세는": [", local taxes at", "、地方税は"],
  "위택스": ["Wetax", "Wetax"],
  "에서 꼭 확인하세요. (2026년 12월에 정리)": [". (Compiled December 2026)", "で必ず確認してください。(2026年12月作成)"],
  "💡 이 달에 내는 세금": ["💡 Taxes due this month", "💡 今月の税金"],

  "자동차세 연납(할인)": ["Annual car tax prepayment (discount)", "自動車税の一括前払い(割引)"], "등록면허세": ["Registration and license tax", "登録免許税"],
  "[사업] 부가세 확정": ["[Business] VAT final return", "[事業] 付加価値税の確定申告"], "연말정산 결과": ["Year-end tax settlement", "年末調整の結果"], "2월 월급 반영": ["Applied to Feb. pay", "2月の給与に反映"],
  "[사업] 사업장현황신고": ["[Business] Business status report", "[事業] 事業者現況申告"], "자동차세 연납": ["Annual car tax prepayment", "自動車税の一括前払い"], "[법인] 법인세": ["[Corporation] Corporate tax", "[法人] 法人税"],
  "[사업] 부가세 예정": ["[Business] VAT preliminary return", "[事業] 付加価値税の予定申告"], "[법인] 법인지방소득세": ["[Corporation] Local corporate income tax", "[法人] 法人地方所得税"],
  "종합소득세(부업 등)": ["Global income tax (side jobs, etc.)", "総合所得税(副業など)"], "31일까지": ["by the 31st", "31日まで"], "자동차세 1기분": ["Car tax, 1st half", "自動車税 第1期"],
  "[사업] 성실신고 소득세": ["[Business] Income tax (verified filers)", "[事業] 誠実申告対象者の所得税"], "재산세(주택½·건물)": ["Property tax (home½, building)", "財産税(住宅½・建物)"],
  "주민세 개인분": ["Resident tax (individual)", "住民税(個人分)"], "[사업] 주민세 사업소분": ["[Business] Resident tax (business site)", "[事業] 住民税(事業所)"], "재산세(주택½·토지)": ["Property tax (home½, land)", "財産税(住宅½・土地)"],
  "[사업] 소득세 중간예납": ["[Business] Interim income tax payment", "[事業] 所得税の中間納付"], "자동차세 2기분": ["Car tax, 2nd half", "自動車税 第2期"], "종부세(대상자만)": ["Comprehensive real estate tax (if applicable)", "総合不動産税(対象者)"],
  "16~31일": ["16th–31st", "16〜31日"], "16~30일": ["16th–30th", "16〜30日"], "1~15일": ["1st–15th", "1〜15日"], "25일": ["25th", "25日"], "10일": ["10th", "10日"], "30일": ["30th", "30日"], "31일": ["31st", "31日"],

  "자동차세 연납, 등록면허세, 새해 예산 짜기": ["car tax, license tax, new-year budget", "自動車税、登録免許税、新年の予算"],
  "설 명절 비용, 연말정산 확인, 새 학기 준비": ["Lunar New Year costs, year-end settlement, school prep", "旧正月の費用、年末調整、新学期の準備"],
  "새 학기 교육비, 보험 점검": ["school fees, insurance review", "新学期の教育費、保険の見直し"],
  "봄맞이 집 정리, 옷·생활용품": ["spring cleaning, clothes and supplies", "春の片付け、衣類・日用品"],
  "어린이날·어버이날, 종합소득세": ["Children's and Parents' Day, income tax", "こどもの日・父母の日、総合所得税"],
  "자동차세 1기분, 상반기 결산": ["car tax (1st half), half-year review", "自動車税(第1期)、上半期の決算"],
  "재산세 1차, 여름휴가 비용": ["property tax (1st), summer vacation costs", "財産税(1回目)、夏休みの費用"],
  "주민세, 여름 전기요금": ["resident tax, summer power bill", "住民税、夏の電気代"],
  "추석 명절 비용, 재산세 2차": ["Chuseok costs, property tax (2nd)", "秋夕の費用、財産税(2回目)"],
  "겨울옷·난방 준비, 건강검진": ["winter clothes, heating, health check", "冬服・暖房の準備、健康診断"],
  "김장 비용, 난방비": ["kimchi-making costs, heating bill", "キムチ漬け(キムジャン)の費用、暖房費"],
  "자동차세 2기분, 종합부동산세(대상자), 연말 결산": ["car tax (2nd half), real estate tax (if due), year-end review", "自動車税(第2期)、総合不動産税(対象者)、年末の決算"],

  // 여행계획 메모
  "여행계획 메모": ["Travel plan notes", "旅行計画メモ"],
  "✈️ 여행계획 메모": ["✈️ Travel plan notes", "✈️ 旅行計画メモ"],
  "여행지와 예상 경비를 적어 두세요.": ["Write down destinations and expected costs.", "行き先と予想費用を記録します。"],
  "여행지": ["Destination", "行き先"],
  "예: 제주도, 오사카": ["e.g. Jeju, Osaka", "例: 済州島、大阪"],
  "가는 날": ["Departure date", "出発日"],
  "오는 날": ["Return date", "帰着日"],
  "예상 여행 경비": ["Estimated travel costs", "予想旅行費用"],
  "예상 경비 합계": ["Estimated total", "予想費用の合計"],
  "여행 메모": ["Travel notes", "旅行メモ"],
  "예: 항공편 시간, 숙소 주소, 준비물, 가고 싶은 곳": ["e.g. flight times, address, packing, places to visit", "例: 便の時間、宿の住所、持ち物、行きたい場所"],
  "여행계획 저장": ["Record trip", "旅行計画を記録"],
  "🧳 저장한 여행": ["🧳 Recorded trips", "🧳 記録した旅行"],
  "항공권": ["Flights", "航空券"], "숙박비": ["Lodging", "宿泊費"], "렌트": ["Car rental", "レンタカー"], "교통비": ["Transportation", "交通費"],
  "관광·입장료": ["Sightseeing & tickets", "観光・入場料"], "여행자보험": ["Travel insurance", "旅行保険"],
  "{name} 통화": ["{name} currency", "{name}の通貨"],
  "{name} 금액": ["{name} amount", "{name}の金額"],
  "원": ["KRW", "ウォン"], "달러": ["USD", "ドル"], "엔": ["JPY", "円"],
  "{n}박 {d}일": ["{n} nights, {d} days", "{n}泊{d}日"],
  "당일치기": ["Day trip", "日帰り"],
  "환율 {date} 기준으로 원화 계산 (참고용)": ["Converted at the {date} rate (for reference)", "{date}のレートで換算(参考)"],
  "환율을 아직 받지 못해 달러·엔 금액은 합계에서 빠졌어요.": ["No exchange rate yet, so USD/JPY amounts are not in the total.", "為替レート未取得のため、ドル・円は合計に含まれていません。"],
  "{n}. 비어 있음": ["{n}. Empty", "{n}. 空き"],
  "{n} / {max}곳": ["{n} / {max} trips", "{n} / {max}件"],
  "여행은 {max}곳까지 저장할 수 있어요. 지난 여행을 삭제해 주세요.": ["You can save up to {max} trips. Delete an old one.", "旅行は{max}件まで保存できます。古い旅行を削除してください。"],
  "저장했어요. 아래 '저장한 여행'에서 볼 수 있어요.": ["Recorded. See it under \"Recorded trips\" below.", "記録しました。下の「記録した旅行」で確認できます。"],
  "\"{name}\" 여행계획을 삭제할까요?": ["Delete the trip \"{name}\"?", "旅行計画「{name}」を削除しますか?"],
};

function tr(ko, vars = {}) {
  const text = LANG === "ko" ? ko : DICT[ko]?.[LANG === "en" ? 0 : 1] ?? ko;
  return text.replace(/\{(\w+)\}/g, (m, key) => vars[key] ?? m);
}

// 요일 (일요일부터)
const WEEKDAYS = { ko: "일월화수목금토".split(""), en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], ja: "日月火水木金土".split("") }[LANG];

const EN_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthName = (m) => (LANG === "en" ? EN_MONTHS[m] : m + 1 + (LANG === "ja" ? "月" : "월")); // m: 0 = 1월
const yearName = (y) => (LANG === "en" ? String(y) : y + (LANG === "ja" ? "年" : "년"));

// ----- 금액 -----
const fromWon = (n) => (CUR === "USD" ? n / fx.krw : CUR === "JPY" ? (n / fx.krw) * fx.jpy : n);
const toBaseWon = (n) => Math.round(CUR === "USD" ? n * fx.krw : CUR === "JPY" ? (n / fx.jpy) * fx.krw : n);
const digitsOf = () => (CUR === "USD" ? 2 : 0);

// 고른 통화의 숫자만 (단위 없이)
const rounded = (value) => Number(value.toFixed(digitsOf())) || 0; // 보이는 자릿수까지 ("-0" 방지)
const amountNumber = (value) => rounded(value).toLocaleString("ko-KR", { minimumFractionDigits: digitsOf(), maximumFractionDigits: digitsOf() });

// 이미 고른 통화로 된 숫자에 단위 붙이기
function format(value) {
  value = rounded(value);
  if (CUR === "KRW") return LANG === "ko" ? amountNumber(value) + "원" : (value < 0 ? "-₩" : "₩") + amountNumber(Math.abs(value));
  return (value < 0 ? "-" : "") + (CUR === "USD" ? "$" : "¥") + amountNumber(Math.abs(value));
}
const won = (n) => format(fromWon(n)); // 저장된 원화 금액을 화면에 표시
// 그 통화로 직접 적은 내역은 적은 금액 그대로
const itemMoney = (it) => (it.orig?.currency === CUR ? format(it.orig.amount) : won(it.amount));

// 합계에 더할 값(원). 화면에 보이는 금액을 원으로 되돌린 것이라, 합계가 보이는 줄의 합과 같아짐.
// (환율이 바뀌거나 반올림돼도 어긋나지 않음. 저장된 내역은 바꾸지 않음)
const worth = (it) => {
  if (CUR === "KRW") return it.amount;
  const shown = rounded(it.orig?.currency === CUR ? it.orig.amount : fromWon(it.amount));
  return CUR === "USD" ? shown * fx.krw : (shown / fx.jpy) * fx.krw;
};

// 금액 칸: 고른 통화로 적고, 원화로 저장
function readAmount(input) {
  const kept = input.dataset.kept && JSON.parse(input.dataset.kept);
  // 수정할 때 금액을 안 건드렸으면 처음 저장한 값을 그대로 둠
  if (kept && kept.value === input.value) return { amount: kept.won, orig: kept.orig };
  const value = Number(input.value);
  return { amount: toBaseWon(value), orig: CUR === "KRW" ? undefined : { currency: CUR, amount: value } };
}

function fillAmount(input, it) {
  input.value = it.orig?.currency === CUR ? it.orig.amount : CUR === "KRW" ? it.amount : Number(fromWon(it.amount).toFixed(digitsOf()));
  input.dataset.kept = JSON.stringify({ value: input.value, won: it.amount, orig: it.orig });
}

// ----- 화면 글자 번역 (처음 한 번) -----
(function setupPage() {
  document.documentElement.lang = LANG;
  if (LANG !== "ko") {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.nodeValue.trim();
      if (DICT[text]) node.nodeValue = node.nodeValue.replace(text, tr(text));
    }
    for (const attr of ["placeholder", "aria-label"]) {
      for (const el of document.querySelectorAll(`[${attr}]`)) el.setAttribute(attr, tr(el.getAttribute(attr)));
    }
    document.title = tr(document.title);
    document.querySelectorAll(".weekdays span").forEach((el, i) => (el.textContent = WEEKDAYS[i]));
  }

  // 금액 칸에 통화 표시
  for (const id of ["amount", "fixed-amount", "income-amount"]) {
    const input = document.getElementById(id);
    if (!input) continue;
    if (CUR !== "KRW") input.placeholder = `${tr("금액")} (${CUR === "USD" ? "$" : "¥"})`;
    if (CUR === "USD") {
      input.min = input.step = "0.01";
      input.inputMode = "decimal";
    }
    input.form.addEventListener("reset", () => delete input.dataset.kept);
  }

  // 버전 고르기
  const bar = document.createElement("div");
  bar.className = "lang no-print";
  for (const [code, name] of [["ko", "한국어"], ["ja", "日本語"], ["en", "English"]]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.className = code === LANG ? "on" : "";
    button.addEventListener("click", () => {
      localStorage.setItem(LANG_KEY, code);
      location.reload(); // 화면 전체를 새 버전으로 다시 그림
    });
    bar.append(button);
  }
  const note = document.createElement("p");
  note.id = "fx-note";
  note.className = "note no-print";
  document.querySelector(".app").prepend(bar, note);
  showRate();

  // 맨 아래: 만든이와 문의
  const footer = document.createElement("footer");
  footer.className = "maker no-print";
  for (const [title, service, url] of [["만든이", "동산월드", INSTAGRAM_URL], ["문의", "카카오톡 플러스 친구", KAKAO_URL]]) {
    const line = document.createElement("p");
    const link = document.createElement(url ? "a" : "span");
    link.textContent = tr(service);
    if (url) Object.assign(link, { href: url, target: "_blank", rel: "noopener" });
    line.append(`${tr(title)} · `, link);
    footer.append(line);
  }
  document.querySelector(".app").append(footer);
})();

// 맨 위에 그날의 기준 환율을 보여줌 (English: 달러, 日本語: 엔. 한국어에는 안 보임)
function showRate() {
  if (LANG === "ko") return;
  const money = (n) => n.toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  document.getElementById("fx-note").textContent = !fx ? tr("환율을 받는 중이에요. 인터넷 연결을 확인해 주세요.")
    : tr("기준 환율 ({date}): 1달러 = {usd}원 · 100엔 = {jpy}원", { date: fx.date, usd: money(fx.krw), jpy: money((fx.krw / fx.jpy) * 100) });
}

// 환율 새로 받기 (가계부 내용은 보내지 않음). 앱을 켤 때, 그리고 켜 둔 채 날짜가 바뀌면 다시 받음
let fxFetchedOn = "";
function refreshRate() {
  const day = new Date().toDateString();
  if (fxFetchedOn === day) return;
  fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=KRW,JPY", { cache: "no-store" })
    .then((res) => res.json())
    .then((data) => {
      const next = { date: data.date, krw: data.rates.KRW, jpy: data.rates.JPY };
      if (!(next.krw > 0 && next.jpy > 0)) return;
      fxFetchedOn = day;
      const first = !fx;
      localStorage.setItem(FX_KEY, JSON.stringify(next));
      if (first && LANG !== "ko") return location.reload(); // 처음이면 통화를 바꿔 다시 그림
      fx = next;
      showRate();
      // 새 환율로 화면의 금액과 합계를 다시 계산
      if (typeof render === "function") render();
      if (typeof renderList === "function") {
        renderTotal();
        renderList();
      }
    })
    .catch(() => {}); // 인터넷이 없으면 마지막으로 받은 환율 사용
}
refreshRate();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) refreshRate();
});
