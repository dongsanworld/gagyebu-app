// 폰에 앱 설치하기 + 다른 사람에게 주소 보내기. (주소만 보냄. 가계부 내용은 보내지 않음)
(function setupInstall() {
  const APP_URL = "https://dongsanworld.github.io/gagyebu-app/";
  const $id = (id) => document.getElementById(id);
  const help = $id("install-help");
  let prompt = null; // 안드로이드·PC 크롬이 주는 '설치 창'

  const ua = navigator.userAgent;

  // 카카오톡 안의 브라우저에서는 설치가 안 되므로 폰의 인터넷 앱으로 넘김
  if (/KAKAOTALK/i.test(ua)) {
    const openOutside = () => {
      location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(location.href);
    };
    $id("inapp-box").hidden = false;
    $id("inapp-open").addEventListener("click", openOutside);
    // 카카오톡 안에서 이미 적은 내용이 있으면 자동으로 넘기지 않음 (넘어가면 그 내용이 안 보임)
    const used = localStorage.getItem("gagyebu-items") || localStorage.getItem("gagyebu-fixed");
    if (!used && !sessionStorage.getItem("gagyebu-outside")) {
      sessionStorage.setItem("gagyebu-outside", "1"); // 한 번만 자동으로
      openOutside();
    }
  }

  help.addEventListener("click", () => (help.hidden = true)); // 안내 상자는 누르면 닫힘

  const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  // 이미 앱으로 열었으면 설치 버튼은 필요 없음
  if (installed()) $id("install-btn").hidden = true;

  const show = (text) => {
    help.textContent = tr(text, { url: APP_URL });
    help.hidden = false;
    help.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    prompt = e;
  });
  window.addEventListener("appinstalled", () => {
    $id("install-btn").hidden = true;
    show("설치했어요. 홈 화면의 '동산월드 가계부'를 눌러 열어 주세요.");
  });

  $id("install-btn").addEventListener("click", async () => {
    if (prompt) {
      const event = prompt;
      prompt = null; // 설치 창은 한 번만 띄울 수 있음
      event.prompt();
      return;
    }
    if (/KAKAOTALK/i.test(ua)) $id("inapp-open").click();
    else if (/Instagram|FBAN|FBAV|Line\/|NAVER\(inapp|DaumApps/i.test(ua)) show("앱 안의 브라우저에서는 설치할 수 없어요. 오른쪽 위 메뉴에서 '다른 브라우저로 열기'를 누른 뒤 다시 눌러 주세요.");
    else if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) show("🍎 아이폰은 아래 순서로 직접 추가해요.\n1. Safari(나침반 모양)로 이 페이지를 열어요.\n2. 화면 아래 ⋯ 버튼을 누르고 '공유'를 눌러요. 공유 버튼(네모에 ↑)이 바로 보이면 그것을 눌러요.\n3. 목록을 위로 밀어 '홈 화면에 추가'를 눌러요. 안 보이면 '더 보기'를 눌러요.\n4. 오른쪽 위 '추가'를 누르면 끝!\n※ 홈 화면 앱은 Safari와 기록이 따로 저장돼요. 설치한 뒤에 적어 주세요.");
    else if (/SamsungBrowser/.test(ua)) show("삼성 인터넷: 아래 ≡ 메뉴에서 '현재 페이지 추가' → '홈 화면'을 눌러 주세요.");
    else if (/Android/.test(ua)) show("안드로이드: 크롬 오른쪽 위 ⋮ 메뉴에서 '앱 설치' 또는 '홈 화면에 추가'를 눌러 주세요. 이미 설치했다면 홈 화면에서 열면 돼요.");
    else show("컴퓨터에서 보고 있어요. 폰의 인터넷에서 {url} 주소를 연 뒤 이 버튼을 눌러 주세요.");
  });

  $id("share-btn").addEventListener("click", async () => {
    try {
      if (navigator.share) await navigator.share({ title: tr("동산월드 가계부"), url: APP_URL });
      else {
        await navigator.clipboard.writeText(APP_URL);
        show("주소를 복사했어요. 카카오톡이나 문자에 붙여넣어 보내세요. {url}");
      }
    } catch (e) {
      // 보내기 창을 닫은 것은 그냥 두고, 복사가 안 되면 주소를 보여줌
      if (e.name !== "AbortError") show("이 주소를 보내 주세요: {url}");
    }
  });
})();
