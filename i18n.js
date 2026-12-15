// 세 가지 버전: 원화(한국어) · 엔화(日本語) · 달러(English)
// 저장은 항상 원화이고, 화면의 글자와 금액만 고른 버전으로 바꿔 보여줍니다.
// 화면에 쓰는 한국어 문장이 그대로 번역표의 열쇠입니다. 직접 적은 내용은 번역하지 않습니다.
// 업데이트 번호(화면에는 안 보임, 새 버전 확인용). 고칠 때마다 sw.js의 CACHE 번호와 함께 올림
const APP_VERSION = 130;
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
  "가계부": ["Budget", "家計簿"],
  "제목 수정": ["Edit title", "タイトル編集"],
  "제목": ["Title", "タイトル"],
  "글씨 크기": ["Text size", "文字の大きさ"],
  "저장": ["Record", "記録"],
  "이전 달": ["Previous month", "前の月"],
  "다음 달": ["Next month", "次の月"],
  "연도": ["Year", "年"],
  "월 선택": ["Month", "月"],
  "오늘": ["Today", "今日"],
  "📝 연간계획": ["📝 Yearly plan", "📝 年間計画"],
  "✈️ 여행계획": ["✈️ Travel plan", "✈️ 旅行計画"],
  "월 수입": ["Monthly income", "今月の収入"],
  "월 잔액": ["Monthly balance", "今月の残高"],
  "월 고정지출": ["Monthly fixed expenses", "今月の固定支出"],
  "월 변동지출": ["Monthly variable expenses", "今月の変動支出"],
  "수입 합계": ["Total income", "収入合計"],
  "지출 합계": ["Total expenses", "支出合計"],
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
  "📊 연간 그래프": ["📊 Yearly chart", "📊 年間グラフ"],
  "수입": ["Income", "収入"],
  "지출 (고정 + 변동)": ["Expenses (fixed + variable)", "支出(固定+変動)"],
  "합계 (수입 − 지출) · 단위: 원 · 옆으로 밀어 보세요": [`Total (income − expenses) · Unit: ${CUR === "KRW" ? "₩" : "$"} · Swipe sideways`, `合計(収入−支出)・単位: ${CUR === "KRW" ? "ウォン" : "円"}・横にスクロール`],
  "💾 저장 (백업)": ["💾 Backup", "💾 バックアップ"],
  "파일로 저장하기": ["Export to a file", "ファイルに書き出す"],
  "저장한 파일 불러오기": ["Load a backup file", "バックアップファイルを読み込む"],
  "🖨️ 이번 달 인쇄하기": ["🖨️ Print this month", "🖨️ 今月を印刷"],
  "입력한 내용은 각자의 폰(기기)에 자동으로 저장돼요. 인터넷 사용 기록(사이트 데이터)을 지우면 함께 사라지니 가끔 파일로 저장해 두세요. 아이폰은 '홈 화면에 추가'해서 써야 기록이 오래 남아요.": ["Entries are recorded automatically on your own phone or computer. Clearing browsing data (site data) erases them, so export a backup file now and then. On iPhone, use \"Add to Home Screen\" so your records are kept.", "入力内容は、それぞれのスマホ(端末)に自動で記録されます。閲覧データ(サイトデータ)を消すと一緒に消えるので、ときどきファイルに書き出してください。iPhoneは「ホーム画面に追加」して使うと記録が長く残ります。"],

  // 화면에서 만들어지는 문장
  "오늘은 {y} {d}": ["Today is {d}, {y}", "今日は{y}{d}"],
  "{m} 수입 합계": ["{m} income", "{m}の収入合計"],
  "{m} 지출 합계": ["{m} expenses", "{m}の支出合計"],
  "{m}까지 모은 잔액 {a}": ["Balance saved through {m}: {a}", "{m}までの累計残高 {a}"],
  "📌 {m} 고정지출": ["📌 {m} fixed expenses", "📌 {m}の固定支出"],
  "🛒 {m} 변동지출": ["🛒 {m} variable expenses", "🛒 {m}の変動支出"],
  "{d} 합계 ": ["{d} total ", "{d}の合計 "],
  "수정": ["Edit", "編集"],
  "이 파일의 내역 {a}건, 고정지출 {b}건, 연간계획 메모를 지금 내용에 더해요.\n지금 내용은 지워지지 않아요. 더할까요?": ["This file adds {a} records, {b} fixed expenses and yearly plan notes to what you have now.\nNothing you have now is deleted. Add them?", "このファイルの記録{a}件、固定支出{b}件、年間計画メモを今の内容に追加します。\n今の内容は消えません。追加しますか？"],
  "더했어요.": ["Added.", "追加しました。"],
  "이미 모두 들어 있어요.": ["Everything is already in.", "すべて入っています。"],
  "삭제": ["Delete", "削除"],
  "수정 완료": ["Finish editing", "修正を完了"],
  "매월": ["Monthly", "毎月"],
  "시작 전": ["Not started", "開始前"],
  "\n{m}에 기록한 금액도 함께 지워져요. (지난 달 기록은 남아요)": ["\nThe amount recorded in {m} is removed too. (Earlier months are kept.)", "\n{m}に記録した金額も削除されます。(過去の月は残ります)"],
  "고정지출 \"{name}\"을(를) 삭제할까요?": ["Delete the fixed expense \"{name}\"?", "固定支出「{name}」を削除しますか?"],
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
  "내역 {a}건, 고정지출 {b}건을 파일로 저장했어요. '다운로드' 폴더를 확인하세요.": ["Exported to a file (entries: {a}, fixed expenses: {b}). Check your Downloads folder.", "内容{a}件、固定支出{b}件をファイルに書き出しました。「ダウンロード」フォルダを確認してください。"],
  "백업 파일에는 내역 {a}건, 고정지출 {b}건이 있어요.\n지금 내용(내역 {c}건)은 지워지고 파일 내용으로 바뀝니다. 불러올까요?": ["The file contains — entries: {a}, fixed expenses: {b}.\nYour current data (entries: {c}) will be replaced. Load it?", "ファイルには内容{a}件、固定支出{b}件があります。\n現在のデータ({c}件)は置き換えられます。読み込みますか?"],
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

  // 설치·주소 보내기
  "앱 다운받기": ["Get the app", "アプリを入手"],
  "폰에 앱 설치하기": ["Install on your phone", "スマホにアプリを入れる"],
  "다른 사람에게 주소 보내기": ["Share the app link", "アプリのリンクを送る"],
  "설치했어요. 홈 화면의 '가계부'를 눌러 열어 주세요.": ["Installed. Open it from your home screen.", "インストールしました。ホーム画面から開いてください。"],
  "앱 안의 브라우저에서는 설치할 수 없어요. 오른쪽 위 메뉴에서 '다른 브라우저로 열기'를 누른 뒤 다시 눌러 주세요.": ["You can't install from inside another app. Use the menu to open this page in your browser, then tap the button again.", "他のアプリ内のブラウザではインストールできません。メニューから「ブラウザで開く」を選んで、もう一度押してください。"],
  "🍎 아이폰은 아래 순서로 직접 추가해요.\n1. Safari(나침반 모양)로 이 페이지를 열어요.\n2. 화면 아래 ⋯ 버튼을 누르고 '공유'를 눌러요. 공유 버튼(네모에 ↑)이 바로 보이면 그것을 눌러요.\n3. 목록을 위로 밀어 '홈 화면에 추가'를 눌러요. 안 보이면 '더 보기'를 눌러요.\n4. 오른쪽 위 '추가'를 누르면 끝!\n※ 홈 화면 앱은 Safari와 기록이 따로 저장돼요. 설치한 뒤에 적어 주세요.": ["🍎 On iPhone, add it yourself:\n1. Open this page in Safari (compass icon).\n2. Tap the ⋯ button at the bottom, then \"Share\". If you see the Share button (square with ↑), tap that.\n3. Scroll the list and tap \"Add to Home Screen\". If it is missing, tap \"More\".\n4. Tap \"Add\" at the top right. Done!\n※ The home screen app keeps its records separately from Safari. Start writing after you install.", "🍎 iPhoneは次の順で追加します。\n1. Safari(コンパスのアイコン)でこのページを開きます。\n2. 画面下の ⋯ を押して「共有」を押します。共有ボタン(四角と↑)が見えていればそれを押します。\n3. 一覧をスクロールして「ホーム画面に追加」を押します。見つからなければ「もっと見る」を押します。\n4. 右上の「追加」を押せば完了です。\n※ ホーム画面のアプリはSafariとは別に記録を保存します。インストールしてから入力してください。"],
  "안드로이드: 크롬 오른쪽 위 ⋮ 메뉴에서 '앱 설치' 또는 '홈 화면에 추가'를 눌러 주세요. 이미 설치했다면 홈 화면에서 열면 돼요.": ["Android: in Chrome, open the ⋮ menu and tap \"Install app\" or \"Add to Home screen\". If it is already installed, open it from your home screen.", "Android: Chrome右上の⋮メニューから「アプリをインストール」か「ホーム画面に追加」を選んでください。インストール済みならホーム画面から開けます。"],
  "컴퓨터에서 보고 있어요. 폰의 인터넷에서 {url} 주소를 연 뒤 이 버튼을 눌러 주세요.": ["You are on a computer. Open {url} in your phone's browser, then tap this button.", "パソコンで表示中です。スマホのブラウザで {url} を開いてから、このボタンを押してください。"],
  "주소를 복사했어요. 카카오톡이나 문자에 붙여넣어 보내세요. {url}": ["Link copied. Paste it into a message and send it. {url}", "リンクをコピーしました。メッセージに貼り付けて送ってください。{url}"],
  "이 주소를 보내 주세요: {url}": ["Send this link: {url}", "このリンクを送ってください: {url}"],

  "카카오톡 안에서는 앱을 설치할 수 없어요.": ["You can't install the app inside KakaoTalk.", "カカオトークの中ではアプリをインストールできません。"],
  "🌐 인터넷(크롬·Safari)에서 열기": ["🌐 Open in your browser (Chrome/Safari)", "🌐 ブラウザ(Chrome・Safari)で開く"],
  "삼성 인터넷: 아래 ≡ 메뉴에서 '현재 페이지 추가' → '홈 화면'을 눌러 주세요.": ["Samsung Internet: open the ≡ menu, tap \"Add page to\", then \"Home screen\".", "Samsung Internet: ≡メニューの「現在のページを追加」から「ホーム画面」を選んでください。"],

  "이 분류는 매달 반복되지 않고, 고른 날짜에 한 번만 기록돼요.": ["This category doesn't repeat monthly. It is recorded once on the chosen date.", "この分類は毎月繰り返さず、選んだ日に一度だけ記録します。"],

  "블루투스 프린터는 폰이나 컴퓨터에 먼저 연결한 뒤 인쇄 창에서 고르세요. 안 보이면 'PDF로 저장'해서 프린터 앱으로 여세요. (아이폰 인쇄 창에는 AirPrint 프린터만 나와요.)": ["For a Bluetooth printer, connect it to your phone or computer first, then pick it in the print window. If it is not listed, choose \"Save as PDF\" and open the file in your printer's app. (The iPhone print window lists AirPrint printers only.)", "Bluetoothプリンターは、先にスマホやパソコンに接続してから印刷画面で選んでください。表示されない場合は「PDFで保存」してプリンターのアプリで開いてください。(iPhoneの印刷画面にはAirPrint対応プリンターだけが表示されます。)"],

  // 업데이트
  "업데이트 확인": ["Check for update", "アップデートを確認"],
  "⬆️ 새 버전으로 업데이트": ["⬆️ Update to the new version", "⬆️ 新しい版に更新"],
  "적어 둔 기록은 그대로 남아요.": ["Your records stay as they are.", "記録した内容はそのまま残ります。"],
  "확인하는 중이에요…": ["Checking…", "確認しています…"],
  "지금 가장 새 버전이에요.": ["You have the latest version.", "最新の版です。"],
  "확인하지 못했어요. 인터넷 연결을 확인해 주세요.": ["Could not check. Please check your internet connection.", "確認できませんでした。インターネット接続を確認してください。"],

  '"{name}" {a} 내역을 삭제할까요?': ['Delete the "{name}" entry of {a}?', "「{name}」{a} の記録を削除しますか？"],


  // 카드 문자에서 가게 이름을 못 찾았을 때 붙는 이름
  "카드 결제": ["Card payment", "カード決済"],

  // 공휴일
  "임시공휴일": ["Temporary holiday", "臨時休日"], "선거일": ["Election Day", "選挙日"], "대통령 선거일": ["Presidential Election Day", "大統領選挙日"],
  "지방선거일": ["Local Election Day", "地方選挙日"], "어린이날·부처님 오신 날": ["Children's Day & Buddha's Birthday", "こどもの日・釈迦誕生日"],
  "신정": ["New Year's Day", "元日"], "설날": ["Lunar New Year", "旧正月"], "설 연휴": ["Lunar New Year holiday", "旧正月連休"],
  "설날 대체공휴일": ["Lunar New Year (substitute)", "旧正月の振替休日"], "3·1절": ["Independence Movement Day", "三一節(独立運動記念日)"], "3·1절 대체공휴일": ["Independence Movement Day (substitute)", "三一節の振替休日"],
  "노동절": ["Labor Day", "メーデー"], "노동절 대체공휴일": ["Labor Day (substitute)", "メーデーの振替休日"], "어린이날": ["Children's Day", "こどもの日"],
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
  "메모 적기": ["Write a note", "メモを書く"],
  "계획 항목": ["Plan item", "計画の項目"],
  "완료한 이 항목을 삭제할까요? 되돌릴 수 없어요.": ["Delete this completed item? This cannot be undone.", "この完了した項目を削除しますか？元に戻せません。"],
  "{y}의 완료한 항목 {n}개를 모두 삭제할까요? 되돌릴 수 없어요.": ["Delete all {n} completed items of {y}? This cannot be undone.", "{y}の完了した項目{n}件をすべて削除しますか？元に戻せません。"],
  "완료한 항목이 없어요.": ["There are no completed items.", "完了した項目はありません。"],
  "🗑 완료한 항목 모두 삭제": ["🗑 Delete all completed items", "🗑 完了した項目をすべて削除"],
  "▶ 실행": ["▶ Do it", "▶ 実行"],
  "✅ 완료": ["✅ Done", "✅ 済み"],
  "📩 카드 문자 붙여넣기": ["📩 Paste card message", "📩 カードのメッセージを貼り付け"],
  "카드 문자 내용": ["Card message", "カードのメッセージ"],
  "여기를 길게 눌러 카드 문자를 붙여넣으세요": ["Long-press here and paste the card message", "ここを長押ししてカードのメッセージを貼り付け"],
  "문자 내용 기록하기": ["Record this message", "この内容を記録"],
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
  "1박 2일": ["1 night, 2 days", "1泊2日"],
  "환율 {date} 기준으로 원화 계산 (참고용)": ["Converted at the {date} rate (for reference)", "{date}のレートで換算(参考)"],
  "환율을 아직 받지 못해 달러·엔 금액은 합계에서 빠졌어요.": ["No exchange rate yet, so USD/JPY amounts are not in the total.", "為替レート未取得のため、ドル・円は合計に含まれていません。"],
  "{n}. 비어 있음": ["{n}. Empty", "{n}. 空き"],
  "{n}곳": ["{n} trips", "{n}件"],
  "➕ 추가 기록 ({n}번째부터)": ["➕ More trips (from #{n})", "➕ 追加の記録({n}件目から)"],
  "여행은 {max}곳까지 저장할 수 있어요. 지난 여행을 삭제해 주세요.": ["You can record up to {max} trips. Delete an old one.", "旅行は{max}件まで記録できます。古い旅行を削除してください。"],
  "저장했어요. 아래 '저장한 여행'에서 볼 수 있어요.": ["Recorded. See it under \"Recorded trips\" below.", "記録しました。下の「記録した旅行」で確認できます。"],
  "\"{name}\" 여행계획을 삭제할까요?": ["Delete the trip \"{name}\"?", "旅行計画「{name}」を削除しますか?"],

  // 앱 비밀번호 (lock.js)
  "🔒 앱 비밀번호": ["🔒 App password", "🔒 アプリのパスワード"],
  "🔒 앱 비밀번호를 설정할까요?": ["🔒 Set an app password?", "🔒 アプリのパスワードを設定しますか？"],
  "설정하면 가계부를 열 때 비밀번호를 물어봐요. 나중에 맨 아래 '앱 비밀번호'에서 바꿀 수 있어요.": ["You will be asked for it when you open the app. You can change this later with 'App password' at the bottom.", "設定すると、家計簿を開くときにパスワードを聞きます。あとで一番下の「アプリのパスワード」で変更できます。"],
  "설정하기": ["Set password", "設定する"],
  "비밀번호 없이 접속": ["Continue without a password", "パスワードなしで使う"],
  "🔒 비밀번호 만들기": ["🔒 Create a password", "🔒 パスワードを作る"],
  "비밀번호 (숫자 4~6자리)": ["Password (4–6 digits)", "パスワード（数字4～6桁）"],
  "비밀번호 한 번 더": ["Password again", "もう一度パスワード"],
  "복구 단어 (비밀번호를 잊었을 때 써요)": ["Recovery word (for a forgotten password)", "復旧ワード（パスワードを忘れたとき用）"],
  "예: 우리 강아지 이름": ["e.g. my dog's name", "例：犬の名前"],
  "비밀번호와 복구 단어를 둘 다 잊으면 잠금을 풀 수 없어요. 꼭 적어 두세요.": ["If you forget both the password and the recovery word, you cannot unlock. Please write them down.", "パスワードと復旧ワードを両方忘れると解除できません。必ずメモしてください。"],
  "숫자 4~6자리로 적어 주세요.": ["Enter 4–6 digits.", "数字4～6桁で入力してください。"],
  "두 비밀번호가 달라요.": ["The two passwords do not match.", "2つのパスワードが違います。"],
  "복구 단어를 두 글자 이상 적어 주세요.": ["Recovery word needs at least 2 characters.", "復旧ワードは2文字以上で入力してください。"],
  "저장하지 못했어요. 저장 공간을 확인해 주세요.": ["Could not save. Please check storage space.", "保存できませんでした。空き容量を確認してください。"],
  "🔒 비밀번호를 설정했어요.": ["🔒 Password set.", "🔒 パスワードを設定しました。"],
  "비밀번호": ["Password", "パスワード"],
  "확인": ["OK", "確認"],
  "잠시 후에 다시 해 주세요.": ["Please try again shortly.", "しばらくしてからお試しください。"],
  "여러 번 틀렸어요. 잠시 후에 다시 해 주세요.": ["Too many wrong tries. Please try again shortly.", "何度も間違えました。しばらくしてからお試しください。"],
  "비밀번호가 달라요.": ["Wrong password.", "パスワードが違います。"],
  "🔒 비밀번호를 입력하세요": ["🔒 Enter your password", "🔒 パスワードを入力してください"],
  "비밀번호를 잊었어요": ["Forgot password", "パスワードを忘れました"],
  "복구 단어": ["Recovery word", "復旧ワード"],
  "비밀번호를 만들 때 적은 복구 단어를 입력하세요. 기록은 지워지지 않아요.": ["Enter the recovery word you chose. Your records are not deleted.", "作成時の復旧ワードを入力してください。記録は消えません。"],
  "복구 단어가 달라요.": ["Wrong recovery word.", "復旧ワードが違います。"],
  "뒤로": ["Back", "戻る"],
  "지금 비밀번호를 입력하세요": ["Enter the current password", "今のパスワードを入力してください"],
  "비밀번호가 켜져 있어요.": ["Password is on.", "パスワードはオンです。"],
  "비밀번호 바꾸기": ["Change password", "パスワードを変更"],
  "비밀번호 끄기": ["Turn off password", "パスワードをオフ"],
  "닫기": ["Close", "閉じる"],
  "비밀번호를 껐어요.": ["Password turned off.", "パスワードをオフにしました。"],
};

