// 폰에 앱 설치하기 + 다른 사람에게 주소 보내기. (주소만 보냄. 가계부 내용은 보내지 않음)
(function setupInstall() {
  const APP_URL = "https://dongsanworld.github.io/gagyebu-app/";
  const $id = (id) => document.getElementById(id);
  const help = $id("install-help");
  let prompt = null; // 안드로이드·PC 크롬이 주는 '설치 창'

  const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  // 이미 앱으로 열었으면 설치 버튼은 필요 없음
  if (installed()) $id("install-btn").hidden = true;

  const show = (text) => {
    help.textContent = tr(text, { url: APP_URL });
    help.hidden = false;
  };

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    prompt = e;
  });
  window.addEventListener("appinstalled", () => {
    $id("install-btn").hidden = true;
    show("설치했어요. 홈 화면의 '가계부'를 눌러 열어 주세요.");
  });

  $id("install-btn").addEventListener("click", async () => {
    if (prompt) {
      const event = prompt;
      prompt = null; // 설치 창은 한 번만 띄울 수 있음
      event.prompt();
      return;
    }
    const ua = navigator.userAgent;
    if (/KAKAOTALK|Instagram|FBAN|FBAV|Line\//i.test(ua)) show("앱 안의 브라우저에서는 설치할 수 없어요. 오른쪽 위 메뉴에서 '다른 브라우저로 열기'를 누른 뒤 다시 눌러 주세요.");
    else if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) show("아이폰: Safari에서 아래 공유 버튼(네모에 화살표)을 누르고 '홈 화면에 추가'를 눌러 주세요.");
    else if (/Android/.test(ua)) show("안드로이드: 크롬 오른쪽 위 ⋮ 메뉴에서 '앱 설치' 또는 '홈 화면에 추가'를 눌러 주세요. 이미 설치했다면 홈 화면에서 열면 돼요.");
    else show("컴퓨터에서 보고 있어요. 폰의 인터넷에서 {url} 주소를 연 뒤 이 버튼을 눌러 주세요.");
  });

  $id("share-btn").addEventListener("click", async () => {
    try {
      if (navigator.share) await navigator.share({ title: tr("가계부"), url: APP_URL });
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
