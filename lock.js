// 앱 비밀번호(화면 잠금). 원하는 사람만 켭니다. 모든 페이지의 <head>에서 불러옵니다.
// 화면을 가리는 잠금이라 기록은 바꾸거나 지우지 않습니다. 비밀번호와 복구 단어는 알아볼 수 없게 바꿔(SHA-256) 이 기기에만 둡니다.
(function () {
  const KEY = "gagyebu-lock"; // { salt, pin, word }
  const ASKED = "gagyebu-lock-asked"; // 처음 접속 때 한 번 골랐는지
  const OPEN = "gagyebu-unlocked"; // 이번에 연 동안은 다시 묻지 않음 (sessionStorage)
  const LEFT = "gagyebu-left"; // 앱에서 나간 시각
  const AWAY = 60 * 1000; // 1분 넘게 나갔다 오면 다시 잠금

  // 다른 사이트가 이 앱을 몰래 끼워 넣어 누르게 하지 못하게
  if (window.top !== window.self) return document.documentElement.classList.add("framed");

  if (!window.crypto?.subtle) return; // https나 localhost가 아니면 쓸 수 없음

  const saved = () => JSON.parse(localStorage.getItem(KEY) || "null");
  const awayTooLong = () => Date.now() - Number(sessionStorage.getItem(LEFT) || Date.now()) > AWAY;
  const mustLock = () => !!saved() && (!sessionStorage.getItem(OPEN) || awayTooLong());
  // 화면이 그려지기 전에 가려서, 잠겨 있을 때 내용이 잠깐이라도 보이지 않게
  if (mustLock()) {
    sessionStorage.removeItem(OPEN);
    document.documentElement.classList.add("locked");
  }

  const ROUNDS = 310000; // 여러 번 섞어서, 저장된 값으로 비밀번호를 알아맞히기 어렵게 (PBKDF2)
  const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const hash = async (salt, text, rounds) => {
    const data = new TextEncoder();
    // rounds가 없는 것은 처음 방식으로 만든 비밀번호 (그대로 열리게)
    if (!rounds) return hex(await crypto.subtle.digest("SHA-256", data.encode(salt + ":" + text)));
    const key = await crypto.subtle.importKey("raw", data.encode(text), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: data.encode(salt), iterations: rounds }, key, 256));
  };

  // 틀린 횟수는 저장해 둠 (앱을 다시 열어도 이어짐). 5번마다 30초씩, 점점 길게 기다림
  const TRIES = "gagyebu-lock-tries";
  const tries = () => JSON.parse(localStorage.getItem(TRIES) || "null") || { wrong: 0, until: 0 };
  const waiting = () => Date.now() < tries().until;
  const missed = () => {
    const t = tries();
    t.wrong++;
    const stop = t.wrong % 5 === 0;
    if (stop) t.until = Date.now() + (t.wrong / 5) * 30 * 1000;
    localStorage.setItem(TRIES, JSON.stringify(t));
    return stop;
  };
  const passed = () => localStorage.removeItem(TRIES);
  const plain = (word) => word.replace(/\s/g, "").toLowerCase(); // 복구 단어는 띄어쓰기·대소문자 무시

  let box = null; // 지금 떠 있는 잠금 화면

  const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  function field(label, type, extra = {}) {
    const wrap = el("label", { className: "field", textContent: tr(label) });
    const input = el("input", { type, autocomplete: "off", required: true, ...extra });
    wrap.append(input);
    return { wrap, input };
  }
  const pinField = (label) => {
    const f = field(label, "password", { maxLength: 6, inputMode: "numeric", autocomplete: "new-password" });
    f.input.addEventListener("input", () => (f.input.value = f.input.value.replace(/\D/g, "")));
    return f;
  };
  const subButton = (text, onClick) => {
    const b = el("button", { type: "button", className: "sub", textContent: tr(text) });
    b.addEventListener("click", onClick);
    return b;
  };

  function close() {
    box?.remove();
    box = null;
    document.documentElement.classList.remove("locked");
  }

  // 화면 하나 그리기: 제목, 설명, 입력 칸들, 주 버튼, 보조 버튼들
  function screen({ title, note, fields = [], ok, onOk, subs = [] }) {
    box?.remove();
    box = el("div", { className: "lock no-print" });
    const form = el("form", { className: "form", noValidate: true });
    form.append(el("strong", { textContent: tr(title) }));
    if (note) form.append(el("p", { className: "note", textContent: tr(note) }));
    const msg = el("p", { className: "note lock-msg" });
    msg.setAttribute("role", "status");
    form.append(...fields.map((f) => f.wrap), msg);
    const main = el("button", { type: "submit", textContent: tr(ok) });
    form.append(main, ...subs);
    let working = false;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (working) return;
      working = true;
      const error = await onOk();
      working = false;
      if (error) msg.textContent = error;
    });
    box.append(form);
    document.documentElement.classList.add("locked");
    document.body.append(box);
    (fields[0]?.input || main).focus();
  }

  // 처음 접속: 설정할지 안 할지 고르기
  function ask() {
    const later = () => {
      localStorage.setItem(ASKED, "1");
      close();
    };
    screen({
      title: "🔒 앱 비밀번호를 설정할까요?",
      note: "설정하면 가계부를 열 때 비밀번호를 물어봐요. 나중에 맨 아래 '앱 비밀번호'에서 바꿀 수 있어요.",
      ok: "설정하기",
      onOk: () => setup(later),
      subs: [subButton("비밀번호 없이 접속", later)],
    });
  }

  function setup(cancel) {
    const pin = pinField("비밀번호 (숫자 4~6자리)");
    const again = pinField("비밀번호 한 번 더");
    const word = field("복구 단어 (비밀번호를 잊었을 때 써요)", "text", { maxLength: 30, placeholder: tr("예: 우리 강아지 이름") });
    screen({
      title: "🔒 비밀번호 만들기",
      note: "비밀번호와 복구 단어를 둘 다 잊으면 잠금을 풀 수 없어요. 꼭 적어 두세요.",
      fields: [pin, again, word],
      ok: "설정하기",
      async onOk() {
        if (!/^\d{4,6}$/.test(pin.input.value)) return tr("숫자 4~6자리로 적어 주세요.");
        if (pin.input.value !== again.input.value) return tr("두 비밀번호가 달라요.");
        if (plain(word.input.value).length < 2) return tr("복구 단어를 두 글자 이상 적어 주세요.");
        const salt = crypto.randomUUID();
        const lock = { salt, rounds: ROUNDS, pin: await hash(salt, pin.input.value, ROUNDS), word: await hash(salt, plain(word.input.value), ROUNDS) };
        try {
          localStorage.setItem(KEY, JSON.stringify(lock));
          localStorage.setItem(ASKED, "1");
          passed();
        } catch {
          return tr("저장하지 못했어요. 저장 공간을 확인해 주세요.");
        }
        sessionStorage.setItem(OPEN, "1");
        close();
        toast("🔒 비밀번호를 설정했어요.");
      },
      subs: [subButton("취소", cancel || close)],
    });
  }

  // 비밀번호 확인. 맞으면 then()
  function enter(title, then, extra) {
    const pin = pinField("비밀번호");
    screen({
      title,
      fields: [pin],
      ok: "확인",
      async onOk() {
        if (waiting()) return tr("잠시 후에 다시 해 주세요.");
        const lock = saved();
        if (!lock || (await hash(lock.salt, pin.input.value, lock.rounds)) === lock.pin) {
          passed();
          return then();
        }
        pin.input.value = "";
        return tr(missed() ? "여러 번 틀렸어요. 잠시 후에 다시 해 주세요." : "비밀번호가 달라요.");
      },
      subs: extra,
    });
  }

  function unlock() {
    enter("🔒 비밀번호를 입력하세요", () => {
      sessionStorage.setItem(OPEN, "1");
      sessionStorage.removeItem(LEFT);
      close();
    }, [subButton("비밀번호를 잊었어요", forgot)]);
  }

  // 복구 단어가 맞으면 잠금만 끄고 새로 만들 수 있게 함. 기록은 그대로
  function forgot() {
    const word = field("복구 단어", "text", { maxLength: 30 });
    screen({
      title: "비밀번호를 잊었어요",
      note: "비밀번호를 만들 때 적은 복구 단어를 입력하세요. 기록은 지워지지 않아요.",
      fields: [word],
      ok: "확인",
      async onOk() {
        if (waiting()) return tr("잠시 후에 다시 해 주세요.");
        const lock = saved();
        if (lock && (await hash(lock.salt, plain(word.input.value), lock.rounds)) !== lock.word) {
          return tr(missed() ? "여러 번 틀렸어요. 잠시 후에 다시 해 주세요." : "복구 단어가 달라요.");
        }
        passed();
        localStorage.removeItem(KEY);
        sessionStorage.setItem(OPEN, "1");
        setup(); // 새 비밀번호 만들기 (취소하면 잠금 없이 열림)
      },
      subs: [subButton("뒤로", unlock)],
    });
  }

  // 맨 아래 '앱 비밀번호' 버튼
  function settings() {
    if (!saved()) return setup();
    enter("지금 비밀번호를 입력하세요", () => {
      screen({
        title: "🔒 앱 비밀번호",
        note: "비밀번호가 켜져 있어요.",
        ok: "비밀번호 바꾸기",
        onOk: () => setup(),
        subs: [
          subButton("비밀번호 끄기", () => {
            localStorage.removeItem(KEY);
            close();
            toast("비밀번호를 껐어요.");
          }),
          subButton("닫기", close),
        ],
      });
    }, [subButton("취소", close)]);
  }

  function toast(text) {
    const t = el("p", { className: "toast no-print", textContent: tr(text) });
    t.setAttribute("role", "status");
    document.body.append(t);
    setTimeout(() => t.remove(), 2000);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const button = el("button", { type: "button", className: "lock-set", textContent: tr("🔒 앱 비밀번호") });
    button.addEventListener("click", settings);
    // '업데이트 확인' 버튼 바로 옆에 (안내 글은 두 버튼 아래)
    const update = document.querySelector(".update");
    if (update) update.querySelector("p").before(button);
    else document.querySelector(".app").append(button);
    if (mustLock()) unlock();
    else if (!saved() && !localStorage.getItem(ASKED)) ask();
  });

  // 1분 넘게 다른 곳에 갔다 오면 다시 잠금
  function back() {
    if (saved() && sessionStorage.getItem(OPEN) && awayTooLong()) {
      sessionStorage.removeItem(OPEN);
      document.activeElement?.blur();
      unlock();
    }
    sessionStorage.removeItem(LEFT);
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return back();
    if (sessionStorage.getItem(OPEN)) sessionStorage.setItem(LEFT, String(Date.now()));
  });
  window.addEventListener("pageshow", (e) => e.persisted && mustLock() && unlock());
})();