// 日本語·English 버전은 번역이 아니라 그 나라 기준의 세금 정보를 보여줌 (한국어는 아래 TAXES·HOME 그대로)
// 일반적인 기한이며 지역·사업 형태에 따라 다를 수 있음. 2026년 12월에 정리.
const LOCAL = {
  ja: {
    taxes: [
      ["住民税(第4期) · 31日", "[事業] 源泉所得税(納期の特例) · 20日", "[事業] 法定調書・給与支払報告書 · 31日"],
      ["確定申告の受付開始 · 16日ごろ", "固定資産税(第4期) · 月末"],
      ["所得税の確定申告 · 15日", "贈与税の申告 · 15日", "[事業] 消費税(個人事業者) · 31日"],
      ["固定資産税(第1期) · 月末"],
      ["自動車税・軽自動車税 · 31日", "[法人] 法人税(3月決算) · 31日"],
      ["住民税(第1期) · 30日"],
      ["所得税の予定納税(第1期) · 31日", "固定資産税(第2期) · 月末", "[事業] 源泉所得税(納期の特例) · 10日"],
      ["住民税(第2期) · 31日", "[事業] 個人事業税(第1期) · 31日"],
      [],
      ["住民税(第3期) · 31日"],
      ["所得税の予定納税(第2期) · 30日", "[事業] 個人事業税(第2期) · 30日"],
      ["年末調整 · 勤務先へ提出", "ふるさと納税(今年分) · 31日まで", "固定資産税(第3期) · 月末"],
    ],
    home: [
      "お正月の出費、新年の予算づくり", "確定申告の書類そろえ、新年度の準備", "確定申告、卒業・入学の費用",
      "新生活の費用、保険の見直し", "ゴールデンウィークの旅費、自動車税", "住民税の通知の確認、梅雨の備え",
      "夏のボーナスの使い道、夏休みの費用", "お盆の帰省費、夏の電気代", "敬老の日、秋の衣替え",
      "冬支度、健康診断", "年末調整の書類、七五三", "年末の出費、おせち、ふるさと納税",
    ],
    title: "💡 参考: 毎月の税金(日本)",
    lines: ["給与の所得税は会社が源泉徴収して納めます。", "[事業] 源泉所得税 · 翌月10日"],
    note: ["期限が土日祝なら次の平日になります。市区町村により納期が違うことがあるので、国税は", ["国税庁", "https://www.nta.go.jp"], "、地方税は", ["eLTAX", "https://www.eltax.lta.go.jp"], "とお住まいの自治体で確認してください。(2026年12月作成)"],
    travel: {
      title: "💡 旅行の税金(日本)",
      lines: ["国際観光旅客税: 日本から出国のたびに1人3,000円(2026年7月から)。通常は航空券代などに含まれます。", "帰国時の免税範囲: 海外で買った品物は合計20万円まで(お酒・たばこは数量の上限あり)。"],
      link: ["詳しくは税関のサイトで確認", "https://www.customs.go.jp"],
    },
  },
  en: {
    taxes: [
      ["Estimated tax (4th payment) · 15th", "W-2 and 1099 forms issued · 31st", "[Business] Payroll tax return (Form 941) · 31st"],
      ["Gather documents for your tax return · all month"],
      ["[Business] Partnership and S corporation returns · 15th"],
      ["Individual tax return (Form 1040) · 15th", "Estimated tax (1st payment) · 15th", "IRA and HSA contributions for last year · 15th", "[Business] Corporate return (calendar year) · 15th", "[Business] Payroll tax return (Form 941) · 30th"],
      ["Check your property tax bill · varies by county"],
      ["Estimated tax (2nd payment) · 15th"],
      ["[Business] Payroll tax return (Form 941) · 31st"],
      ["Check your paycheck withholding · anytime"],
      ["Estimated tax (3rd payment) · 15th", "[Business] Extended partnership and S corp returns · 15th"],
      ["Extended individual tax return · 15th", "[Business] Payroll tax return (Form 941) · 31st"],
      ["Year-end tax planning · all month"],
      ["401(k) contributions and charitable gifts · by 31st", "[Business] Corporate estimated tax · 15th"],
    ],
    home: [
      "new-year budget, holiday bills", "tax documents, Valentine's Day", "tax return, spring break",
      "tax payment, spring cleaning", "Mother's Day, Memorial Day trips", "Father's Day, summer plans",
      "Independence Day, summer vacation", "back-to-school costs, summer power bill", "Labor Day, fall activities",
      "Halloween, heating check", "Thanksgiving, holiday shopping", "holiday gifts, year-end review",
    ],
    title: "💡 For reference: taxes paid through the year (US)",
    lines: ["Employers withhold federal income tax from your paycheck.", "[Business] Payroll tax deposits · monthly or semiweekly"],
    note: ["Deadlines on weekends or holidays move to the next business day. State and local taxes differ, so check the ", ["IRS", "https://www.irs.gov"], " and ", ["your state tax agency", "https://www.irs.gov/businesses/small-businesses-self-employed/state-government-websites"], ". (Compiled December 2026)"],
    travel: {
      title: "💡 Travel taxes (US)",
      lines: ["Taxes and fees on international flights are usually included in the ticket price.", "Returning US residents can usually bring back up to $800 of goods duty-free (conditions vary)."],
      link: ["Check details with US Customs (CBP)", "https://www.cbp.gov/travel"],
    },
  },
};

function tr(ko, vars = {}) {
  const text = LANG === "ko" ? ko : DICT[ko]?.[LANG === "en" ? 0 : 1] ?? ko;
  return text.replace(/\{(\w+)\}/g, (m, key) => vars[key] ?? m);
}

// 요일 (일요일부터)
const WEEKDAYS = { ko: "일월화수목금토".split(""), en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], ja: "日月火水木金土".split("") }[LANG];

// 달력 칸은 좁아서 영어·일본어 공휴일은 짧은 이름을 씀 (전체 이름은 날짜를 누르면 보임)
const CELL_NAMES = {
  en: { "신정": "New Year", "설 연휴": "Holiday", "설날": "Seollal", "대체휴일": "Day off", "임시공휴일": "Holiday", "선거일": "Election", "3·1절": "Mar. 1", "노동절": "Labor",
    "어린이날": "Kids", "부처님": "Buddha", "현충일": "Memorial", "제헌절": "Const.", "광복절": "Liberty", "추석": "Chuseok", "추석연휴": "Holiday", "개천절": "Nation", "한글날": "Hangeul", "성탄절": "Xmas" },
  ja: { "설 연휴": "連休", "설날": "旧正月", "대체휴일": "振休", "임시공휴일": "臨休", "3·1절": "三一節", "어린이날": "こども", "추석연휴": "連休", "한글날": "ハングル", "성탄절": "聖誕祭" },
};
const cellName = (ko) => CELL_NAMES[LANG]?.[ko] ?? tr(ko);
// 저장된 내용 가운데 앱이 붙여 준 이름만 번역 (직접 적은 내용은 그대로)
const shownMemo = (memo) => (memo === "카드 결제" ? tr(memo) : memo);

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
    for (const attr of ["placeholder", "aria-label", "title"]) {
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
  const pick = document.createElement("select");
  pick.setAttribute("aria-label", "언어 Language 言語");
  for (const [code, name] of [["ko", "한국어"], ["ja", "日本語"], ["en", "English"]]) {
    pick.append(new Option(`🌐 ${name}`, code, code === LANG, code === LANG));
  }
  pick.addEventListener("change", () => {
    localStorage.setItem(LANG_KEY, pick.value);
    location.reload(); // 화면 전체를 새 버전으로 다시 그림
  });
  bar.append(pick);
  const note = document.createElement("p");
  note.id = "fx-note";
  note.className = "note no-print";
  // 설치·보내기 아이콘은 언어 버튼 줄의 오른쪽 끝에
  for (const icon of document.querySelectorAll(".top-icon")) {
    icon.title = icon.getAttribute("aria-label");
    bar.append(icon);
  }
  (document.querySelector(".top") || document.querySelector(".app")).prepend(bar, note);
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
  footer.append(updateBox());
  document.querySelector(".app").append(footer);
})();

// ----- 업데이트 -----
// 인터넷에 올라간 sw.js의 번호를 읽음 (check= 가 붙은 요청은 저장해 둔 파일을 쓰지 않음)
async function latestVersion() {
  const res = await fetch(`sw.js?check=${Date.now()}`, { cache: "no-store" });
  const found = res.ok && (await res.text()).match(/gagyebu-v(\d+)/);
  if (!found) throw new Error("번호를 못 읽음");
  return Number(found[1]);
}

// 새 버전 받기: 저장해 둔 앱 파일만 지우고 다시 엶. 적어 둔 기록(localStorage)은 건드리지 않음
async function updateApp() {
  const keys = window.caches ? await caches.keys() : [];
  await Promise.all(keys.filter((k) => /^gagyebu-v\d+$/.test(k)).map((k) => caches.delete(k)));
  const reg = await navigator.serviceWorker?.getRegistration();
  await reg?.update().catch(() => {});
  location.reload();
}

// 맨 아래의 업데이트 번호와 버튼. 새 번호가 있으면 버튼이 눈에 띄게 바뀜
function updateBox() {
  const box = document.createElement("div");
  box.className = "update";
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = tr("업데이트 확인");
  const msg = document.createElement("p");
  msg.setAttribute("role", "status");
  let newer = 0;
  const found = (n) => {
    newer = n;
    button.textContent = tr("⬆️ 새 버전으로 업데이트");
    button.classList.add("new");
    msg.textContent = tr("적어 둔 기록은 그대로 남아요.");
  };
  button.addEventListener("click", async () => {
    if (newer) return updateApp();
    msg.textContent = tr("확인하는 중이에요…");
    try {
      const n = await latestVersion();
      if (n > APP_VERSION) found(n);
      else msg.textContent = tr("지금 가장 새 버전이에요.");
    } catch {
      msg.textContent = tr("확인하지 못했어요. 인터넷 연결을 확인해 주세요.");
    }
  });
  // 앱을 열거나 다시 돌아왔을 때 새 버전이 있으면 저절로 반영. 적던 중이면 버튼으로만 알려 줌
  const busy = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) ||
    [...document.querySelectorAll("input[type=number], #title-input, #income-memo, #trip-place")].some((i) => i.value && i.offsetParent) ||
    document.getElementById("cat-form")?.hidden === false;
  const apply = (n) => {
    if (n <= APP_VERSION) return;
    found(n);
    // 같은 번호로는 한 번만 자동 반영 (서버가 늦게 바뀔 때 계속 새로 열리지 않게)
    if (busy() || sessionStorage.getItem("gagyebu-updated") === String(n)) return;
    sessionStorage.setItem("gagyebu-updated", String(n));
    updateApp();
  };
  const quiet = () => latestVersion().then(apply).catch(() => {});
  document.addEventListener("visibilitychange", () => !document.hidden && quiet());
  quiet();
  box.append(button, msg);
  return box;
}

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
