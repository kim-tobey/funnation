/* FUNNATION 공용 스크립트 — index.html(홈) · live.html(라이브 방송) 에서 함께 사용 */
/* 고르기 모드(작업용) — ?pick=1 이거나 같은 탭에서 켜 둔 경우에만 pick.js 를 불러옴.
   단축키 Shift 두 번(입력칸 밖) 또는 Option(Alt) + Shift + P 로 어느 페이지에서든 켜기 / 끄기 */
(function () {
  var KEY = "funnation-pick", q = location.search + location.hash, on = false;
  function load() {
    if (document.querySelector('script[src^="pick.js"]')) return;
    var s = document.createElement("script"); s.src = "pick.js?v=20261123b"; document.head.appendChild(s);
  }
  try {
    if (/[?&#]pick=0\b/.test(q)) sessionStorage.removeItem(KEY);
    else on = /[?&#]pick(=1)?\b/.test(q) || sessionStorage.getItem(KEY) === "1";
  } catch (e) { on = /[?&#]pick(=1)?\b/.test(q); }
  if (on) load();
  function toggle() {
    if (document.getElementById("pk-bar")) {
      try { sessionStorage.removeItem(KEY); } catch (er) {}
      var u = location.href.replace(/([?&])pick(=1)?(&|$)/, "$1").replace(/[?&](#|$)/, "$1").replace(/#pick(=1)?$/, "");
      if (u === location.href) location.reload(); else location.href = u;
    } else {
      try { sessionStorage.setItem(KEY, "1"); } catch (er) {}
      load();
    }
  }
  function typing(t) { return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); }
  /* Shift 를 0.4초 안에 두 번 (다른 키를 섞지 않고) — 입력칸에 커서가 있으면 무시 */
  var lastShift = 0, clean = false;
  document.addEventListener("keydown", function (e) {
    if (e.altKey && e.shiftKey && e.code === "KeyP") { e.preventDefault(); toggle(); return; }
    if (e.key === "Shift") { if (!e.repeat) clean = true; return; }
    clean = false; lastShift = 0;
  }, true);
  document.addEventListener("keyup", function (e) {
    if (e.key !== "Shift" || !clean || typing(e.target)) return;
    var now = Date.now();
    if (now - lastShift < 400) { lastShift = 0; toggle(); } else lastShift = now;
  }, true);
})();
(function () {
  var KEY = "funnation-theme";
  var root = document.documentElement;
  var btn = document.getElementById("theme-toggle");

  function apply(theme) {
    root.setAttribute("data-theme", theme);
    if (btn) btn.setAttribute("aria-checked", theme === "light" ? "true" : "false");
  }

  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  // ?theme=light / ?theme=dark 로 강제 지정 가능 (공유·검수용)
  var forced = new URLSearchParams(location.search).get("theme");
  apply(forced === "light" || forced === "dark" ? forced
        : saved === "light" ? "light" : "dark");

  // LNB 스위치는 2026-12-30 에 뺌 — 내 정보 메뉴의 화면 테마가 부름
  window.FunThemeToggle = function () {
    var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    try { localStorage.setItem(KEY, next); } catch (e) {}
    // 지원 브라우저에선 이전·다음 화면을 교차 페이드 (그라디언트 배경·아이콘 교체까지 부드럽게)
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.startViewTransition(function () { apply(next); });
    } else {
      apply(next);
    }
  };
  if (btn) btn.addEventListener("click", window.FunThemeToggle);
})();

/* LNB 열기 / 접기 — GNB 햄버거 버튼
   데스크톱: 펼침(full) ↔ 아이콘 레일(mini), 선택 저장
   모바일(767px 이하): 좌측 드로어 열기 ↔ 닫기, 저장하지 않음
   자동 접힘(768~1439px): [구현 제안 · Figma 미확정] 기본을 접힘(mini)으로 — 1440 Figma 기준 화면은 펼침 유지 */
(function () {
  var KEY = "funnation-lnb";
  var root = document.documentElement;
  var btn = document.getElementById("lnb-toggle");
  var btnMo = document.getElementById("lnb-toggle-mo");
  var backdrop = document.getElementById("lnb-backdrop");
  var mobile = matchMedia("(max-width: 767px)");
  // [구현 제안] LNB 자동 접힘 구간 — Figma 에서 확정된 breakpoint 아님.
  // 1440(Desktop 시안)과 모바일(767 이하)에 영향이 없는 최소 범위로만 잡음
  var autoMini = matchMedia("(min-width: 768px) and (max-width: 1439px)");

  // 접힌 상태에선 라벨이 숨으므로 툴팁으로 메뉴 이름 노출
  var items = document.querySelectorAll(".lnb__item, .creator");
  for (var k = 0; k < items.length; k++) {
    var label = items[k].querySelector(".creator__name") || items[k];
    items[k].title = label.textContent.trim();
  }

  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  // ?lnb=mini / ?lnb=full 로 강제 지정 가능 (공유·검수용)
  var forced = new URLSearchParams(location.search).get("lnb");
  var desktopState = forced === "mini" || forced === "full" ? forced
                   : saved === "mini" ? "mini" : "full";
  var drawerOpen = false;
  // 자동 접힘 구간에서 버튼(또는 ?lnb=)으로 바꾼 상태 — 저장하지 않고, 구간을 벗어나면 초기화
  var autoState = forced === "mini" || forced === "full" ? forced : null;
  function currentDesktopState() {
    return autoMini.matches ? autoState || "mini" : desktopState;
  }
  // 영상 상세(watch.html · fun-watch.html) · PC 정책안내(terms.html)는 LNB 를 숨겨 두고 햄버거로 본문 위에 겹쳐 엶 (펼침/접힘 저장과 무관)
  var page = root.getAttribute("data-page");
  function overlay() {
    return page === "watch" || ((page === "fun-watch" || page === "terms") && !mobile.matches);
  }

  function render() {
    if (overlay()) {
      // 펀네이션 라이브 상세(66132:100915)는 닫혀 있을 때 접힌 LNB 70 을 보여줌
      // 2026-11-23: 펀네이션 라이브 상세는 html data-page="watch" + data-sub="fun-watch" — 영상 상세 중 이 페이지만 접힌 LNB 70 을 늘 보여줌
      // 2026-11-26: 유튜브 라이브(watch.html)도 펀네이션 라이브와 똑같이 — PC 에서 접힌 LNB 70 을 늘 보여줌
      root.setAttribute("data-lnb", (page === "fun-watch" || (page === "watch" && !mobile.matches) || root.getAttribute("data-sub") === "fun-watch") && !drawerOpen ? "mini" : "full");
      root.setAttribute("data-drawer", drawerOpen ? "open" : "closed");
      btn.setAttribute("aria-expanded", drawerOpen ? "true" : "false");
      btn.setAttribute("aria-label", drawerOpen ? "메뉴 닫기" : "메뉴 열기");
      return;
    }
    if (mobile.matches) {
      // 모바일 드로어는 항상 펼친 LNB 를 보여준다
      root.setAttribute("data-lnb", "full");
      root.setAttribute("data-drawer", drawerOpen ? "open" : "closed");
      btnMo.setAttribute("aria-expanded", drawerOpen ? "true" : "false");
      btnMo.setAttribute("aria-label", drawerOpen ? "메뉴 닫기" : "메뉴 열기");
    } else {
      drawerOpen = false;
      root.removeAttribute("data-drawer");
      var state = currentDesktopState();
      root.setAttribute("data-lnb", state);
      btn.setAttribute("aria-expanded", state === "full" ? "true" : "false");
      btn.setAttribute("aria-label", state === "full" ? "메뉴 접기" : "메뉴 펼치기");
    }
  }

  // 데스크톱 펼침 ↔ 접힘 — 클릭으로 바꿀 때만 트랜지션 (첫 로드·화면 폭 변경 땐 바로 적용)
  var lnb = document.getElementById("lnb");
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function endAnim(e) {
    if (e && (e.target !== lnb || e.propertyName !== "width")) return;
    root.removeAttribute("data-lnb-anim");
  }
  lnb.addEventListener("transitionend", endAnim);
  lnb.addEventListener("transitioncancel", endAnim);

  btn.addEventListener("click", function () {
    if (overlay()) {
      drawerOpen = !drawerOpen;
      render();
      return;
    }
    if (autoMini.matches) {
      // 자동 접힘 구간에서는 이번 화면에서만 바꾸고 저장하지 않음 (넓은 화면의 선택을 덮어쓰지 않게)
      autoState = currentDesktopState() === "mini" ? "full" : "mini";
    } else {
      desktopState = desktopState === "mini" ? "full" : "mini";
      try { localStorage.setItem(KEY, desktopState); } catch (e) {}
    }
    if (!reduced.matches) {
      // 연달아 누르면 내용 페이드를 처음부터 다시 재생
      root.removeAttribute("data-lnb-anim");
      void lnb.offsetWidth;
      root.setAttribute("data-lnb-anim", "");
    }
    render();
  });
  // 모바일 헤더 우측 메뉴 버튼 — 드로어 열기/닫기
  btnMo.addEventListener("click", function () {
    drawerOpen = !drawerOpen;
    render();
  });
  function close() {
    if (!drawerOpen) return;
    drawerOpen = false;
    render();
  }
  backdrop.addEventListener("click", close);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") close();
  });
  mobile.addEventListener("change", render);
  autoMini.addEventListener("change", function () {
    autoState = null;
    render();
  });
  render();
})();

/* 로그인 / 로그아웃 상태 */
(function () {
  var KEY = "funnation-auth";
  var root = document.documentElement;

  function apply(state) {
    root.setAttribute("data-auth", state);
    try { localStorage.setItem(KEY, state); } catch (e) {}
  }

  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  var forced = new URLSearchParams(location.search).get("auth");
  root.setAttribute("data-auth",
    forced === "out" || forced === "in" ? forced : saved === "out" ? "out" : "in");

  // 플로팅 버튼 — 현재 상태의 반대로 전환
  document.getElementById("auth-btn").addEventListener("click", function () {
    var next = root.getAttribute("data-auth") === "out" ? "in" : "out";
    apply(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* 로그인 화면 — 주소 #login 일 때 본문 대신 로그인 폼을 보여준다.
     PC: 상단 로그인 버튼 / 모바일: 하단 내비 사람 아이콘(로그아웃 상태) */
  // 섹션 id 를 "login" 으로 두면 #login 앵커 스크롤이 .page 를 밀어 GNB 가 잘린다
  var view = document.getElementById("login-view");
  var form = document.getElementById("login-form");
  var moTitle = document.getElementById("mo-title");
  // 홈 앱바 제목은 로고 이미지라 innerHTML 로 보관했다가 되돌린다 (검색·알림 화면도 같은 값을 씀)
  var pageTitle = moTitle.innerHTML;
  moTitle.setAttribute("data-page-title", pageTitle);
  var pushed = false;

  function render() {
    var open = location.hash === "#login" && root.getAttribute("data-auth") === "out";
    var was = root.getAttribute("data-view") === "login";
    view.hidden = !open;
    // 검색·알림 화면이 쓰는 data-view·앱바 제목은 건드리지 않음 — 로그인 화면이 열려 있던 경우만 되돌림
    if (open) {
      root.setAttribute("data-view", "login");
      moTitle.textContent = "로그인";
    } else if (was) {
      root.removeAttribute("data-view");
      moTitle.innerHTML = pageTitle;
    }
    // 하단 내비 선택 표시("내 정보")는 아래 하단 내비 내 정보 코드가 data-view 를 보고 맞춤
    form.classList.remove("is-error");
  }
  function openLogin() {
    if (location.hash !== "#login") {
      location.hash = "login";
      pushed = true;
    }
    render();
    window.scrollTo(0, 0);
    form.elements.id.focus({ preventScroll: true });
  }
  function closeLogin() {
    if (location.hash !== "#login") return;
    if (pushed) {
      pushed = false;
      history.back();
    } else {
      history.replaceState(null, "", location.pathname + location.search);
      render();
    }
  }
  function signIn() {
    apply("in");
    closeLogin();
    render();
  }

  document.getElementById("login-btn").addEventListener("click", openLogin);
  // 하단 내비 "내 정보" — 로그아웃이면 로그인 화면, 로그인 상태면 프로필·등급이 있는 메뉴 드로어
  document.getElementById("bn-account").addEventListener("click", function (e) {
    e.preventDefault();
    if (root.getAttribute("data-auth") === "out") openLogin();
    // 로그인 상태 — 내 정보 페이지로 (이미 내 정보면 그대로)
    else if (!document.querySelector(".page--profile")) location.href = "profile.html";
  });
  var backs = document.querySelectorAll("[data-login-back]");
  for (var b = 0; b < backs.length; b++) {
    backs[b].addEventListener("click", function (e) {
      // 로그인 화면이면 로그인만 닫는다. 아니면 라이브 방송은 홈 링크, 홈은 브라우저 뒤로 가기
      // 회원가입 화면은 회원가입 스크립트가 단계별로 처리
      if (root.getAttribute("data-view") === "signup") return;
      if (root.getAttribute("data-view") === "login") {
        e.preventDefault();
        closeLogin();
      } else if (this.hasAttribute("data-history-back") && history.length > 1) {
        history.back();
      }
    });
  }
  window.addEventListener("hashchange", function () {
    if (location.hash !== "#login") pushed = false;
    render();
    if (!view.hidden) window.scrollTo(0, 0);
  });

  // 서버 연동 전 데모 — 아이디만 있으면 비밀번호와 상관없이 로그인
  // (틀린 비밀번호 화면 64316:166222 의 is-error 스타일은 서버 연동 때 쓰도록 남겨 둠)
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var id = form.elements.id;
    if (!id.value.trim()) { id.focus(); return; }
    form.elements.password.removeAttribute("aria-invalid");
    form.reset();
    signIn();
  });
  // 입력칸 오른쪽 버튼 — 값이 있을 때만 지우기, 비밀번호 보기 토글. 누르는 동안 입력칸 포커스 유지
  var fields = form.querySelectorAll(".field");
  for (var f = 0; f < fields.length; f++) (function (field) {
    var input = field.querySelector(".field__input");
    var clear = field.querySelector(".field__clear");
    var reveal = field.querySelector(".field__reveal");
    function sync() {
      if (clear) clear.classList.toggle("has-value", !!input.value);
    }
    input.addEventListener("input", sync);
    form.addEventListener("reset", function () {
      setTimeout(sync);
      if (reveal) {
        input.type = "password";
        reveal.setAttribute("aria-pressed", "false");
        reveal.setAttribute("aria-label", "비밀번호 보기");
      }
    });
    field.addEventListener("mousedown", function (e) {
      if (e.target.closest(".field__action")) e.preventDefault();
    });
    if (clear) clear.addEventListener("click", function () {
      input.value = "";
      sync();
      input.focus();
    });
    if (reveal) reveal.addEventListener("click", function () {
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      reveal.setAttribute("aria-pressed", show ? "true" : "false");
      reveal.setAttribute("aria-label", show ? "비밀번호 숨기기" : "비밀번호 보기");
      input.focus();
    });
    sync();
  })(fields[f]);

  form.elements.password.addEventListener("input", function () {
    form.classList.remove("is-error");
    this.removeAttribute("aria-invalid");
  });
  var sns = form.querySelectorAll("[data-sns]");
  for (var n = 0; n < sns.length; n++) sns[n].addEventListener("click", signIn);

  // 플로팅 버튼 등으로 로그인 상태가 바뀌면 로그인 화면도 다시 판단
  new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ["data-auth"] });
  render();
  if (!view.hidden) window.scrollTo(0, 0);
})();

/* [테스트용] 모바일 기기 표시(상태바 · 홈 인디케이터) 켜기/끄기 — 로그아웃 플로팅 버튼 위 */
(function () {
  var KEY = "funnation-device-chrome";
  var root = document.documentElement;
  var auth = document.getElementById("auth-btn");
  if (!auth) return;

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "fab-auth fab-chrome";
  btn.id = "chrome-btn";
  btn.innerHTML =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 5.5h4"/><path d="M10 18.5h4"/></svg>' +
    '<span class="chrome-on">상태바 숨기기</span><span class="chrome-off">상태바 보이기</span>';
  auth.parentNode.insertBefore(btn, auth);

  function apply(state) {
    if (state === "off") root.setAttribute("data-device-chrome", "off");
    else root.removeAttribute("data-device-chrome");
    btn.setAttribute("aria-pressed", state === "off" ? "true" : "false");
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  apply(saved === "off" ? "off" : "on");

  btn.addEventListener("click", function () {
    var next = root.getAttribute("data-device-chrome") === "off" ? "on" : "off";
    apply(next);
    try { localStorage.setItem(KEY, next); } catch (e) {}
  });
})();

/* 검색(64162:201098)·알림(64162:200698) 화면 — 모바일 시안. 로그인 화면처럼 주소 #search · #notice 로 열고
   앱바 왼쪽 뒤로(검색)·닫기(알림) 버튼이나 브라우저 뒤로 가기로 닫는다 */
(function () {
  var root = document.documentElement;
  var VIEWS = { search: "검색", notice: "알림" };
  var moTitle = document.getElementById("mo-title");
  var pageTitle = moTitle.getAttribute("data-page-title");
  var pushed = false;

  function current() {
    var name = location.hash.slice(1);
    return VIEWS.hasOwnProperty(name) ? name : null;
  }
  function render() {
    var name = current();
    var was = root.getAttribute("data-view");
    for (var key in VIEWS) document.getElementById(key + "-view").hidden = key !== name;
    if (name) {
      root.setAttribute("data-view", name);
      moTitle.textContent = VIEWS[name];
    } else if (VIEWS.hasOwnProperty(was)) {
      root.removeAttribute("data-view");
      moTitle.innerHTML = pageTitle;
    }
  }
  function open(name) {
    if (location.hash !== "#" + name) {
      // 검색 → 알림처럼 화면끼리 옮길 때는 기록을 쌓지 않아 닫기 한 번에 본문으로 돌아감
      if (current()) history.replaceState(null, "", "#" + name);
      else { location.hash = name; pushed = true; }
    }
    render();
    window.scrollTo(0, 0);
  }
  function close() {
    if (!current()) return;
    if (pushed) {
      pushed = false;
      history.back();
    } else {
      history.replaceState(null, "", location.pathname + location.search);
      render();
    }
  }

  var search = document.querySelector(".mo-appbar__search");
  if (search) search.addEventListener("click", function () {
    open("search");
    document.querySelector("#search-form input").focus({ preventScroll: true });
  });
  var bells = document.querySelectorAll(".mo-appbar__bell, .mo-appbar__home-bell");
  for (var i = 0; i < bells.length; i++) bells[i].addEventListener("click", function () { open("notice"); });
  var closes = document.querySelectorAll("[data-subview-close]");
  for (var c = 0; c < closes.length; c++) closes[c].addEventListener("click", close);
  window.addEventListener("hashchange", function () {
    if (!current()) pushed = false;
    render();
  });

  // 최근 검색어 — 서버 연동 전 데모: 검색하면 맨 위에 추가, X 로 하나씩 / 전체삭제로 모두 지움 (저장 안 함)
  var form = document.getElementById("search-form");
  var list = document.getElementById("recent-list");
  var template = list.firstElementChild.cloneNode(true);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = form.elements.q.value.trim();
    if (!q) return;
    var items = list.querySelectorAll("a > span:last-child");
    for (var k = 0; k < items.length; k++) {
      if (items[k].textContent === q) list.removeChild(items[k].closest("li"));
    }
    var li = template.cloneNode(true);
    li.querySelector("a > span:last-child").textContent = q;
    li.querySelector("[data-recent-remove]").setAttribute("aria-label", q + " 삭제");
    list.insertBefore(li, list.firstChild);
    form.reset();
  });
  // 지우기(reset) 뒤에도 바로 이어서 입력할 수 있게
  form.addEventListener("reset", function () {
    setTimeout(function () { form.elements.q.focus(); });
  });
  list.addEventListener("click", function (e) {
    var remove = e.target.closest("[data-recent-remove]");
    if (remove) list.removeChild(remove.closest("li"));
    else if (e.target.closest("a")) {
      e.preventDefault();
      form.elements.q.value = e.target.closest("a").textContent;
      form.elements.q.focus();
    }
  });
  document.querySelector("#search-view [data-recent-clear]").addEventListener("click", function () {
    list.innerHTML = "";
  });

  render();
})();

/* PC 상단 검색 (64299:162675) — 누르면 포커스 상태 + 최근 검색어 패널, 입력하면 지우기 버튼.
   바깥을 누르거나 Esc 로 닫는다. 최근 검색어는 모바일과 같은 데모 동작 (저장 안 함) */
(function () {
  var form = document.getElementById("nav-search");
  if (!form) return;
  var input = form.elements.q;
  var clear = form.querySelector(".nav-search__clear");
  var panel = form.querySelector(".nav-search__panel");
  var list = form.querySelector(".nav-search__list");
  var template = list.firstElementChild.cloneNode(true);
  var placeholder = input.placeholder;

  function sync() {
    clear.hidden = !input.value;
    panel.hidden = !list.children.length;
  }
  function open() {
    form.classList.add("is-open");
    input.placeholder = input.getAttribute("data-focus-placeholder");
  }
  function close() {
    form.classList.remove("is-open");
    input.placeholder = placeholder;
  }

  input.addEventListener("focus", open);
  input.addEventListener("input", sync);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { close(); input.blur(); }
  });
  // 패널·지우기 버튼을 눌러도 인풋 포커스(=열린 상태)가 유지되도록
  form.addEventListener("mousedown", function (e) {
    if (e.target !== input) e.preventDefault();
  });
  form.addEventListener("click", function (e) {
    if (e.target === form || e.target.closest(".nav-search__icon")) input.focus();
  });
  document.addEventListener("mousedown", function (e) {
    if (!form.contains(e.target)) close();
  });
  input.addEventListener("blur", function () {
    // 탭 키로 빠져나갈 때도 닫힘
    setTimeout(function () { if (!form.contains(document.activeElement)) close(); });
  });

  clear.addEventListener("click", function () {
    input.value = "";
    sync();
    input.focus();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value.trim();
    if (!q) return;
    var items = list.querySelectorAll("a > span:last-child");
    for (var k = 0; k < items.length; k++) {
      if (items[k].textContent === q) list.removeChild(items[k].closest("li"));
    }
    var li = template.cloneNode(true);
    li.querySelector("a > span:last-child").textContent = q;
    li.querySelector("[data-recent-remove]").setAttribute("aria-label", q + " 삭제");
    list.insertBefore(li, list.firstChild);
    input.value = "";
    sync();
  });
  list.addEventListener("click", function (e) {
    var remove = e.target.closest("[data-recent-remove]");
    if (remove) list.removeChild(remove.closest("li"));
    else if (e.target.closest("a")) {
      e.preventDefault();
      input.value = e.target.closest("a").textContent;
    }
    sync();
    input.focus();
  });
  form.querySelector("[data-recent-clear]").addEventListener("click", function () {
    list.innerHTML = "";
    sync();
    input.focus();
  });

  sync();
})();

/* 히어로 슬라이더 — 로그인 상태와 무관하게 순환 */
(function () {
  var hero = document.getElementById("hero");
  if (!hero) return; // 라이브 방송 페이지에는 히어로가 없음
  var slides = hero.querySelectorAll(".hero__slide");
  var i = 0, timer;

  // ?slide=N 으로 특정 슬라이드 고정 (공유·검수용)
  var forced = new URLSearchParams(location.search).get("slide");

  function go(n) {
    i = (n + slides.length) % slides.length;
    for (var k = 0; k < slides.length; k++) {
      slides[k].classList.toggle("is-active", k === i);
    }
  }
  function start() {
    stop();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer = setInterval(function () { go(i + 1); }, 5000);
  }
  function stop() { clearInterval(timer); }

  hero.addEventListener("click", function (e) {
    var dot = e.target.closest("[data-slide]");
    var arrow = e.target.closest("[data-dir]");
    if (dot) go(Number(dot.dataset.slide));
    else if (arrow) go(i + Number(arrow.dataset.dir));
    else return;
    start();
  });
  hero.addEventListener("mouseenter", stop);
  hero.addEventListener("mouseleave", start);

  if (forced !== null) {
    go(Number(forced));
  } else {
    start();
  }
})();

/* 추천 라이브 (66498:205419) — 로그인 상태에서 히어로 대신 보이는 플레이어 (2026-11-24 채팅 삭제 · 모바일에도 표시, 사용자 요청).
   보일 때만 YouTube 를 불러오고, 로그아웃으로 바뀌면 src 를 비워 소리 · 재생을 멈춤.
   자동 넘김 없음 — 2026-12-30 사용자 요청(kick.com 참고)으로 이전 · 다음 버튼으로 넘김(PC).
   ytId: 데모로 영상 상세(watch.html)와 같은 라이브 ID 를 씀 — 실제 추천 라이브 ID 로 바꿔야 함 */
(function () {
  var root = document.documentElement;
  var box = document.getElementById("hero-live");
  if (!box) return;

  // ‹ › 로 넘기는 추천 방송 — 첫 방송 + 오른쪽 2 × 2 의 4개. 큰 플레이어에 나온 방송의 칸에는 첫 방송이 대신 들어가 겹치지 않음
  var FEATURED = [
    { name: "나는야민지유", title: "크리스마스 남친대행 구합니다", tag: "토크", viewers: "584", avatar: "assets/v2/hof/av-c10.webp", thumb: "https://i.ytimg.com/vi/0sfDth4lMLc/maxresdefault.jpg", ytId: "0sfDth4lMLc" }
  ];
  var tiles = Array.prototype.slice.call(box.querySelectorAll(".hl-tile"));
  tiles.forEach(function (t) {
    function text(q) { return t.querySelector(q).textContent; }
    FEATURED.push({
      name: text(".hl-line__name"), title: text(".hl-tile__title"), tag: text(".hl-line__cat"), viewers: text(".hl-tile__viewers").replace("명 시청", ""),
      avatar: t.querySelector(".hl-tile__avatar").getAttribute("src"), thumb: t.querySelector(".hl-tile__thumb").getAttribute("src"), ytId: t.getAttribute("data-yt")
    });
  });
  function fillTile(t, f) {
    if (t.getAttribute("data-yt") === f.ytId) return;
    t.setAttribute("data-yt", f.ytId);
    t.querySelector(".hl-tile__thumb").src = f.thumb;
    t.querySelector(".hl-tile__avatar").src = f.avatar;
    t.querySelector(".hl-tile__title").textContent = f.title;
    t.querySelector(".hl-line__name").textContent = f.name;
    t.querySelector(".hl-line__cat").textContent = f.tag;
    t.querySelector(".hl-tile__viewers").textContent = f.viewers + "명 시청";
    t.querySelector(".hl-tile__link").setAttribute("aria-label", f.title + " 방송 보기");
    t.dispatchEvent(new CustomEvent("hl-swap"));
  }

  var player = box.querySelector("[data-hl-player]");
  var muteBtn = box.querySelector("[data-hl-mute]");
  var host = location.hostname;
  var blocked = location.protocol === "file:" || !host; // 파일로 열면 YouTube 가 막음(오류 153)
  var i = 0;
  var muted = true;
  var loadedId = null;
  var mobileMQ = matchMedia("(max-width: 767px)");

  if (blocked) {
    player.hidden = true;
    box.querySelector("[data-hl-player-off]").hidden = false;
  }


  function visible() {
    return getComputedStyle(box).display !== "none";
  }
  function command(func) {
    if (!player.contentWindow) return;
    player.contentWindow.postMessage(JSON.stringify({ event: "command", func: func, args: [] }), "*");
  }

  function render() {
    var f = FEATURED[i];
    box.querySelector("[data-hl-name]").textContent = f.name;
    box.querySelector("[data-hl-title]").textContent = f.title;
    fitTitle();
    var tag = box.querySelector("[data-hl-tag]");
    tag.textContent = f.tag || "";
    tag.hidden = tag.previousElementSibling.hidden = !f.tag;
    box.querySelector("[data-hl-viewers]").textContent = f.viewers;
    box.querySelector("[data-hl-avatar]").src = f.avatar;
    if (!blocked) player.parentNode.style.backgroundImage = 'url("' + f.thumb + '")';
    tiles.forEach(function (t, n) { fillTile(t, FEATURED[n + 1 === i ? 0 : n + 1]); });
    sync();
  }

  // 보일 때만 영상을 불러오고, 안 보이면 비움
  function sync() {
    if (blocked) return;
    var id = FEATURED[i].ytId;
    if (!visible()) {
      if (loadedId) {
        player.removeAttribute("src");
        loadedId = null;
      }
      return;
    }
    if (loadedId === id + ":" + i) return;
    loadedId = id + ":" + i;
    // 재생이 시작될 때까지는 썸네일(플레이어 배경)을 보여줌 — 신호가 안 오면(광고 · 자동재생 막힘) 5초 뒤 그냥 보임
    player.classList.add("is-wait");
    lastTime = null;
    clearTimeout(waitTimer);
    waitTimer = setTimeout(reveal, 5000);
    player.src = "https://www.youtube.com/embed/" + id + "?autoplay=1&mute=1&playsinline=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&rel=0&modestbranding=1&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
  }

  var waitTimer, lastTime = null;
  function reveal() { clearTimeout(waitTimer); player.classList.remove("is-wait"); }
  window.addEventListener("message", function (e) {
    if (typeof e.data !== "string" || e.source !== player.contentWindow || !player.classList.contains("is-wait")) return;
    var d;
    try { d = JSON.parse(e.data); } catch (x) { return; }
    if (d.event === "onError") { clearTimeout(waitTimer); return; } // 외부 재생이 막힌 영상 — 오류 화면 대신 썸네일을 그대로 둠
    var state = d.event === "onStateChange" ? d.info : d.info && d.info.playerState;
    var now = d.info && d.info.currentTime;
    if (state === 1 || (typeof now === "number" && lastTime !== null && now > lastTime)) reveal();
    if (typeof now === "number") lastTime = now;
  });
  box.querySelectorAll("[data-hl-go]").forEach(function (b) {
    b.addEventListener("click", function () {
      i = (i + Number(b.getAttribute("data-hl-go")) + FEATURED.length) % FEATURED.length;
      render();
    });
  });

  // 새 영상을 불러온 뒤에도 소리를 켜 둔 상태면 다시 켬
  player.addEventListener("load", function () {
    if (player.contentWindow) player.contentWindow.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
    if (!muted) setTimeout(function () { command("unMute"); }, 600);
  });

  box.addEventListener("click", function (e) {
    // 영상(빈 곳)을 누르면 방송 보기로 — 영상 iframe 은 눌리지 않게 막아 둠 (SOOP 메인처럼)
    if (!e.target.closest("a, button, label") && e.target.closest(".hero-live__player")) {
      var link = box.querySelector("[data-hl-link]");
      if (link) location.href = link.getAttribute("href");
    }
  });

  muteBtn.addEventListener("click", function () {
    muted = !muted;
    command(muted ? "mute" : "unMute");
    muteBtn.setAttribute("aria-pressed", muted ? "false" : "true");
    muteBtn.setAttribute("aria-label", muted ? "음소거 해제" : "음소거");
  });

  /* 모바일 제목 말줄임 — CSS text-overflow 는 띄어쓰기 뒤에서 잘리면 "시즌7 …" 처럼 공백이 남아(글꼴마다 자르는 자리가 다름)
     직접 잘라 끝 공백을 지우고 "…" 를 붙임 (2026-11-24 사용자 요청). PC 는 CSS 두 줄 말줄임 그대로 */
  var titleEl = box.querySelector("[data-hl-title]");
  function fitTitle() {
    var full = FEATURED[i].title;
    titleEl.textContent = full;
    titleEl.removeAttribute("title");
    if (!mobileMQ.matches || !visible() || titleEl.scrollWidth <= titleEl.clientWidth) return;
    var lo = 0, hi = full.length;
    while (lo < hi) {
      var mid = Math.ceil((lo + hi) / 2);
      titleEl.textContent = full.slice(0, mid).replace(/\s+$/, "") + "…";
      if (titleEl.scrollWidth <= titleEl.clientWidth) lo = mid; else hi = mid - 1;
    }
    titleEl.textContent = full.slice(0, lo).replace(/\s+$/, "") + "…";
    titleEl.setAttribute("title", full);
  }
  var fitTimer;
  window.addEventListener("resize", function () { clearTimeout(fitTimer); fitTimer = setTimeout(fitTitle, 100); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTitle);

  // 로그인 · 로그아웃, 화면 폭이 바뀌면 다시 확인
  new MutationObserver(function () { sync(); fitTitle(); }).observe(root, { attributes: true, attributeFilter: ["data-auth", "data-view", "data-hl-count"] });
  matchMedia("(min-width: 768px)").addEventListener("change", function () { sync(); fitTitle(); });

  render();
})();

/* 추천 라이브 2 × 2 미리보기 (2026-12-29 사용자 요청) — 마우스를 올리거나 키보드 포커스가 오면 그 자리에서 소리 없이 재생, 벗어나면 썸네일.
   2026-12-30 사용자 요청: 올리자마자 나오게 — 페이지가 뜬 뒤 영상 4개를 가려진 채 미리 불러와 첫 화면에서 멈춰 두고, 올리면 이어서 재생 · 벗어나면 멈춤.
   보이지 않는 칸(로그아웃 · 모바일 · 영상 노출 수)은 불러오지 않고, 데이터 절약 모드면 올렸을 때 불러옴.
   파일로 직접 열면 YouTube 가 막혀(오류 153) 그림만 천천히 확대. 움직임 줄이기 설정이면 재생하지 않음 */
(function () {
  var tiles = Array.prototype.slice.call(document.querySelectorAll(".hl-tile"));
  if (!tiles.length) return;
  var blocked = location.protocol === "file:" || !location.hostname;
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var saver = navigator.connection && navigator.connection.saveData;
  var on = null, loaded = false;
  // 칸마다 { frame, last(마지막 재생 시간) }
  var items = tiles.map(function (t) { return { tile: t, frame: null, last: null }; });

  function item(tile) { return items[tiles.indexOf(tile)]; }
  function post(it, msg) {
    if (it.frame && it.frame.contentWindow) it.frame.contentWindow.postMessage(JSON.stringify(msg), "*");
  }
  function cmd(it, func) { post(it, { event: "command", func: func, args: [] }); }
  function load(it) {
    if (it.frame) return;
    var f = it.frame = document.createElement("iframe");
    f.title = "방송 미리보기";
    f.tabIndex = -1;
    f.allow = "autoplay; encrypted-media";
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.addEventListener("load", function () { post(it, { event: "listening", id: 1, channel: "widget" }); });
    f.src = "https://www.youtube.com/embed/" + it.tile.getAttribute("data-yt") + "?autoplay=1&mute=1&playsinline=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&rel=0&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
    it.tile.querySelector(".hl-tile__media").appendChild(f);
  }
  function drop(it) {
    if (it.frame) it.frame.remove();
    it.frame = it.last = null;
    it.tile.classList.remove("is-playing", "is-still");
  }
  // 보이는 칸은 미리 불러오고, 가려진 칸은 비움
  function sync() {
    items.forEach(function (it) {
      if (!it.tile.offsetParent || still.matches) {
        if (on === it) on = null;
        drop(it);
      } else if (loaded && !blocked && !saver) load(it);
    });
  }
  function start(tile) {
    var it = item(tile);
    if (on === it || still.matches) return;
    stop();
    on = it;
    if (blocked) { tile.classList.add("is-still"); return; }
    if (it.frame) cmd(it, "playVideo");
    else load(it);
  }
  function stop() {
    if (!on) return;
    on.tile.classList.remove("is-playing", "is-still");
    cmd(on, "pauseVideo");
    on = null;
  }
  window.addEventListener("message", function (e) {
    if (typeof e.data !== "string") return;
    var it = items.filter(function (x) { return x.frame && x.frame.contentWindow === e.source; })[0];
    if (!it) return;
    var d;
    try { d = JSON.parse(e.data); } catch (x) { return; }
    // 앞 광고가 나오는 동안은 재생 중(1) 신호가 오지 않으므로, 재생 시간이 흐르는지도 봄
    var state = d.event === "onStateChange" ? d.info : d.info && d.info.playerState;
    var t = d.info && d.info.currentTime;
    var runs = state === 1 || (typeof t === "number" && it.last !== null && t > it.last);
    if (typeof t === "number") it.last = t;
    if (!runs) return;
    if (on === it) it.tile.classList.add("is-playing");
    else cmd(it, "pauseVideo"); // 미리 불러온 칸은 첫 화면에서 멈춰 둠
  });
  tiles.forEach(function (t) {
    t.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") start(t); });
    t.addEventListener("pointerleave", function () { if (on && on.tile === t) stop(); });
    // 큰 플레이어를 넘겨 칸의 방송이 바뀌면 영상을 새로 불러옴
    t.addEventListener("hl-swap", function () { if (on && on.tile === t) on = null; drop(item(t)); sync(); });
    t.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) start(t); });
    t.addEventListener("focusout", function () { if (on && on.tile === t && !t.matches(":hover")) stop(); });
  });
  function ready() { loaded = true; sync(); }
  if (document.readyState === "complete") ready();
  else window.addEventListener("load", ready);
  // 로그인 · 화면 전환 · 영상 노출 수 · 화면 폭이 바뀌면 다시 맞춤
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["data-auth", "data-view", "data-hl-count"] });
  matchMedia("(max-width: 767px)").addEventListener("change", sync);
  still.addEventListener("change", sync);
})();

/* 히어로 배경 효과 — Predictive Arc (Originkit) 를 바닐라 WebGL 로 옮김.
   기본은 꺼 둠 — ?fx=on 일 때만 켬. WebGL 이 없거나 셰이더가 실패하면 캔버스만 숨기고 기존 배너 그대로 */
(function () {
  var hero = document.getElementById("hero");
  if (!hero) return;
  // 모바일(767px 이하)에서는 배경 효과를 켜지 않음 — WebGL 자체를 만들지 않아 성능 부담도 없앰
  if (matchMedia("(max-width: 767px)").matches) {
    hero.classList.add("hero--no-fx");
    return;
  }
  var canvases = hero.querySelectorAll(".hero__arc");
  if (new URLSearchParams(location.search).get("fx") !== "on") {
    hero.classList.add("hero--no-fx");
    return;
  }

  // 프리셋 (원본 __originkitPresetProps 를 셰이더 값으로 환산)
  var P = {
    bg: [0, 0, 0],                       // 화면 합성(screen)이라 검정 = 투명
    base: hex("#494FE7"),
    accent: hex("#A4A7F3"),
    high: hex("#494FE7"),
    density: 78,
    dotSize: 137 / 100,
    speed: 100 / 50,
    peak: 100 / 100,
    archHeight: 0 / 100,
    thickness: 206 / 100,
    falloff: 600 / 100,
    pointerRadius: 236,
    pointerStrength: 34 / 100
  };
  var MAX_DPR = 2;

  var VERT = "attribute vec2 a_pos;void main(){gl_Position=vec4(a_pos,0.0,1.0);}";
  var FRAG = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform vec2 uRes;",
    "uniform float uTime,uDpr,uCell,uDot;",
    "uniform float uPeak,uHeight,uThick,uFall;",
    "uniform vec3 uBg,uBase,uAccent,uHigh;",
    "uniform vec2 uMouse;",
    "uniform float uMouseRadius,uMouseStrength;",
    "void main(){",
    "  float cs=max(uCell,2.0);",
    "  vec2 ci=floor(gl_FragCoord.xy/cs);",
    "  vec2 cc=(ci+0.5)*cs;",
    "  float x=cc.x/uDpr;",
    "  float y=(uRes.y-cc.y)/uDpr;",
    "  float w=uRes.x/uDpr;",
    "  float h=uRes.y/uDpr;",
    "  float normX=(x-w*0.5)/(w*0.75);",
    "  float curveY=h*uPeak+normX*normX*(h*uHeight);",
    "  float mdx=x-uMouse.x;",
    "  float influence=uMouseStrength*exp(-(mdx*mdx)/(2.0*uMouseRadius*uMouseRadius+1.0));",
    "  curveY=mix(curveY,uMouse.y,influence);",
    "  float dist=abs(y-curveY);",
    "  float th=(140.0+(1.0-abs(normX))*80.0)*uThick;",
    "  vec3 col=uBg;",
    "  if(dist<th){",
    "    float i=1.0-dist/th;",
    "    float waveX=sin(x*0.015+uTime);",
    "    float waveY=cos(y*0.02+uTime);",
    "    i=i*0.7+waveX*waveY*0.3*i;",
    "    i*=max(0.0,1.0-pow(abs(normX),uFall));",
    "    if(i>0.02){",
    "      float side=uDot*i*uDpr;",
    "      vec2 d=abs(gl_FragCoord.xy-cc);",
    "      float cov=1.0-smoothstep(side*0.5-1.0,side*0.5+1.0,max(d.x,d.y));",
    "      vec3 ink=mix(uBase,uAccent,clamp(pow(i,1.1),0.0,1.0));",
    "      ink=mix(ink,uHigh,smoothstep(0.72,1.0,i));",
    "      col=mix(uBg,ink,cov*clamp(i*1.6,0.0,1.0));",
    "    }",
    "  }",
    "  gl_FragColor=vec4(col,1.0);",
    "}"
  ].join("\n");

  function hex(s) {
    return [1, 3, 5].map(function (k) { return parseInt(s.substr(k, 2), 16) / 255; });
  }

  function setup(canvas) {
    var gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
    if (!gl) return null;
    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error("PredictiveArc shader:", gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    }
    var vs = compile(gl.VERTEX_SHADER, VERT);
    var fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("PredictiveArc link:", gl.getProgramInfoLog(prog));
      return null;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    var locs = {};
    function u(name) {
      if (!(name in locs)) locs[name] = gl.getUniformLocation(prog, name);
      return locs[name];
    }
    gl.uniform3fv(u("uBg"), P.bg);
    gl.uniform3fv(u("uBase"), P.base);
    gl.uniform3fv(u("uAccent"), P.accent);
    gl.uniform3fv(u("uHigh"), P.high);
    gl.uniform1f(u("uPeak"), P.peak);
    gl.uniform1f(u("uHeight"), P.archHeight);
    gl.uniform1f(u("uThick"), P.thickness);
    gl.uniform1f(u("uFall"), P.falloff);
    gl.uniform1f(u("uMouseRadius"), P.pointerRadius);
    return { canvas: canvas, gl: gl, u: u };
  }

  var views = [];
  for (var k = 0; k < canvases.length; k++) {
    var v = setup(canvases[k]);
    if (v) views.push(v);
  }
  if (!views.length) {
    hero.classList.add("hero--no-fx");
    return;
  }

  // 포인터 — 원본은 y 를 아래 기준으로 넘겨 곡선이 커서 반대쪽으로 갔음. 셰이더와 같은 위 기준으로 맞춤
  var ps = { x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0 };
  hero.addEventListener("pointermove", function (e) {
    var r = hero.getBoundingClientRect();
    ps.tx = e.clientX - r.left;
    ps.ty = e.clientY - r.top;
    ps.ta = 1;
  });
  hero.addEventListener("pointerleave", function () { ps.ta = 0; });
  hero.addEventListener("pointercancel", function () { ps.ta = 0; });

  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var raf = 0, last = performance.now(), clock = 0, visible = true;

  function draw(view, dpr) {
    var gl = view.gl, u = view.u, c = view.canvas;
    var bw = Math.max(1, Math.round(c.clientWidth * dpr));
    var bh = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.width !== bw || c.height !== bh) {
      c.width = bw;
      c.height = bh;
    }
    gl.viewport(0, 0, bw, bh);
    var pitch = Math.min(bw, bh) / dpr / P.density;
    gl.uniform2f(u("uRes"), bw, bh);
    gl.uniform1f(u("uTime"), clock);
    gl.uniform1f(u("uDpr"), dpr);
    gl.uniform1f(u("uCell"), Math.max(2, pitch * dpr));
    gl.uniform1f(u("uDot"), pitch * 1.2 * P.dotSize);
    gl.uniform2f(u("uMouse"), ps.x, ps.y);
    gl.uniform1f(u("uMouseStrength"), P.pointerStrength * ps.a);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock = (clock + dt * 0.9 * P.speed) % 6283;
    var posLerp = Math.min(1, dt * 12), actLerp = Math.min(1, dt * 6);
    ps.x += (ps.tx - ps.x) * posLerp;
    ps.y += (ps.ty - ps.y) * posLerp;
    ps.a += (ps.ta - ps.a) * actLerp;
    var dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    for (var k = 0; k < views.length; k++) draw(views[k], dpr);
    raf = visible && !reduced ? requestAnimationFrame(frame) : 0;
  }

  // 화면 밖이거나 탭이 숨겨지면 멈춤
  function resume() {
    if (raf || !visible || reduced || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      visible ? resume() : pause();
    }).observe(hero);
  }
  document.addEventListener("visibilitychange", function () {
    document.hidden ? pause() : resume();
  });
  // 움직임 줄이기 설정이면 정지된 한 프레임만
  if (reduced) {
    frame(performance.now());
    window.addEventListener("resize", function () { frame(performance.now()); });
  } else {
    resume();
  }
})();

/* 광고 배너 "오늘 그만 보기" — PC 상단 배너·모바일 프로모 배너 공용.
   시안 검수용이라 누르면 숨기기만 하고 저장하지 않음 → 새로고침하면 다시 나옴 */
(function () {
  try { localStorage.removeItem("funnation-ad-hidden"); } catch (e) {} // 예전 버전에서 저장한 기록 정리
  var btns = document.querySelectorAll("[data-ad-close]");
  for (var k = 0; k < btns.length; k++) {
    btns[k].addEventListener("click", function () {
      document.documentElement.setAttribute("data-ad", "hidden");
    });
  }
})();

/* 후원 컨텐츠 영상 카드 13장 (assets/donation/v2-NN.mp4) — 올림·포커스 중에만 영상 재생, 설명 문구는 글자마다 지연을 줘 차례로 떠오르게.
   영상 파일이 아직 없는 카드는 재생이 조용히 실패하고 정지 이미지 + 문구만 보임.
   글자 나누기는 흐르는 목록이 카드를 복제하기 전에 해 둠(복제본도 같은 구조) · 이벤트는 목록에 위임 */
(function () {
  var list = document.querySelector(".donation-list");
  if (!list) return;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var splits = list.querySelectorAll("[data-split]");
  for (var s = 0; s < splits.length; s++) {
    var el = splits[s];
    var text = el.textContent.trim();
    var n = 0;
    el.textContent = "";
    text.split(" ").forEach(function (word, wi) {
      if (wi) el.appendChild(document.createTextNode(" "));
      var w = document.createElement("span");
      w.className = "w";
      Array.prototype.forEach.call(word, function (ch) {
        var c = document.createElement("span");
        c.className = "c";
        c.style.setProperty("--i", n++);
        c.textContent = ch;
        w.appendChild(c);
      });
      el.appendChild(w);
    });
  }
  function activate(card, on) {
    if (card.classList.contains("is-active") === on) return;
    card.classList.toggle("is-active", on);
    var video = card.querySelector("video");
    clearTimeout(card._rewind);
    if (on) {
      if (!reduced.matches) {
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      }
    } else {
      // 영상이 사라진 뒤(0.3초) 멈추고 처음으로
      card._rewind = setTimeout(function () {
        video.pause();
        video.currentTime = 0;
      }, 300);
    }
  }
  function cardOf(node) {
    return node && node.closest ? node.closest(".donation-card--video") : null;
  }
  list.addEventListener("mouseover", function (e) {
    var card = cardOf(e.target);
    if (card && !card.contains(e.relatedTarget)) activate(card, true);
  });
  list.addEventListener("mouseout", function (e) {
    var card = cardOf(e.target);
    if (card && !card.contains(e.relatedTarget)) activate(card, false);
  });
  list.addEventListener("focusin", function (e) {
    var card = cardOf(e.target);
    if (card) activate(card, true);
  });
  list.addEventListener("focusout", function (e) {
    var card = cardOf(e.target);
    if (card) activate(card, false);
  });
})();

/* 후원 컨텐츠 카드 — 폭이 좁아 가려지는 카드가 있을 때만 왼쪽으로 계속 흐름.
   카드를 한 벌 복제해 뒤에 붙이고, 한 벌만큼 지나가면 처음 위치로 되돌려 끊김 없이 반복.
   마우스 올림·터치·포커스 중엔 멈추고(손으로 넘기기 가능), 화면 밖·다른 탭·동작 줄이기 설정이면 움직이지 않음 */
(function () {
  var list = document.querySelector(".donation-list");
  if (!list) return;
  var SPEED = 30; // px/초
  var originals = Array.prototype.slice.call(list.children);
  var clones = [];
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var pos = 0, last = 0, raf = 0;
  var paused = false, visible = true, on = false;

  function overflowing() {
    var cs = getComputedStyle(list);
    var room = list.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var first = originals[0], end = originals[originals.length - 1];
    return end.offsetLeft + end.offsetWidth - first.offsetLeft > room + 1;
  }
  // 복제본 첫 카드까지의 거리 = 한 벌 폭(카드 사이 간격 포함)
  function loopWidth() {
    return clones[0].offsetLeft - originals[0].offsetLeft;
  }
  function frame(t) {
    raf = 0;
    if (!running()) return;
    if (last) {
      pos += (t - last) / 1000 * SPEED;
      var w = loopWidth();
      if (pos >= w) pos -= w;
      list.scrollLeft = pos;
    }
    last = t;
    raf = requestAnimationFrame(frame);
  }
  function running() {
    return on && !paused && visible && !reduced.matches && !document.hidden;
  }
  function kick() {
    if (running() && !raf) {
      pos = list.scrollLeft; // 손으로 넘긴 위치에서 이어서
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  }
  function update() {
    var need = overflowing();
    if (need && !on) {
      originals.forEach(function (li) {
        var c = li.cloneNode(true);
        c.setAttribute("aria-hidden", "true");
        if (c.hasAttribute("tabindex")) c.setAttribute("tabindex", "-1");
        list.appendChild(c);
        clones.push(c);
      });
      on = true;
      list.classList.add("is-marquee");
    } else if (!need && on) {
      clones.forEach(function (c) { c.remove(); });
      clones = [];
      on = false;
      list.classList.remove("is-marquee");
      list.scrollLeft = 0;
    }
    kick();
  }

  function pause() { paused = true; }
  function resume() { paused = false; kick(); }
  list.addEventListener("mouseenter", pause);
  list.addEventListener("mouseleave", resume);
  list.addEventListener("touchstart", pause, { passive: true });
  list.addEventListener("touchend", function () { setTimeout(resume, 1500); });
  list.addEventListener("focusin", pause);
  list.addEventListener("focusout", resume);
  // 손으로 넘기다 끝(복제본 구간)에 닿아도 이어지도록 한 벌 폭만큼 되감기
  list.addEventListener("scroll", function () {
    if (on && paused && list.scrollLeft >= loopWidth()) list.scrollLeft -= loopWidth();
  }, { passive: true });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      kick();
    }).observe(list);
  }
  document.addEventListener("visibilitychange", kick);
  if (reduced.addEventListener) reduced.addEventListener("change", kick);
  if ("ResizeObserver" in window) new ResizeObserver(update).observe(list);
  else window.addEventListener("resize", update);
  update();
})();

/* 카테고리 탭(칩) — 누른 탭으로 선택 표시만 옮김. 탭별 콘텐츠 전환은 추후 연동 */
(function () {
  var groups = document.querySelectorAll(".chips");
  for (var g = 0; g < groups.length; g++) {
    (function (group) {
      var buttons = group.querySelectorAll("button");
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].setAttribute("aria-pressed", buttons[i].classList.contains("is-active") ? "true" : "false");
      }
      group.addEventListener("click", function (e) {
        var btn = e.target.closest("button");
        if (!btn || !group.contains(btn) || btn.classList.contains("is-active")) return;
        for (var j = 0; j < buttons.length; j++) {
          buttons[j].classList.remove("is-active");
          buttons[j].setAttribute("aria-pressed", "false");
        }
        btn.classList.add("is-active");
        btn.setAttribute("aria-pressed", "true");
      });
    })(groups[g]);
  }
})();

/* 정렬 칩 (65771:60928) + 정렬 메뉴 (65771:60849) — 칩을 누르면 메뉴, 고르면 칩 글자만 바뀜. 실제 정렬은 추후 연동 */
(function () {
  var sorts = document.querySelectorAll("[data-sort]");
  for (var s = 0; s < sorts.length; s++) {
    (function (wrap) {
      var btn = wrap.querySelector(".sort__btn");
      var pop = wrap.querySelector(".sort__pop");
      var label = wrap.querySelector("[data-sort-label]");
      var items = pop.querySelectorAll(".sort__item");
      function close(focusBtn) {
        if (pop.hidden) return;
        pop.hidden = true;
        btn.setAttribute("aria-expanded", "false");
        if (focusBtn) btn.focus();
      }
      btn.addEventListener("click", function () {
        if (!pop.hidden) return close();
        pop.hidden = false;
        btn.setAttribute("aria-expanded", "true");
      });
      for (var i = 0; i < items.length; i++) {
        items[i].addEventListener("click", function () {
          for (var j = 0; j < items.length; j++) items[j].setAttribute("aria-checked", items[j] === this ? "true" : "false");
          label.textContent = this.textContent;
          close(true);
        });
      }
      document.addEventListener("click", function (e) {
        if (!wrap.contains(e.target)) close();
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !pop.hidden) close(true);
      });
    })(sorts[s]);
  }
})();

/* 크리에이터 카드 하트(옛 팔로우) (65415:42570) — 누를 때마다 빈 하트 ↔ 채운 하트. 서버 연동 전이라 저장하지 않음 */
(function () {
  var btns = document.querySelectorAll("[data-follow]");
  for (var i = 0; i < btns.length; i++) {
    btns[i].addEventListener("click", function () {
      var on = this.getAttribute("aria-pressed") !== "true";
      this.setAttribute("aria-pressed", on ? "true" : "false");
      this.querySelector("img").src = "assets/v2/creator/" + (on ? "heart-on.svg" : "heart.svg");
    });
  }
})();

/* 즐겨찾기 목록 — 방송인 팝오버 · 즐겨찾기 페이지(크리에이터 줄 · 관리 목록)가 함께 쓰는 브라우저 저장 (서버 연동 전).
   저장이 없으면 시안의 10명(favorites.html)으로 시작. 항목 { n: 이름, p: 사진 주소(시안 10명은 없음 — 페이지 원래 그림 사용) } */
window.FunFav = (function () {
  var KEY = "funnation-fav-creators";
  var DEFAULT = ["채이", "김예슬", "한량왕자", "조유정", "큰별TV", "송피아", "부아앙", "차수아", "쎄랑", "장군이TV"];
  var subs = [];

  function list() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (raw === null) return DEFAULT.map(function (n) { return { n: n }; });
    var l;
    try { l = JSON.parse(raw); } catch (e) { l = null; }
    if (!Array.isArray(l)) return DEFAULT.map(function (n) { return { n: n }; });
    // 11-18 판은 이름 문자열만 저장했음 → 시안 10명 + 그때 추가한 이름으로 옮김
    if (l.length && typeof l[0] === "string") {
      var out = DEFAULT.map(function (n) { return { n: n }; });
      l.forEach(function (n) { if (DEFAULT.indexOf(n) < 0) out.push({ n: n }); });
      return out;
    }
    return l.filter(function (x) { return x && typeof x.n === "string"; });
  }
  function save(l) {
    try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {}
    subs.forEach(function (f) { f(); });
  }
  function indexOf(l, name) {
    for (var i = 0; i < l.length; i++) if (l[i].n === name) return i;
    return -1;
  }
  function has(name) { return indexOf(list(), name) >= 0; }
  /* at: 다시 추가할 때 원래 자리(관리 목록에서 해제 → 다시 추가) */
  function add(name, pic, at) {
    var l = list();
    if (indexOf(l, name) >= 0) return;
    var item = { n: name };
    if (pic) item.p = pic;
    if (typeof at === "number" && at >= 0 && at <= l.length) l.splice(at, 0, item);
    else l.push(item);
    save(l);
  }
  function remove(name) {
    var l = list(), i = indexOf(l, name);
    if (i < 0) return -1;
    l.splice(i, 1);
    save(l);
    return i;
  }
  function onChange(f) { subs.push(f); }
  // 다른 탭에서 바꾼 것도 반영
  window.addEventListener("storage", function (e) {
    if (e.key === KEY || e.key === null) subs.forEach(function (f) { f(); });
  });
  return { list: list, has: has, add: add, remove: remove, onChange: onChange };
})();

/* PC LNB 높이 — GNB 는 본문과 함께 올라가므로, 화면에 남은 GNB 만큼만 빼서 LNB 가 늘 화면 아래 끝까지 닿게 */
(function () {
  var last = -1;
  function sync() {
    var h = Math.min(65, Math.max(0, 65 - window.scrollY));
    if (h !== last) document.documentElement.style.setProperty("--gnb-shown", (last = h) + "px");
  }
  window.addEventListener("scroll", sync, { passive: true });
  sync();
})();

/* 차단 목록 — 방송인 팝오버 차단 버튼 · 채팅톡(대화방 ⋮ 차단하기)이 함께 쓰는 브라우저 저장 (서버 연동 전, 2026-11-24). 이름 배열 */
window.FunBlock = (function () {
  var KEY = "funnation-blocked";
  function list() {
    var l = null;
    try { l = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    return Array.isArray(l) ? l.filter(function (x) { return typeof x === "string"; }) : [];
  }
  function save(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} }
  function has(name) { return list().indexOf(name) >= 0; }
  function add(name) { var l = list(); if (l.indexOf(name) < 0) { l.push(name); save(l); } }
  function remove(name) { save(list().filter(function (x) { return x !== name; })); }
  return { list: list, has: has, add: add, remove: remove };
})();

/* 즐겨찾기 페이지 — 크리에이터 줄 · 숫자 · 관리 목록(PC 팝업 · 모바일)을 저장된 목록으로 그림.
   시안 10명은 HTML 의 원래 줄(방송 중 테두리 · LIVE 포함)을 그대로 쓰고, 팝오버로 새로 추가한 사람은 누른 카드의 사진으로 · 방송 중 아님 */
(function () {
  var people = document.querySelector(".fav-people");
  if (!people || !window.FunFav) return;
  var manageLists = document.querySelectorAll(".fav-manage-list");
  var counts = [document.querySelector("[data-fav-count]"), document.querySelector("#fav-manage-mo-title span")];

  function nameIn(li, sel) { var el = li.querySelector(sel); return el ? el.textContent.trim() : ""; }
  function templates(ul, sel) {
    var map = {}, lis = ul.querySelectorAll(":scope > li");
    for (var i = 0; i < lis.length; i++) map[nameIn(lis[i], sel)] = lis[i];
    return map;
  }
  var peopleTpl = templates(people, ".fav-person__name");
  var manageTpl = [];
  for (var m = 0; m < manageLists.length; m++) manageTpl.push(templates(manageLists[m], ".fav-manage__name"));

  function img(cls, src, size) {
    var el = document.createElement("img");
    el.className = cls;
    el.src = src || "assets/v2/favorites/avatar-base.png";
    el.width = size; el.height = size; el.alt = "";
    return el;
  }
  function newPerson(item) {
    var li = document.createElement("li");
    li.innerHTML = '<a class="fav-person" href="station.html"><span class="fav-person__pic"></span><span class="fav-person__name"></span></a>';
    li.querySelector(".fav-person__pic").appendChild(img("fav-person__img", item.p, 96));
    li.querySelector(".fav-person__name").textContent = item.n;
    return li;
  }
  function newManage(item) {
    var li = document.createElement("li");
    li.className = "fav-manage";
    li.innerHTML = '<span class="fav-manage__pic"></span><span class="fav-manage__name"></span><button class="fav-manage__heart" type="button" aria-pressed="true" data-fav-heart><img src="assets/v2/favorites/fav2-heart-24.svg" width="24" height="24" alt=""></button>';
    li.querySelector(".fav-manage__pic").appendChild(img("fav-manage__img", item.p, 48));
    li.querySelector(".fav-manage__name").textContent = item.n;
    li.querySelector("[data-fav-heart]").setAttribute("aria-label", item.n + " 팔로우 취소");
    return li;
  }
  function fill(ul, items, tpl, make) {
    ul.textContent = "";
    items.forEach(function (it) {
      var li = tpl[it.n] ? tpl[it.n].cloneNode(true) : make(it);
      var heart = li.querySelector("[data-fav-heart]");
      if (heart) { heart.setAttribute("aria-pressed", "true"); heart.setAttribute("aria-label", it.n + " 팔로우 취소"); }
      ul.appendChild(li);
    });
  }

  /* 크리에이터 줄 · 숫자는 바로 바꾸고, 관리 목록은 열 때마다 새로 그림 —
     열려 있는 동안 해제한 사람은 빈 하트로 남겨 다시 누를 수 있게 (66390:73855) */
  function renderPeople() {
    var l = FunFav.list();
    fill(people, l, peopleTpl, newPerson);
    counts.forEach(function (c) { if (c) c.textContent = l.length; });
  }
  function renderManage() {
    var l = FunFav.list();
    for (var i = 0; i < manageLists.length; i++) fill(manageLists[i], l, manageTpl[i], newManage);
  }
  window.FunFavPage = { renderManage: renderManage };
  FunFav.onChange(renderPeople);
  renderPeople();
  renderManage();
})();

/* 즐겨찾기 관리 (PC 팝업 66465:76167 · 모바일 목록 화면 66390:73796) — 제목 줄 "즐겨찾기 관리"로 엶.
   PC: 팝업(X · 바깥 · ESC 로 닫힘, 이름 검색). 모바일: 본문 대신 목록 화면(#manage), 앱바 뒤로 가기로 복귀.
   하트를 누르면 즐겨찾기 목록(FunFav)에서 빼고 빈 하트로, 다시 누르면 원래 자리로 (서버 연동 전) */
(function () {
  var open = document.querySelector("[data-fav-manage]");
  var root = document.querySelector("[data-fav-view]");
  var modal = document.getElementById("fav-manage-modal");
  if (!open || !root || !modal) return;
  var view = root.querySelector(".fav-manage-view");
  var mobile = matchMedia("(max-width: 767px)");
  var search = modal.querySelector("[data-fav-search]");
  var empty = modal.querySelector("[data-fav-empty]");
  var moTitle = document.getElementById("mo-title");
  var moTitleMain = moTitle ? moTitle.textContent : "";

  function setModal(on) {
    if (on && window.FunFavPage) FunFavPage.renderManage();
    modal.hidden = !on;
    if (on) { search.value = ""; filter(""); search.focus(); }
    else open.focus();
  }
  function setView() {
    var on = location.hash === "#manage" && mobile.matches;
    if (on && view.hidden && window.FunFavPage) FunFavPage.renderManage();
    root.setAttribute("data-fav-view", on ? "manage" : "main");
    view.hidden = !on;
    // 모바일 앱바 제목 — 목록 화면은 "목록 관리" (66390:73956)
    if (moTitle) moTitle.textContent = on ? "목록 관리" : moTitleMain;
    if (on) window.scrollTo(0, 0);
  }
  function filter(q) {
    var rows = modal.querySelectorAll(".fav-manage"), shown = 0;
    q = q.trim().toLowerCase();
    for (var i = 0; i < rows.length; i++) {
      var hit = !q || rows[i].querySelector(".fav-manage__name").textContent.toLowerCase().indexOf(q) > -1;
      rows[i].hidden = !hit;
      if (hit) shown++;
    }
    empty.hidden = shown > 0;
  }

  open.addEventListener("click", function () {
    if (mobile.matches) location.hash = "manage";
    else setModal(true);
  });
  modal.addEventListener("click", function (e) {
    if (e.target === modal || e.target.closest("[data-fav-close]")) setModal(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) setModal(false);
  });
  search.addEventListener("input", function () { filter(search.value); });
  document.addEventListener("click", function (e) {
    var heart = e.target.closest("[data-fav-heart]");
    if (!heart) return;
    var on = heart.getAttribute("aria-pressed") !== "true";
    heart.setAttribute("aria-pressed", on ? "true" : "false");
    var name = heart.closest(".fav-manage").querySelector(".fav-manage__name").textContent.trim();
    heart.setAttribute("aria-label", name + (on ? " 팔로우 취소" : " 다시 팔로우"));
    if (!window.FunFav) return;
    if (on) {
      var img = heart.closest(".fav-manage").querySelector(".fav-manage__img");
      var at = heart.hasAttribute("data-fav-at") ? +heart.getAttribute("data-fav-at") : undefined;
      FunFav.add(name, img && img.getAttribute("src").indexOf("assets/v2/favorites/fav2-") !== 0 ? img.getAttribute("src") : null, at);
    } else {
      heart.setAttribute("data-fav-at", FunFav.remove(name));
    }
  });
  // 모바일 목록 화면에서 앱바 뒤로 가기 → 즐겨찾기 본문으로
  document.addEventListener("click", function (e) {
    if (root.getAttribute("data-fav-view") !== "manage") return;
    if (e.target.closest(".mo-appbar [data-login-back]")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      history.back();
    }
  }, true);
  window.addEventListener("hashchange", setView);
  mobile.addEventListener("change", function () {
    setView();
    if (mobile.matches && !modal.hidden) setModal(false);
  });
  setView();
})();

/* 크리에이터 찾기 모바일 2뎁스 정렬 탭 — PC 정렬 칩과 같은 선택 상태 (목록 정렬은 서버 연동 전) */
(function () {
  var tabs = document.querySelectorAll("[data-creator-sort]");
  var chips = document.querySelectorAll(".creators-chips button");
  if (!tabs.length || !chips.length) return;
  function sync() {
    for (var i = 0; i < tabs.length; i++) {
      var on = chips[+tabs[i].getAttribute("data-creator-sort")].classList.contains("is-active");
      tabs[i].classList.toggle("subnav__tab--active", on);
      tabs[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }
  for (var t = 0; t < tabs.length; t++) {
    tabs[t].addEventListener("click", function () {
      chips[+this.getAttribute("data-creator-sort")].click();
    });
  }
  for (var c = 0; c < chips.length; c++) chips[c].addEventListener("click", function () { setTimeout(sync); });
  sync();
})();

/* 라이브 방송 서브탭 — 인기라이브 ↔ 전체라이브(64586:116579) 화면 전환.
   새로고침 없이 바꾸고 주소에 ?tab=all 을 남겨 공유·새로고침해도 같은 탭이 열림 */
(function () {
  var tabs = document.querySelectorAll("[data-live-tab]");
  var views = document.querySelectorAll("[data-live-view]");
  if (!tabs.length || !views.length) return;

  function show(name) {
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute("data-live-tab") === name;
      tabs[i].classList.toggle("subnav__tab--active", on);
      if (on) tabs[i].setAttribute("aria-current", "page");
      else tabs[i].removeAttribute("aria-current");
    }
    for (var j = 0; j < views.length; j++) {
      views[j].hidden = views[j].getAttribute("data-live-view") !== name;
    }
  }

  var params = new URLSearchParams(location.search);
  show(params.get("tab") === "all" ? "all" : "popular");

  for (var k = 0; k < tabs.length; k++) {
    tabs[k].addEventListener("click", function (e) {
      e.preventDefault();
      var name = this.getAttribute("data-live-tab");
      show(name);
      var p = new URLSearchParams(location.search);
      if (name === "all") p.set("tab", "all");
      else p.delete("tab");
      var q = p.toString();
      history.replaceState(history.state, "", location.pathname + (q ? "?" + q : "") + location.hash);
      window.scrollTo(0, 0);
    });
  }
})();

/* 회원가입 (64454:202039) — 주소 #signup 일 때 본문 대신 표시. 로그인 화면의 "회원가입" 링크로 열림.
   약관동의 → 본인인증 → 정보입력 → 가입완료 4단계는 주소를 바꾸지 않고 화면 안에서 넘김.
   앱바 뒤로 가기: 2·3단계는 이전 단계, 1·4단계는 회원가입 닫기. 서버 연동 전 데모라 입력값은 저장하지 않음 */
(function () {
  var root = document.documentElement;
  var view = document.getElementById("signup-view");
  if (!view) return;
  var moTitle = document.getElementById("mo-title");
  var pages = view.querySelectorAll("[data-signup-step]");
  var steps = view.querySelectorAll(".steps__item");
  var form = document.getElementById("signup-form");
  var step = 1;
  // 비밀번호 보기 — 버튼마다 같은 칸의 입력값을 보이고 숨김
  var reveals = form.querySelectorAll(".sfield__reveal");
  function setReveal(btn, show) {
    var input = btn.parentNode.querySelector(".sfield__input");
    var label = btn.getAttribute("aria-label").replace(/ (보기|숨기기)$/, "");
    input.type = show ? "text" : "password";
    btn.setAttribute("aria-pressed", show ? "true" : "false");
    btn.setAttribute("aria-label", label + (show ? " 숨기기" : " 보기"));
  }
  for (var rv = 0; rv < reveals.length; rv++) {
    reveals[rv].addEventListener("mousedown", function (e) { e.preventDefault(); });
    reveals[rv].addEventListener("click", function () {
      setReveal(this, this.getAttribute("aria-pressed") !== "true");
    });
  }
  var pushed = false;

  function isOpen() {
    return location.hash === "#signup" && root.getAttribute("data-auth") === "out";
  }
  function setStep(n) {
    step = n;
    view.setAttribute("data-step", n);
    for (var i = 0; i < pages.length; i++) pages[i].hidden = +pages[i].getAttribute("data-signup-step") !== n;
    for (var j = 0; j < steps.length; j++) {
      steps[j].classList.toggle("is-reached", j < n);
      steps[j].classList.toggle("is-current", j === n - 1);
      steps[j].classList.toggle("is-passed", j < n - 1);
      if (j === n - 1) steps[j].setAttribute("aria-current", "step");
      else steps[j].removeAttribute("aria-current");
    }
    window.scrollTo(0, 0);
  }
  function reset() {
    var inputs = view.querySelectorAll("input");
    for (var i = 0; i < inputs.length; i++) {
      if (inputs[i].type === "checkbox" || inputs[i].type === "radio") inputs[i].checked = false;
      else inputs[i].value = "";
    }
    dupChecked.id = dupChecked.nickname = false;
    view.querySelector(".verified").hidden = true;
    for (var r = 0; r < reveals.length; r++) setReveal(reveals[r], false);
    var fs = form.querySelectorAll(".sfield");
    for (var k = 0; k < fs.length; k++) setMsg(fs[k], null);
    syncTerms();
    syncVerify();
    setStep(1);
  }
  function render() {
    var open = isOpen();
    var was = root.getAttribute("data-view") === "signup";
    view.hidden = !open;
    if (open) {
      if (!was) reset();
      root.setAttribute("data-view", "signup");
      moTitle.textContent = "회원가입";
    } else if (was) {
      root.removeAttribute("data-view");
      moTitle.innerHTML = moTitle.getAttribute("data-page-title");
    }
    // 하단 내비 "내 정보" 선택은 아래 하단 내비 내 정보 코드가 data-view 를 보고 맞춤
  }
  function close() {
    if (location.hash !== "#signup") return;
    if (pushed) {
      pushed = false;
      history.back();
    } else {
      history.replaceState(null, "", location.pathname + location.search);
      render();
    }
  }

  var opens = document.querySelectorAll("[data-signup-open]");
  for (var o = 0; o < opens.length; o++) opens[o].addEventListener("click", function (e) {
    e.preventDefault();
    if (location.hash !== "#signup") {
      location.hash = "signup";
      pushed = true;
    }
  });
  window.addEventListener("hashchange", function () {
    if (location.hash !== "#signup") pushed = false;
    render();
  });
  new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ["data-auth"] });

  // PC 머리 줄 — 모바일 앱바처럼 "← 회원가입"(시안 65257:142469). 18개 페이지 HTML 을 고치지 않게 여기서 감쌈.
  // 뒤로 버튼은 앱바 뒤로와 같은 data-login-back 이라 아래 처리(2 · 3단계는 이전 단계, 그 밖은 닫기)를 같이 씀
  var suTitle = view.querySelector(".signup__title");
  if (suTitle && !view.querySelector(".signup__bar")) {
    var suBar = document.createElement("div");
    suBar.className = "signup__bar";
    suBar.innerHTML = '<button class="signup__back" type="button" data-login-back aria-label="뒤로 가기"><img src="assets/mo/appbar-back.svg" width="24" height="24" alt=""></button>';
    suTitle.parentNode.insertBefore(suBar, suTitle);
    suBar.appendChild(suTitle);
    // 오른쪽 언어 선택 — 셀렉트 박스 모양(2026-11-30 사용자 요청), 모바일 앱바 "🌐 한국어 ⌄"와 같은 언어 팝업
    var suLang = document.createElement("button");
    suLang.type = "button";
    suLang.className = "signup__lang";
    suLang.setAttribute("aria-label", "언어 변경");
    suLang.setAttribute("aria-haspopup", "menu");
    suLang.setAttribute("aria-expanded", "false");
    suLang.setAttribute("aria-controls", "lang-pop");
    suLang.setAttribute("data-lang-btn", "");
    suLang.innerHTML = '<img src="assets/mo/appbar-lang.svg" width="18" height="18" alt=""><span data-lang-label>한국어</span>' +
      '<svg class="signup__lang-chev" width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M11.77 12.83l3.82-3.82a.83.83 0 0 0-1.18-1.18l-3.82 3.84a.83.83 0 0 1-1.18 0L5.59 7.83a.83.83 0 1 0-1.18 1.18l3.82 3.82a2.5 2.5 0 0 0 3.54 0z"/></svg>';
    suBar.appendChild(suLang);
  }

  // 모바일 앱바 오른쪽 언어 선택 "🌐 한국어 ⌄" (Figma 65257:142469 우측 메뉴, 2026-11-30) — 회원가입 화면에서만 보임(CSS).
  // data-lang-btn 이라 아래 언어 팝업 코드가 같이 엶, 고른 언어 이름은 data-lang-label 에 반영
  var moSide = document.querySelectorAll(".mo-appbar .mo-appbar__side");
  if (moSide.length && !document.querySelector(".mo-appbar__langsel")) {
    var ls = document.createElement("button");
    ls.type = "button";
    ls.className = "mo-appbar__langsel";
    ls.setAttribute("aria-label", "언어 변경");
    ls.setAttribute("aria-haspopup", "menu");
    ls.setAttribute("aria-expanded", "false");
    ls.setAttribute("aria-controls", "lang-pop");
    ls.setAttribute("data-lang-btn", "");
    ls.innerHTML = '<img src="assets/mo/appbar-lang.svg" width="24" height="24" alt="">' +
      '<span class="mo-appbar__langsel-text"><span data-lang-label>한국어</span>' +
      '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M11.77 12.83l3.82-3.82a.83.83 0 0 0-1.18-1.18l-3.82 3.84a.83.83 0 0 1-1.18 0L5.59 7.83a.83.83 0 1 0-1.18 1.18l3.82 3.82a2.5 2.5 0 0 0 3.54 0z"/></svg></span>';
    moSide[moSide.length - 1].appendChild(ls);
  }

  // 앱바 뒤로 가기
  var backs = document.querySelectorAll("[data-login-back]");
  for (var b = 0; b < backs.length; b++) backs[b].addEventListener("click", function (e) {
    if (root.getAttribute("data-view") !== "signup") return;
    e.preventDefault();
    if (step === 2 || step === 3) setStep(step - 1);
    else close();
  });
  var prevs = view.querySelectorAll("[data-signup-prev]");
  for (var p = 0; p < prevs.length; p++) prevs[p].addEventListener("click", function () { setStep(step - 1); });

  /* 1. 약관 — 전체 동의는 전부 켜고 끔, 필수 4개가 모두 켜져야 다음 */
  var all = view.querySelector("[data-terms-all]");
  var terms = view.querySelectorAll("[data-terms]");
  var next1 = pages[0].querySelector("[data-signup-next]");
  function syncTerms() {
    var every = true, required = true;
    for (var i = 0; i < terms.length; i++) {
      if (!terms[i].checked) {
        every = false;
        if (terms[i].required) required = false;
      }
    }
    all.checked = every;
    next1.disabled = !required;
  }
  all.addEventListener("change", function () {
    for (var i = 0; i < terms.length; i++) terms[i].checked = all.checked;
    syncTerms();
  });
  for (var t = 0; t < terms.length; t++) terms[t].addEventListener("change", syncTerms);
  next1.addEventListener("click", function () { setStep(2); });

  /* 2. 본인인증 — 수단을 고르면 다음. 데모: 실제 인증 창 없이 바로 인증 완료로 표시 */
  var methods = view.querySelectorAll('input[name="verify"]');
  var next2 = pages[1].querySelector("[data-signup-next]");
  var verified = view.querySelector(".verified");
  function syncVerify() {
    var picked = false;
    for (var i = 0; i < methods.length; i++) if (methods[i].checked) picked = methods[i].value;
    next2.disabled = !picked;
    verified.hidden = !picked;
    // 데모 문구 — 휴대폰은 번호, 신분증은 신분증 인증 완료
    if (picked) verified.querySelector("span").textContent = picked === "id" ? "김펀네 · 신분증 인증 완료" : "김펀네 · 010-****-1234 인증 완료";
  }
  for (var m = 0; m < methods.length; m++) methods[m].addEventListener("change", syncVerify);
  next2.addEventListener("click", function () {
    setStep(3);
    form.elements.id.focus({ preventScroll: true });
  });

  /* 3. 정보 입력 — 칸을 벗어날 때와 가입하기를 누를 때 검사 */
  // 아이디·닉네임은 중복 확인을 눌러야 통과. 값을 고치면 다시 확인
  var dupChecked = { id: false, nickname: false };
  var TAKEN = { // 데모용 이미 쓰는 값
    id: ["admin", "funnation", "test", "guest"],
    nickname: ["펀네", "운영자", "관리자"]
  };
  var RULES = {
    id: function (v) {
      if (!v) return "아이디를 입력해주세요.";
      if (!/^[a-z0-9]{4,16}$/.test(v)) return "영문 소문자, 숫자 4~16자로 입력해주세요.";
      if (!dupChecked.id) return "아이디 중복 확인을 해주세요.";
      return "";
    },
    password: function (v) {
      if (!v) return "비밀번호를 입력해주세요.";
      if (v.length < 8 || !/[A-Za-z]/.test(v) || !/[0-9]/.test(v) || !/[^A-Za-z0-9]/.test(v))
        return "영문·숫자·특수문자를 모두 포함해 8~20자로 입력해주세요.";
      return "";
    },
    password2: function (v) {
      if (!v) return "비밀번호를 한 번 더 입력해주세요.";
      if (v !== form.elements.password.value) return "비밀번호가 일치하지 않아요.";
      return "";
    },
    nickname: function (v) {
      if (!v) return "닉네임을 입력해주세요.";
      if (!/^[가-힣A-Za-z0-9]{2,10}$/.test(v)) return "한글, 영문, 숫자 2~10자로 입력해주세요.";
      if (!dupChecked.nickname) return "닉네임 중복 확인을 해주세요.";
      return "";
    },
    email: function (v) {
      if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "이메일 형식이 올바르지 않아요.";
      return "";
    }
  };
  var OK = {
    id: "사용 가능한 아이디예요.",
    password: "사용 가능한 비밀번호예요.",
    password2: "비밀번호가 일치해요.",
    nickname: "사용 가능한 닉네임이에요."
  };
  var hints = {};
  var sfields = form.querySelectorAll(".sfield");
  for (var h = 0; h < sfields.length; h++) {
    var msg = sfields[h].querySelector(".sfield__msg");
    hints[sfields[h].querySelector("input").name] = msg.textContent;
  }
  // state: null = 안내 문구, "error" = 빨강, "ok" = 파랑
  function setMsg(field, state, text) {
    var input = field.querySelector("input");
    var msg = field.querySelector(".sfield__msg");
    field.classList.toggle("is-error", state === "error");
    field.classList.toggle("is-ok", state === "ok");
    if (state === "error") input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    msg.textContent = text != null ? text : hints[input.name];
  }
  function check(input) {
    var field = input.closest(".sfield");
    // 비밀번호는 공백도 문자로 취급, 나머지는 앞뒤 공백 무시
    var v = input.name.indexOf("password") === 0 ? input.value : input.value.trim();
    var err = RULES[input.name](v);
    if (err) setMsg(field, "error", err);
    else if (OK[input.name] && input.value) setMsg(field, "ok", OK[input.name]);
    else setMsg(field, null);
    return !err;
  }
  var inputs = form.querySelectorAll(".sfield__input");
  // 아래 버튼을 누르는 중이면 칸을 벗어날 때 검사하지 않음 — 문구가 새로 생겨 버튼이 밀리면 클릭이 빠짐.
  // 다음은 누를 때 전체를 검사하고, 뒤로가기는 검사할 필요 없음
  var pressing = false;
  var actions3 = form.querySelector(".signup__actions");
  actions3.addEventListener("pointerdown", function () { pressing = true; });
  document.addEventListener("pointerup", function () { pressing = false; });
  document.addEventListener("pointercancel", function () { pressing = false; });
  for (var q = 0; q < inputs.length; q++) {
    inputs[q].addEventListener("blur", function () {
      // 비어 있는 칸을 그냥 지나칠 땐 혼내지 않음
      if (this.value && !pressing) check(this);
    });
    inputs[q].addEventListener("input", function () {
      var field = this.closest(".sfield");
      if (this.name in dupChecked) dupChecked[this.name] = false;
      if (field.classList.contains("is-error")) check(this);
      if (this.name === "password" && form.elements.password2.value) check(form.elements.password2);
    });
  }
  // 중복 확인 — 형식이 맞으면 데모 목록과 비교
  var dups = view.querySelectorAll("[data-dup-check]");
  for (var u = 0; u < dups.length; u++) dups[u].addEventListener("click", function () {
    var name = this.getAttribute("data-dup-check");
    var input = form.elements[name];
    var field = input.closest(".sfield");
    var v = input.value.trim();
    dupChecked[name] = true; // 형식 검사만 보려고 잠시 통과로 둠
    var err = RULES[name](v);
    dupChecked[name] = false;
    if (!err && TAKEN[name].indexOf(v) !== -1)
      err = name === "id" ? "이미 사용 중인 아이디예요." : "이미 사용 중인 닉네임이에요.";
    if (err) {
      setMsg(field, "error", err);
      input.focus();
      return;
    }
    dupChecked[name] = true;
    setMsg(field, "ok", OK[name]);
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    // 시안 확인용: 필수 칸이 모두 채워져 있으면 형식·중복 확인 오류가 있어도 다음으로 넘김
    var filled = true;
    for (var f = 0; f < inputs.length; f++) {
      if (inputs[f].required && !inputs[f].value) filled = false;
    }
    if (filled) { finish(); return; }
    var first = null;
    for (var i = 0; i < inputs.length; i++) {
      if (!check(inputs[i]) && !first) first = inputs[i];
    }
    if (first) { first.focus(); return; }
    finish();
  });

  /* 4. 가입 완료 — 시작하기를 누르면 로그인 상태로 홈 화면 */
  function finish() {
    setStep(4);
  }
  view.querySelector("[data-signup-finish]").addEventListener("click", function () {
    history.replaceState(null, "", location.pathname + location.search);
    pushed = false;
    root.setAttribute("data-auth", "in");
    try { localStorage.setItem("funnation-auth", "in"); } catch (e) {}
    render();
    window.scrollTo(0, 0);
  });

  render();
})();

/* 홈 · 라이브 방송 — 방송/영상 썸네일을 누르면 영상 상세(watch.html)로 이동.
   펀네이션 라이브(fun-live.html)와 홈의 펀네이션 라이브 섹션(data-watch)은 자체 스트리밍 상세(fun-watch.html)로.
   서버 연동 전이라 어떤 썸네일이든 같은 데모 영상을 연다. 광고 카드는 제외 */
(function () {
  var thumbs = document.querySelectorAll(".card:not(.card--ad) .card__thumb, .vod-card .vod-card__thumb");
  for (var i = 0; i < thumbs.length; i++) {
    var card = thumbs[i].closest(".card, .vod-card");
    var title = card && card.querySelector(".card__title, .vod-card__title");
    thumbs[i].setAttribute("role", "link");
    thumbs[i].setAttribute("tabindex", "0");
    thumbs[i].setAttribute("aria-label", (title ? title.textContent.trim() + " " : "") + "영상 보기");
    thumbs[i].classList.add("is-link");
    thumbs[i].addEventListener("click", go);
    thumbs[i].addEventListener("keydown", function (e) {
      if (e.key === "Enter") go.call(this);
    });
    // 제목도 썸네일과 같은 곳으로 (2026-11-24 사용자 요청)
    if (title) {
      title.setAttribute("role", "link");
      title.setAttribute("tabindex", "0");
      title.classList.add("is-link");
      title._thumb = thumbs[i];
      title.addEventListener("click", function () { go.call(this._thumb); });
      title.addEventListener("keydown", function (e) { if (e.key === "Enter") go.call(this._thumb); });
    }
  }
  // 팔로우 카드 — 제목도 썸네일 링크로
  var favTitles = document.querySelectorAll(".fav-card__title");
  for (var f = 0; f < favTitles.length; f++) {
    var fc = favTitles[f].closest(".fav-card");
    var link = fc && fc.querySelector("a.fav-card__thumb");
    if (!link) continue;
    favTitles[f].setAttribute("role", "link");
    favTitles[f].setAttribute("tabindex", "0");
    favTitles[f].classList.add("is-link");
    favTitles[f]._href = link.getAttribute("href");
    favTitles[f].addEventListener("click", function () { location.href = this._href; });
    favTitles[f].addEventListener("keydown", function (e) { if (e.key === "Enter") location.href = this._href; });
  }
  var target = /fun-live\.html$/.test(location.pathname) ? "fun-watch.html" : "watch.html";
  function go() {
    var area = this.closest("[data-watch]");
    // 세로 썸네일은 영상 상세를 세로 레이아웃으로 (YouTube 상세만)
    var vertical = !area && target === "watch.html" && this.classList.contains("thumb--vertical");
    location.href = area ? area.getAttribute("data-watch") : target + (vertical ? "?orient=vertical" : "");
  }
})();

/* 영상 상세 ver.3 (64795:14999) — 채팅 · 후원 패널 4종. 서버 연동 전 데모라 보내거나 결제하지 않음
   펀네이션 라이브 상세(.fwatch)도 같은 후원 패널(후원 · 시그니처)을 써서 이 부분을 함께 씀 */
(function () {
  var root = document.documentElement;
  var watch = document.querySelector(".watch, .fwatch");
  if (!watch) return;

  /* YouTube 임베드 — 영상 ID 는 .watch 의 data-yt-id. 라이브 채팅은 embed_domain 이 지금 주소의 도메인과 같아야 하고
     라이브 · 최초 공개 영상에서만 보임. file:// 로 열면 YouTube 가 막아 안내 문구를 보여줌 */
  // 가로 · 세로 — ?orient=vertical 이면 세로 레이아웃, 세로 데모 영상 ID 가 있으면 그 영상으로
  var vertical = /[?&]orient=vertical(&|$)/.test(location.search) && watch.hasAttribute("data-orient");
  if (vertical) watch.setAttribute("data-orient", "portrait");
  var ytId = (vertical && watch.getAttribute("data-yt-id-vertical")) || watch.getAttribute("data-yt-id");
  watch.setAttribute("data-yt-current", ytId); // 더보기 메뉴(YouTube에서 보기 · 채팅 새 창)가 씀
  var player = watch.querySelector("[data-yt-player]");
  var ytChat = watch.querySelector("[data-yt-chat]");
  var host = location.hostname;
  // YouTube 상세(watch.html)에만 있음 — 펀네이션 라이브 상세는 자체 플레이어
  if (player) {
    // 파일로 열면 Referer 가 없어 YouTube 가 "동영상 플레이어 구성 오류(153)" 를 냄 → 플레이어 · 채팅 대신 안내 문구
    if (location.protocol === "file:" || !host) {
      player.hidden = true;
      ytChat.hidden = true;
      watch.querySelector("[data-yt-player-off]").hidden = false;
      watch.querySelector("[data-yt-chat-off]").hidden = false;
    } else {
      player.src = "https://www.youtube.com/embed/" + ytId + "?autoplay=1&mute=1&playsinline=1&origin=" + encodeURIComponent(location.origin);
    }
    function chatSrc() {
      var dark = root.getAttribute("data-theme") !== "light";
      return "https://www.youtube.com/live_chat?v=" + ytId + "&embed_domain=" + encodeURIComponent(host) + (dark ? "&dark_theme=1" : "");
    }
    if (!ytChat.hidden) {
      ytChat.src = chatSrc();
      // 테마를 바꾸면 채팅도 같은 테마로 다시 불러옴
      new MutationObserver(function () {
        var next = chatSrc();
        if (ytChat.src !== next) ytChat.src = next;
      }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    }
  }

  /* 채팅 ↔ 후원하기 탭 — 후원하기는 종류 탭(일반후원·시그니처·영상·미션) + 패널, 마지막에 고른 종류를 기억.
     show(null) 은 채팅으로 돌아감 */
  var chat = document.getElementById("wchat");
  var modeTabs = watch.querySelectorAll("[data-chat-tab]");
  var tabs = watch.querySelectorAll("[data-donate]");
  var panels = watch.querySelectorAll("[data-donate-panel]");
  var current = null;
  var lastKind = "general";
  function show(key) {
    current = key;
    if (key && key !== "settings") lastKind = key;
    var mode = key === "settings" ? "settings" : key ? "donate" : "chat";
    chat.setAttribute("data-mode", mode);
    for (var m = 0; m < modeTabs.length; m++) modeTabs[m].setAttribute("aria-selected", modeTabs[m].getAttribute("data-chat-tab") === mode ? "true" : "false");
    for (var i = 0; i < panels.length; i++) panels[i].hidden = panels[i].getAttribute("data-donate-panel") !== key;
    // 모바일 YouTube 상세는 탭(role=tab), 나머지는 눌림 버튼
    for (var j = 0; j < tabs.length; j++) tabs[j].setAttribute(tabs[j].getAttribute("role") === "tab" ? "aria-selected" : "aria-pressed", tabs[j].getAttribute("data-donate") === key ? "true" : "false");
    // 펀네이션 라이브 상세 — 채팅 보이스(후원 팝오버 안에서 여는 목록)는 패널이 바뀌면 함께 닫음
    var voice = document.getElementById("fvoice");
    if (voice) voice.hidden = true;
  }
  window.funDonateShow = show;
  window.funDonateCurrent = function () { return current; };
  var modeBtns = watch.querySelectorAll("[data-chat-tab]");
  for (var b = 0; b < modeBtns.length; b++) modeBtns[b].addEventListener("click", function () {
    var tab = this.getAttribute("data-chat-tab");
    show(tab === "donate" ? lastKind : tab === "settings" ? "settings" : null);
  });

  /* 채팅 설정 (fun-watch 66076:95140 · watch 66098:114862) — 글자 크기 · 칭호 배지는 하나만 선택,
     설정 저장은 채팅 탭으로 돌아감 (저장 동작은 시안에 없어 화면 상태만). 펀네이션 라이브는 아래에서 채팅 글자 크기도 바꿈 */
  watch.addEventListener("click", function (e) {
    var pick = e.target.closest("[data-fset-size], [data-fchat-size], [data-fset-badge]");
    if (pick && pick.closest(".fset")) {
      var group = pick.parentNode.children;
      for (var i = 0; i < group.length; i++) group[i].setAttribute("aria-pressed", group[i] === pick ? "true" : "false");
      var label = pick.closest(".dbox").querySelector("[data-fset-size-label]");
      if (label && !pick.hasAttribute("data-fset-badge")) label.textContent = pick.getAttribute("aria-label");
      // YouTube 상세 — 채팅 칸 전체 배율 (1 · 1.15 · 1.3)
      var zoom = pick.getAttribute("data-fset-size");
      if (zoom) chat.style.setProperty("--chat-zoom", zoom);
    }
    if (e.target.closest("[data-fset-save]")) watch.querySelector('[data-chat-tab="chat"]').click();
  });
  // data-donate-toggle 버튼(펀네이션 라이브 상세의 후원 · 시그니처 · 설정)은 열린 패널을 다시 누르면 닫음
  for (var k = 0; k < tabs.length; k++) tabs[k].addEventListener("click", function () {
    var key = this.getAttribute("data-donate");
    show(this.hasAttribute("data-donate-toggle") && current === key ? null : key);
  });
  // 패널 X · ESC — 닫고 채팅으로 (후원 실패 창이 떠 있으면 그 창이 먼저 ESC 를 받음)
  watch.addEventListener("click", function (e) {
    if (e.target.closest("[data-donate-close]")) show(null);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !current || !watch.querySelector("[data-donate-close]")) return;
    var opener = watch.querySelector('[data-donate="' + current + '"][data-donate-toggle]');
    show(null);
    if (opener) opener.focus();
  });

  // 글자 수 표시 (0/200) — 200자를 넘겨 입력할 수 있고, 넘으면 오류 문구로 알림
  var counted = watch.querySelectorAll("[data-count]");
  for (var n = 0; n < counted.length; n++) counted[n].addEventListener("input", function () {
    var box = this.closest(".dmsg__box, .dmission__field, .dmis__field");
    box.querySelector(".dmsg__count, .dmission__count, .dmis__count").textContent = this.value.length + "/" + (this.getAttribute("data-max") || 200);
  });

  // 익명 — 켜면 닉네임 자리에 "익명"
  var anons = watch.querySelectorAll("[data-donate-anon]");
  var NICK0 = "토비라마", nick = NICK0;
  for (var a = 0; a < anons.length; a++) anons[a].addEventListener("change", function () {
    var m = this.closest(".dmsg");
    m.querySelector("[data-donate-nick]").textContent = this.checked ? "익명" : nick;
    m.classList.toggle("is-anon", this.checked);
  });
  // 후원 닉네임 바꾸기 (2026-11-26 사용자 요청) — 이름 옆 연필(아바타 액션 Edit 의 연필)을 누르면 입력칸으로, 기본값은 닉네임.
  // Enter · 칸 밖으로 나가면 저장(비우면 기본 닉네임), Esc 는 취소. 일반 후원 · 시그니처 두 칸이 같은 이름을 씀 [서버 연동 전]
  function nickEdit(m, on, save) {
    var nameEl = m.querySelector("[data-donate-nick]"), input = m.querySelector("[data-donate-nickin]");
    if (on) {
      input.value = nick; input.hidden = false; nameEl.hidden = true; m.classList.add("is-nick-edit");
      input.focus(); input.select(); return;
    }
    if (input.hidden) return;
    if (save) {
      nick = input.value.trim() || NICK0;
      var all = watch.querySelectorAll(".dmsg");
      for (var k = 0; k < all.length; k++) if (!all[k].classList.contains("is-anon")) all[k].querySelector("[data-donate-nick]").textContent = nick;
    }
    input.hidden = true; nameEl.hidden = false; m.classList.remove("is-nick-edit");
  }
  // 연필뿐 아니라 이름을 눌러도 바꾸기 (같은 날 사용자 요청)
  var nickBtns = watch.querySelectorAll("[data-donate-nickedit], [data-donate-nick]");
  for (var nb = 0; nb < nickBtns.length; nb++) nickBtns[nb].addEventListener("click", function () {
    var m = this.closest(".dmsg"), anon = m.querySelector("[data-donate-anon]");
    if (anon && anon.checked) { anon.checked = false; anon.dispatchEvent(new Event("change")); }
    nickEdit(m, true);
  });
  var nickIns = watch.querySelectorAll("[data-donate-nickin]");
  for (var ni = 0; ni < nickIns.length; ni++) {
    nickIns[ni].addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); nickEdit(this.closest(".dmsg"), false, true); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); nickEdit(this.closest(".dmsg"), false, false); }
    });
    nickIns[ni].addEventListener("blur", function () { nickEdit(this.closest(".dmsg"), false, true); });
  }

  // 음성 읽기 켜기/끄기 · 목소리 바꾸기
  var VOICES = ["야옹이", "유나", "민준", "서연"];
  var vols = watch.querySelectorAll("[data-donate-vol]");
  for (var v = 0; v < vols.length; v++) vols[v].addEventListener("click", function () {
    var on = this.getAttribute("aria-pressed") !== "true";
    this.setAttribute("aria-pressed", on ? "true" : "false");
  });
  var voices = watch.querySelectorAll("[data-donate-voice]");
  for (var w = 0; w < voices.length; w++) voices[w].addEventListener("click", function () {
    if (this.hasAttribute("aria-controls")) return; // 펀네이션 라이브 상세는 채팅 보이스 목록을 엶 (아래 펀네이션 라이브 코드)
    var label = this.querySelector("span");
    label.textContent = VOICES[(VOICES.indexOf(label.textContent) + 1) % VOICES.length];
  });

  /* 후원 금액 — 숫자만 받아 천 단위 쉼표, 칩은 더하기, 전액은 내 펀캐시 전부. 0원이면 지우기 버튼 숨김 */
  var BALANCE = 100000;
  function fmt(n) { return n.toLocaleString("ko-KR"); }
  function setAmount(input, n, typing) {
    input.value = n || !typing ? fmt(n) : "";
    input.closest(".damount__box").classList.toggle("is-empty", !n);
  }
  function amountOf(input) { return +input.value.replace(/[^0-9]/g, "") || 0; }
  watch.addEventListener("click", function (e) {
    var chip = e.target.closest("[data-add]");
    var clear = e.target.closest("[data-donate-clear]");
    if (!chip && !clear) return;
    var input = (chip || clear).closest(".damount").querySelector("[data-donate-amount]");
    if (clear) setAmount(input, 0);
    else {
      var add = chip.getAttribute("data-add");
      setAmount(input, add === "all" ? BALANCE : Math.min(amountOf(input) + +add, 99999999));
    }
    var sig = sigOf(input.closest(".donate")).querySelector('.dsig__item[aria-pressed="true"]');
    if (sig) sig.setAttribute("aria-pressed", "false");
    check(input.closest(".donate"));
  });
  var amounts = watch.querySelectorAll("[data-donate-amount]");
  for (var m = 0; m < amounts.length; m++) amounts[m].addEventListener("input", function () {
    setAmount(this, Math.min(amountOf(this), 99999999), true);
  });

  // 시그니처 — 고르면 그 금액이 들어감, 오른쪽 화살표로 다음 묶음. 항목이 없으면 "등록된 시그니처 없음"
  var sigs = watch.querySelectorAll(".dsig__item");
  // 펀네이션은 시그니처 목록이 후원 팝오버 밖(시그니처 전체보기 #fsigall)에 있음 — 목록 ↔ 팝오버를 서로 찾아 줌
  function sigOf(panel) { return (panel && panel.id === "donate-signature" && document.getElementById("fsigall")) || panel; }
  function panelOf(item) { return item.closest(".donate") || document.getElementById("donate-signature"); }
  for (var g = 0; g < sigs.length; g++) sigs[g].addEventListener("click", function () {
    for (var i = 0; i < sigs.length; i++) sigs[i].setAttribute("aria-pressed", sigs[i] === this ? "true" : "false");
    setAmount(panelOf(this).querySelector("[data-donate-amount]"), +this.getAttribute("data-price"));
    check(panelOf(this));
  });
  var grid = watch.querySelector("[data-sig-grid]");
  var sigNext = watch.querySelector("[data-sig-next]"); // 펀네이션 영상 상세는 화살표 대신 시그니처 전체보기 팝오버
  if (sigNext) sigNext.addEventListener("click", function () {
    var end = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 2;
    grid.scrollLeft = end ? 0 : grid.scrollLeft + 188;
  });
  if (!sigs.length && grid) {
    (grid.closest(".dsig") || grid).hidden = true;
    watch.querySelector("[data-sig-empty]").hidden = false;
  }

  // 영상 시작·종료 시간 — 숫자만, mm:ss 로 맞춤
  var times = watch.querySelectorAll("[data-time]");
  for (var h = 0; h < times.length; h++) times[h].addEventListener("input", function () {
    var d = this.value.replace(/[^0-9]/g, "").slice(0, 4);
    this.value = d.length > 2 ? d.slice(0, d.length - 2) + ":" + d.slice(-2) : d;
  });

  /* 입력 확인 (64617:28170) — 서버 연동 전 데모 규칙.
     글자 수·금지어·금액은 입력하는 대로, 빈 필수 항목은 후원하기를 누른 뒤부터 알림.
     최소 금액은 영상 후원 10,000원(시안 "최소금액표시"), 나머지 1,000원 */
  var BANNED = ["씨발", "시발", "병신", "개새끼"];
  var MAX_CLIP = 300; // 영상 후원 최대 재생 시간(초)
  var YT_URL = /^(https?:\/\/)?(www\.|m\.)?(youtube\.com\/(watch\?v=|shorts\/|live\/)|youtu\.be\/)[\w-]{6,}/;
  function secOf(input) {
    var d = input.value.replace(/[^0-9]/g, "");
    if (!d) return null;
    return (d.length > 2 ? +d.slice(0, -2) : 0) * 60 + +d.slice(-2);
  }
  /* 미션 진행시간 (68677:88286) — "HH : MM : SS". 숫자만 받아 오른쪽부터 채움(최대 6자리), 칩은 더하기(최대 99:59:59) [구현 제안] */
  var CLOCK_MAX = 99 * 3600 + 59 * 60 + 59;
  function clockSec(v) {
    var d = String(v || "").replace(/[^0-9]/g, "");
    if (!d) return 0;
    d = ("000000" + d).slice(-6);
    return +d.slice(0, 2) * 3600 + +d.slice(2, 4) * 60 + +d.slice(4);
  }
  function clockFmt(sec) {
    sec = Math.min(sec, CLOCK_MAX);
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return p(Math.floor(sec / 3600)) + " : " + p(Math.floor(sec % 3600 / 60)) + " : " + p(sec % 60);
  }
  function setClock(input, sec) {
    input.value = sec ? clockFmt(sec) : "";
    input.closest(".dmis__time").classList.toggle("is-set", !!sec);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  var clocks = watch.querySelectorAll("[data-mission-time]");
  for (var ck = 0; ck < clocks.length; ck++) {
    clocks[ck].addEventListener("input", function (e) {
      var d = this.value.replace(/[^0-9]/g, "").replace(/^0+/, "").slice(-6);
      if (!d) { this.value = ""; this.closest(".dmis__time").classList.remove("is-set"); return; }
      d = ("000000" + d).slice(-6);
      this.value = d.slice(0, 2) + " : " + d.slice(2, 4) + " : " + d.slice(4);
      this.closest(".dmis__time").classList.add("is-set");
    });
    // 칸을 떠나면 60 넘는 분 · 초를 올림 (00 : 00 : 90 → 00 : 01 : 30)
    clocks[ck].addEventListener("blur", function () {
      var sec = clockSec(this.value);
      this.value = sec ? clockFmt(sec) : "";
      this.closest(".dmis__time").classList.toggle("is-set", !!sec);
    });
  }
  watch.addEventListener("click", function (e) {
    var chip = e.target.closest("[data-addtime]");
    if (!chip) return;
    var input = chip.closest(".dmis").querySelector("[data-mission-time]");
    setClock(input, Math.min(clockSec(input.value) + +chip.getAttribute("data-addtime"), CLOCK_MAX));
  });
  // 미션 제목 — 두 줄(32)까지 늘고 넘치면 안에서 스크롤 (68677:88393). 내용 — 넘치면 아래 흐림
  var mfields = watch.querySelectorAll("[data-mission-title], [data-mission-body]");
  function mfit(el) {
    if (el.hasAttribute("data-mission-title")) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 32) + "px";
    } else {
      el.closest(".dmis__field").classList.toggle("is-over", el.scrollHeight - el.scrollTop - el.clientHeight > 2);
    }
  }
  for (var mf = 0; mf < mfields.length; mf++) {
    mfields[mf].addEventListener("input", function () { mfit(this); });
    mfields[mf].addEventListener("scroll", function () { mfit(this); });
  }

  function warn(el, msg, field) {
    el.textContent = msg ? "⚠️ " + msg : "";
    el.hidden = !msg;
    if (field) for (var i = 0; i < field.length; i++) field[i].classList.toggle("is-warn", !!msg);
    return !msg;
  }
  function check(panel, all) {
    if (panel.hasAttribute("data-tried")) all = true;
    var ok = true;
    var msg = panel.querySelector("[data-donate-msg]");
    var text = msg.value;
    ok = warn(msg.closest(".dmsg").querySelector("[data-warn]"),
      text.length > 200 ? "후원메세지는 200자 이내로 입력해주세요"
        : BANNED.some(function (b) { return text.indexOf(b) > -1; }) ? "후원메세지에 사용할 수 없는 표현이 포함되어 있어요" : "",
      [msg.closest(".dmsg__box")]) && ok;

    var amount = panel.querySelector("[data-donate-amount]");
    var won = amountOf(amount);
    // 펀네이션 영상 상세 일반 후원은 최소 1만원 (67427:77456 "최소 후원금액은 1만원입니다")
    var fun = !!panel.closest(".fchat");
    var min = panel.getAttribute("data-donate-panel") === "video" || (fun && panel.getAttribute("data-donate-panel") === "general") ? 10000 : 1000;
    ok = warn(amount.closest(".damount").querySelector("[data-warn]"),
      won > BALANCE ? "보유캐시가 부족합니다" : (won || all) && won < min ? "최소 " + fmt(min) + "원 이상" : "",
      [amount.closest(".damount__box")]) && ok;
    /* 펀네이션 (67427:77456 · 67427:78259) — 경고 대신 금액 칸 아래 안내 줄. 잔액 부족만 빨간 테두리 + 충전하기,
       최소 금액 미만 · 잔액 부족이면 후원하기를 흐리게 (누르면 안내만) */
    var key0 = panel.getAttribute("data-donate-panel");
    var hint = amount.closest(".damount").querySelector("[data-donate-hint]");
    if (hint) {
      var lack = won > BALANCE, low = won < min && (won > 0 || all);
      hint.hidden = !(lack || low);
      hint.querySelector("[data-donate-hint-text]").textContent = lack ? "보유 펀캐시가 부족합니다"
        : "최소 후원금액은 " + (min >= 10000 ? min / 10000 + "만원" : fmt(min) + "원") + "입니다";
      hint.querySelector("[data-donate-charge]").hidden = !lack;
      amount.closest(".damount__box").classList.toggle("is-warn", lack);
      // 2026-11-25 사용자 요청: 펀네이션 일반 후원은 응원 메시지를 쓰기 전까지 후원하기 꺼짐(시안)
      // 2026-12-09: 영상 · 미션 후원도 같은 규칙(시안 68735:78699 · 68677:88388 — 메시지를 안 쓰면 꺼짐)
      var noMsg = (key0 === "general" || key0 === "video" || key0 === "mission") && !text.trim();
      // 2026-12-09 영상 후원(68735:78699): 유튜브 링크가 맞게 들어가야 후원하기 켜짐
      var vurl = key0 === "video" && panel.querySelector("[data-video-url]");
      var noLink = vurl && !YT_URL.test(vurl.value.trim());
      // 미션 후원(68677:88286): 미션 제목 · 진행시간이 있어야 켜짐
      var mtitle = key0 === "mission" && panel.querySelector("[data-mission-title]");
      var mtime = key0 === "mission" && panel.querySelector("[data-mission-time]");
      var noMission = mtitle && (!mtitle.value.trim() || !(mtime && clockSec(mtime.value)));
      panel.querySelector("[data-donate-submit]").classList.toggle("is-off", lack || won < min || noMsg || noLink || noMission);
    }

    var key = panel.getAttribute("data-donate-panel");
    if (key === "signature") {
      var picked = sigOf(panel).querySelector('.dsig__item[aria-pressed="true"]');
      ok = warn(panel.querySelector("[data-warn-sig]"),
        picked && picked.hasAttribute("data-unavailable") ? "선택한 시그니처를 사용할 수 없습니다. 다른 항목을 선택해주세요"
          : all && !picked && sigs.length ? "후원할 시그니처를 선택해주세요" : "") && ok;
    }
    if (key === "video") {
      var url = panel.querySelector("[data-video-url]");
      var u = url.value.trim();
      ok = warn(panel.querySelector("#d-video-url-warn"),
        !u ? (all ? "영상 URL을 입력해주세요" : "")
          : YT_URL.test(u) ? ""
          : "지원되는 Youtube 영상 URL을 입력해주세요",
        [url.closest(".dfield, .dlink__box")]) && ok;
      // 펀네이션 라이브 영상 후원(68735:78699)은 시작 · 종료 시간 칸이 없음
      var start = panel.querySelector("[data-video-start]");
      var end = panel.querySelector("[data-video-end]");
      if (start && end) {
        var s0 = secOf(start), s1 = secOf(end);
        ok = warn(panel.querySelector("#d-video-time-warn"),
          s0 === null || s1 === null ? ""
            : s1 <= s0 ? "종료 시간은 시작 시간보다 늦어야 합니다"
            : s1 - s0 > MAX_CLIP ? "허용된 영상 재생 시간을 초과했습니다" : "",
          [start.closest(".dfield"), end.closest(".dfield")]) && ok;
      }
    }
    if (key === "mission") {
      var title = panel.querySelector("[data-mission-title]");
      var body = panel.querySelector("[data-mission-body]");
      var LONG = "입력 가능한 글자 수를 초과했습니다";
      ok = warn(panel.querySelector("#d-mission-title-warn"),
        title.value.length > 200 ? LONG : all && !title.value.trim() ? "미션 제목을 입력해주세요" : "",
        [title.closest(".dmission__box, .dmis__field")]) && ok;
      ok = warn(panel.querySelector("#d-mission-body-warn"), body.value.length > (+body.getAttribute("data-max") || 200) ? LONG : "",
        [body.closest(".dmission__box, .dmis__field")]) && ok;
      // 펀네이션 라이브 미션 후원 — 진행시간 필수
      var mt = panel.querySelector("[data-mission-time]");
      if (mt) ok = warn(panel.querySelector("#d-mission-time-warn"), all && !clockSec(mt.value) ? "진행시간을 정해주세요" : "",
        [mt.closest(".dmis__time")]) && ok;
    }
    panel.querySelector("[data-warn-form]").hidden = ok || !panel.hasAttribute("data-tried");
    return ok;
  }
  for (var q = 0; q < panels.length; q++) {
    if (!panels[q].querySelector("[data-donate-amount]")) continue; // 설정 패널처럼 후원 입력이 없는 패널은 확인하지 않음
    panels[q].addEventListener("input", function () { check(this); });
    check(panels[q]);
  }

  /* 후원하기 — 확인을 통과하면 펀캐시를 빼고 채팅에 후원 메시지를 남긴 뒤 패널을 닫음.
     실패 화면(64624:81159)은 주소에 ?donate=fail 을 붙이면 첫 시도에서 한 번 보여줌 (오프라인이면 늘) */
  var fail = watch.querySelector("#donate-fail");
  var failOnce = /[?&]donate=fail\b/.test(location.search);
  var pending = null;
  function reset(panel) {
    panel.removeAttribute("data-tried");
    var fields = panel.querySelectorAll("textarea, input[type=text]:not([data-donate-amount]), input[type=url]");
    for (var i = 0; i < fields.length; i++) {
      fields[i].value = "";
      fields[i].dispatchEvent(new Event("input", { bubbles: true }));
    }
    // 펀네이션 시그니처 후원은 금액 칩 없이 고른 시그니처 금액만 (67427:80721 — 처음 0)
    // 펀네이션: 시그니처는 0, 일반 후원은 최소 금액 1만원 (모바일 시안 67427:88972 의 처음 값)
    var funKey = panel.closest(".fchat") && panel.getAttribute("data-donate-panel");
    setAmount(panel.querySelector("[data-donate-amount]"), funKey === "signature" ? 0 : funKey === "general" || funKey === "video" ? 10000 : 5000);
    var clk = panel.querySelector("[data-mission-time]");
    if (clk) clk.closest(".dmis__time").classList.remove("is-set");
    var picked = sigOf(panel).querySelector('.dsig__item[aria-pressed="true"]');
    if (picked) picked.setAttribute("aria-pressed", "false");
    check(panel);
  }
  function donate(panel) {
    if (failOnce || !navigator.onLine) {
      failOnce = false;
      pending = panel;
      fail.hidden = false;
      fail.querySelector("[data-donate-retry]").focus();
      return;
    }
    var won = amountOf(panel.querySelector("[data-donate-amount]"));
    BALANCE -= won;
    var bals = watch.querySelectorAll("[data-donate-balance]");
    for (var i = 0; i < bals.length; i++) bals[i].textContent = fmt(BALANCE);
    reset(panel);
    show(null);
  }
  var submits = watch.querySelectorAll("[data-donate-submit]");
  for (var t = 0; t < submits.length; t++) submits[t].addEventListener("click", function () {
    var panel = this.closest(".donate");
    // 메시지를 안 써서 꺼진 상태면 메시지 칸으로만 보냄
    var m = panel.querySelector("[data-donate-msg]");
    if (panel.closest(".fchat") && panel.getAttribute("data-donate-panel") === "general" && m && !m.value.trim()) { m.focus(); return; }
    // 영상 · 미션 — 빈 필수 칸(링크 · 미션 제목 · 진행시간 · 메시지) 중 첫 칸으로만 보냄
    if (panel.closest(".fchat") && /^(video|mission)$/.test(panel.getAttribute("data-donate-panel"))) {
      var need = [panel.querySelector("[data-video-url]"), panel.querySelector("[data-mission-title]"), panel.querySelector("[data-mission-time]"), m];
      for (var ne = 0; ne < need.length; ne++) {
        var f = need[ne];
        if (!f) continue;
        var empty = f.hasAttribute("data-mission-time") ? !clockSec(f.value) : f.hasAttribute("data-video-url") ? !YT_URL.test(f.value.trim()) : !f.value.trim();
        if (empty) { f.focus(); return; }
      }
    }
    panel.setAttribute("data-tried", "");
    if (check(panel)) donate(panel);
    else {
      var bad = panel.querySelector(".is-warn input, .is-warn textarea, .dwarn:not([hidden])");
      if (bad) bad.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  });
  function closeFail() {
    fail.hidden = true;
    var panel = pending;
    pending = null;
    return panel;
  }
  fail.querySelector("[data-donate-retry]").addEventListener("click", function () {
    var panel = closeFail();
    if (panel) donate(panel);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !fail.hidden) {
      e.stopImmediatePropagation();
      var panel = closeFail();
      if (panel) panel.querySelector("[data-donate-submit]").focus();
    }
  }, true);
})();

/* 영상 상세 방송 정보 · 다시보기 (66098:111836 · 111904) — 즐겨찾기, 후원하기(채팅 쪽 후원 탭으로), 공유, 설명 더보기, 정렬 칩.
   펀네이션 라이브 상세(.fwatch, 66132:101009)도 같은 방송 정보 · 다시보기 틀이라 함께 씀 */
(function () {
  var watch = document.querySelector(".watch, .fwatch");
  if (!watch) return;
  var isFun = watch.classList.contains("fwatch");
  /* 즐겨찾기 (2026-11-23 팔로우 → 즐겨찾기로 통일) — PC 방송 정보와 모바일 앱바 버튼이 같은 상태.
     방송인 팝오버 · 즐겨찾기 페이지와 같은 목록(window.FunFav)에 넣고 빼서 어디서 바꿔도 함께 바뀜 */
  var follows = watch.querySelectorAll("[data-watch-follow]");
  var favName = (watch.querySelector(".winfo__name strong, .wbar__name") || {}).textContent || "";
  var favImg = watch.querySelector(".winfo__pic img");
  var favPic = favImg ? favImg.getAttribute("src") : "";
  function favSync() {
    var on = !!(favName && window.FunFav && window.FunFav.has(favName));
    for (var k = 0; k < follows.length; k++) {
      follows[k].setAttribute("aria-pressed", on ? "true" : "false");
      (follows[k].querySelector("span") || follows[k]).textContent = on ? "팔로잉" : "팔로우";
    }
  }
  for (var f = 0; f < follows.length; f++) follows[f].addEventListener("click", function () {
    if (!window.FunFav || !favName) return;
    if (window.FunFav.has(favName)) window.FunFav.remove(favName);
    else window.FunFav.add(favName, favPic);
  });
  if (window.FunFav) window.FunFav.onChange(favSync);
  favSync();
  // 모바일 뒤로 — 같은 사이트에서 왔으면 이전 화면, 아니면 홈
  var back = watch.querySelector("[data-watch-back]");
  if (back) back.addEventListener("click", function (e) {
    if (history.length > 1 && document.referrer.indexOf(location.origin) === 0) {
      e.preventDefault();
      history.back();
    }
  });
  // 후원하기 — YouTube 상세는 채팅의 후원하기 탭, 펀네이션 라이브는 아래 후원 버튼(이미 열려 있으면 그대로)
  var donate = watch.querySelector("[data-watch-donate]");
  if (donate) donate.addEventListener("click", function () {
    var tab = watch.querySelector('[data-chat-tab="donate"]') || watch.querySelector('[data-donate="general"]');
    if (tab.getAttribute("aria-pressed") !== "true") tab.click();
    tab.focus();
  });
  var shares = watch.querySelectorAll("[data-watch-share]");
  for (var sh = 0; sh < shares.length; sh++) shares[sh].addEventListener("click", function () {
    var btn = this;
    if (navigator.share) {
      navigator.share({ title: document.title, url: location.href }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(location.href).then(function () {
        btn.setAttribute("aria-label", "링크를 복사했어요");
        setTimeout(function () { btn.setAttribute("aria-label", "공유하기"); }, 2000);
      });
    }
  });
  var toggle = watch.querySelector("[data-wdesc-toggle]");
  if (toggle) toggle.addEventListener("click", function () {
    var open = this.getAttribute("aria-expanded") !== "true";
    this.setAttribute("aria-expanded", open ? "true" : "false");
    this.textContent = open ? "간략히" : "...더보기";
    this.closest(".wdesc").setAttribute("data-expanded", open ? "true" : "false");
  });
  /* 더보기 메뉴 (모바일 66146:13940 · PC 66098:153613) — ⋮ 로 열고, 바깥 클릭 · ESC · 항목 선택으로 닫힘.
     연결 화면이 없는 항목은 data-coming-soon("준비 중"). 관리자 페이지는 로그인 연동 전이라 데모로 항상 보임 */
  var ytNow = watch.getAttribute("data-yt-current") || watch.getAttribute("data-yt-id");
  var ytLinks = watch.querySelectorAll("[data-yt-open]");
  for (var y = 0; y < ytLinks.length; y++) ytLinks[y].href = "https://www.youtube.com/watch?v=" + ytNow;
  var menuBtns = watch.querySelectorAll("[data-wmenu-btn]");
  var openBtn = null;
  function menuOf(btn) { return document.getElementById(btn.getAttribute("aria-controls")); }
  function closeMenu(focus) {
    if (!openBtn) return;
    menuOf(openBtn).hidden = true;
    openBtn.setAttribute("aria-expanded", "false");
    if (focus) openBtn.focus();
    openBtn = null;
  }
  for (var mb = 0; mb < menuBtns.length; mb++) menuBtns[mb].addEventListener("click", function (e) {
    e.stopPropagation();
    var same = openBtn === this;
    closeMenu();
    if (same) return;
    openBtn = this;
    menuOf(this).hidden = false;
    this.setAttribute("aria-expanded", "true");
  });
  document.addEventListener("click", function (e) {
    if (!openBtn) return;
    var menu = menuOf(openBtn);
    var item = e.target.closest(".wmenu__item");
    if (item && menu.contains(item)) {
      var btn = openBtn;
      closeMenu();
      if (item.hasAttribute("data-wmenu-lang") && window.funOpenLangPop) setTimeout(function () { window.funOpenLangPop(btn); }, 0);
      if (item.hasAttribute("data-chat-popout") && !isFun) {
        window.open("https://www.youtube.com/live_chat?is_popout=1&v=" + ytNow, "fun-chat", "width=420,height=720");
      } // 펀네이션 라이브는 아래 펀네이션 라이브 코드가 자체 채팅 창을 엶
      return;
    }
    if (!menu.contains(e.target)) closeMenu();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && openBtn) closeMenu(true);
  });

  var sorts = watch.querySelectorAll("[data-wmore-sort] button");
  for (var i = 0; i < sorts.length; i++) sorts[i].addEventListener("click", function () {
    for (var j = 0; j < sorts.length; j++) {
      sorts[j].classList.toggle("is-active", sorts[j] === this);
      sorts[j].setAttribute("aria-pressed", sorts[j] === this ? "true" : "false");
    }
  });
})();

/* 펀네이션 라이브 영상 상세 (v2.0 66132:92982) — 자체 스트리밍 플레이어 · 채팅 (방송 정보 · 다시보기는 위 영상 상세 코드).
   서버 연동 전 데모: 송출 주소가 없으면 시안 화면(포스터)만 보이고, 채팅은 시안 메시지에 몇 초마다 새 메시지를 더함.
   후원 · 시그니처 패널은 위 영상 상세 코드가 함께 처리 */
(function () {
  var root = document.documentElement;
  var fw = document.querySelector(".fwatch");
  if (!fw) return;
  // 채팅 팝업 창(?chat=popout) — 채팅만 화면 가득
  if (/[?&]chat=popout(&|$)/.test(location.search)) root.setAttribute("data-chat-popout", "");

  /* 플레이어 — .fplayer 의 data-stream-src 에 송출 주소를 넣으면 재생.
     HLS(.m3u8)는 Safari 만 바로 재생되고, 다른 브라우저는 hls.js 같은 재생기를 붙여야 함 (아직 없음) */
  var box = fw.querySelector(".fplayer");
  var video = fw.querySelector("[data-fplayer-video]");
  var src = box.getAttribute("data-stream-src");
  // 정지 이미지는 영상 주소가 없을 때만 — 주소가 있으면 검은 화면에서 바로 영상이 이어짐 (시안 이미지가 먼저 보이지 않게)
  if (!src && video.getAttribute("data-poster")) video.poster = video.getAttribute("data-poster");
  if (src) {
    video.src = src;
    video.play().catch(function () {
      // 소리 있는 자동 재생이 막히면 음소거로 다시 시도
      video.muted = true;
      sync();
      video.play().catch(function () {});
    });
  }
  var playBtn = fw.querySelector("[data-fplayer-play]");
  var muteBtn = fw.querySelector("[data-fplayer-mute]");
  var demoPaused = false;
  // aria-pressed="true" 면 꺼진 아이콘(재생 · 음소거)을 보여줌
  function sync() {
    var paused = src ? video.paused : demoPaused;
    playBtn.setAttribute("aria-pressed", paused ? "true" : "false");
    playBtn.setAttribute("aria-label", paused ? "재생" : "일시정지");
    muteBtn.setAttribute("aria-pressed", video.muted ? "true" : "false");
    muteBtn.setAttribute("aria-label", video.muted ? "음소거 해제" : "음소거");
    // 모바일 재생 화면 탭의 소리 버튼도 같은 상태(스피커 ↔ X)
    var moMute = fw.querySelector('[data-fpm="mute"]');
    if (moMute) {
      moMute.setAttribute("aria-pressed", video.muted ? "true" : "false");
      moMute.setAttribute("aria-label", video.muted ? "음소거 해제" : "음소거");
    }
  }
  video.addEventListener("play", sync);
  video.addEventListener("pause", sync);
  video.addEventListener("volumechange", sync);
  playBtn.addEventListener("click", function () {
    if (!src) demoPaused = !demoPaused;
    else if (video.paused) video.play();
    else video.pause();
    sync();
  });
  muteBtn.addEventListener("click", function () {
    video.muted = !video.muted;
    sync();
  });
  // 실시간 — 라이브 맨 끝으로 이동해 재생
  fw.querySelector("[data-fplayer-live]").addEventListener("click", function () {
    if (src && video.seekable.length) video.currentTime = video.seekable.end(video.seekable.length - 1);
    if (src) video.play();
    demoPaused = false;
    sync();
  });

  // 화질 — 목록에서 고르면 버튼 글자만 바뀜 (화질별 송출 주소는 서버 연동 때)
  var qBtn = fw.querySelector("[data-fquality-btn]");
  var qMenu = document.getElementById("fquality-menu");
  function qToggle(open) {
    qMenu.hidden = !open;
    qBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  qBtn.addEventListener("click", function () { qToggle(qMenu.hidden); });
  qMenu.addEventListener("click", function (e) {
    var item = e.target.closest("[role=menuitemradio]");
    if (!item) return;
    var items = qMenu.querySelectorAll("[role=menuitemradio]");
    for (var i = 0; i < items.length; i++) items[i].setAttribute("aria-checked", items[i] === item ? "true" : "false");
    fw.querySelector("[data-fquality-label]").textContent = item.textContent;
    qToggle(false);
    qBtn.focus();
  });
  document.addEventListener("click", function (e) {
    if (!qMenu.hidden && !e.target.closest(".fquality")) qToggle(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !qMenu.hidden) {
      qToggle(false);
      qBtn.focus();
    }
  });

  // 소리만 듣기 · 기본 화면(끄면 화면 꽉 채움) — [구현 제안] 시안은 버튼 모양만 있음
  fw.querySelector("[data-fplayer-audio]").addEventListener("click", function () {
    var on = this.getAttribute("aria-pressed") !== "true";
    this.setAttribute("aria-pressed", on ? "true" : "false");
    box.classList.toggle("is-audio", on);
    fw.querySelector("[data-fplayer-audio-note]").hidden = !on;
  });
  // 기본 화면 ↔ 넓은 화면 버튼은 아래 "넓은화면"에서
  // 작은 창 — 영상이 재생 중일 때만 (포스터만 있는 데모에선 동작 안 함)
  fw.querySelector("[data-fplayer-pip]").addEventListener("click", function () {
    if (document.pictureInPictureElement) document.exitPictureInPicture();
    else if (document.pictureInPictureEnabled && video.readyState > 0) video.requestPictureInPicture().catch(function () {});
  });
  var fullBtn = fw.querySelector("[data-fplayer-full]");
  fullBtn.addEventListener("click", function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (box.requestFullscreen) box.requestFullscreen();
  });
  document.addEventListener("fullscreenchange", function () {
    var on = document.fullscreenElement === box;
    fullBtn.setAttribute("aria-pressed", on ? "true" : "false");
    fullBtn.setAttribute("aria-label", on ? "전체화면 종료" : "전체화면");
  });
  sync();

  // 멈춤 상태면 컨트롤을 계속 보여줌 (PC 는 평소 마우스를 올렸을 때만 보임)
  function pausedClass() { box.classList.toggle("is-paused", playBtn.getAttribute("aria-pressed") === "true"); }
  playBtn.addEventListener("click", pausedClass);
  video.addEventListener("pause", pausedClass);
  video.addEventListener("play", pausedClass);

  // 방송 시간 — 1초마다 늘어남 (모바일 플레이어 위 시간)
  var uptime = fw.querySelector("[data-fwatch-uptime]");
  if (uptime) {
    var sec = +uptime.getAttribute("data-fwatch-uptime");
    var two = function (n) { return (n < 10 ? "0" : "") + n; };
    setInterval(function () {
      sec++;
      var t = two(Math.floor(sec / 3600)) + ":" + two(Math.floor(sec / 60) % 60) + ":" + two(sec % 60);
      uptime.textContent = t;
      // 모바일 방송 정보의 "01:05:41 방송 중"도 같은 시간
      var mo = fw.querySelectorAll("[data-fmo-uptime]");
      for (var u = 0; u < mo.length; u++) mo[u].textContent = t;
    }, 1000);
  }

  /* 모바일 채팅 (2026-11-25 새 시안 67859:82131 · 67859:85198) — 기본은 방송 정보 + 아래 채팅 · 후원 · 시그니처 버튼,
     채팅을 누르면 플레이어 아래로 채팅 칸이 열림. 다시 누르거나 × 로 닫음 */
  var moChatBtn = fw.querySelector("[data-fmochat]");
  function moChat(on) {
    fw.classList.toggle("is-mochat", on);
    if (moChatBtn) moChatBtn.setAttribute("aria-pressed", on ? "true" : "false");
    if (on) requestAnimationFrame(function () { var l = fw.querySelector("[data-fchat-list]"); l.scrollTop = l.scrollHeight; });
  }
  if (moChatBtn) moChatBtn.addEventListener("click", function () { moChat(!fw.classList.contains("is-mochat")); });
  var moChatClose = fw.querySelector("[data-fmochat-close]");
  if (moChatClose) moChatClose.addEventListener("click", function () { moChat(false); });
  // 2026-11-25 사용자 요청: 모바일로 들어오면 채팅이 열린 상태가 기본 (시안 67859:85198)
  if (matchMedia("(max-width: 767px)").matches) moChat(true);

  /* 모바일 키보드 (2026-11-25, 시안 67859:85770 채팅입력중 · 67859:85596 키보드 내림) — 키보드가 올라와도 플레이어 · 채팅 머리 · 랭킹은 위에 그대로,
     채팅 목록이 줄고 입력칸 + 채팅 · 후원 · 시그니처 줄이 키보드 바로 위에 붙음.
     iOS 는 키보드가 떠도 innerHeight 가 그대로라 visualViewport 로 키보드 높이(--kb)와 화면이 밀린 만큼(--vv-top)을 잼 */
  var vv = window.visualViewport;
  function kbSync() {
    if (!vv || !matchMedia("(max-width: 767px)").matches) { fw.classList.remove("is-kb"); return; }
    var top = Math.max(0, vv.offsetTop);
    var kb = Math.max(0, Math.round(window.innerHeight - vv.height - top));
    var on = kb > 80; // 주소창 높이 변화(~70)는 키보드로 보지 않음
    fw.classList.toggle("is-kb", on);
    fw.style.setProperty("--kb", on ? kb + "px" : "0px");
    fw.style.setProperty("--vv-top", on ? top + "px" : "0px");
    if (on) { var l = fw.querySelector("[data-fchat-list]"); if (l) l.scrollTop = l.scrollHeight; }
  }
  if (vv) { vv.addEventListener("resize", kbSync); vv.addEventListener("scroll", kbSync); }
  // 입력칸을 누르면 iOS 가 페이지를 위로 미는 것을 되돌림 (플레이어가 밀려 올라가지 않게)
  var chatInput = fw.querySelector("[data-fchat-input]");
  if (chatInput) {
    chatInput.addEventListener("focus", function () { setTimeout(function () { window.scrollTo(0, 0); kbSync(); }, 60); });
    chatInput.addEventListener("blur", function () { setTimeout(kbSync, 60); });
  }

  /* 넓은화면 (2026-11-25 수정 시안 67897:61795) — 채팅 머리의 →| 또는 플레이어 "기본 화면" 버튼으로 켬.
     채팅을 접고 LNB 를 숨겨 영상이 GNB 아래를 꽉 채움, 왼쪽 위 제목 줄 · 오른쪽 위 채팅 · 후원 플로팅. 채팅 · ← · 기본 화면 버튼으로 끔 */
  var foldBtn = fw.querySelector("[data-fchat-fold]");
  var fitBtn = fw.querySelector("[data-fplayer-fit]");
  function fold(folded) {
    fw.classList.toggle("is-folded", folded);
    fw.classList.toggle("is-wide", folded);
    foldBtn.setAttribute("aria-expanded", folded ? "false" : "true");
    if (fitBtn) {
      fitBtn.setAttribute("aria-pressed", folded ? "false" : "true");
      fitBtn.setAttribute("aria-label", folded ? "넓은 화면 끄기" : "넓은 화면");
    }
  }
  foldBtn.addEventListener("click", function () { fold(true); });
  if (fitBtn) fitBtn.addEventListener("click", function () { fold(!fw.classList.contains("is-wide")); });
  var wideExit = fw.querySelector("[data-fwide-exit]");
  if (wideExit) wideExit.addEventListener("click", function () { fold(false); });
  var wideChat = fw.querySelector("[data-fwide-chat]");
  if (wideChat) wideChat.addEventListener("click", function () { fold(false); });
  var wideDonate = fw.querySelector("[data-fwide-donate]");
  if (wideDonate) wideDonate.addEventListener("click", function () {
    fold(false);
    var tab = fw.querySelector('[data-donate="general"]');
    if (tab && tab.getAttribute("aria-pressed") !== "true") tab.click();
  });
  // 방송 정보 후원하기 — 채팅을 펼침 (후원 팝오버는 위 방송 정보 코드가 엶)
  var infoDonate = fw.querySelector("[data-watch-donate]");
  if (infoDonate) infoDonate.addEventListener("click", function () { fold(false); });

  /* 후원 랭킹 (2026-11-25 새 시안 67859:68563 · 67859:69202) — "10 ⌄" 로 펼치면 2 · 1 · 3위 카드 + 4~10위 + 한방 최고, "10 ⌃" 로 접음 */
  var rank = fw.querySelector(".frk");
  var rankBtn = fw.querySelector("[data-frk-toggle]");
  if (rank && rankBtn) rankBtn.addEventListener("click", function () {
    var open = !rank.classList.contains("is-open");
    rank.classList.toggle("is-open", open);
    rank.querySelector(".frk__body").hidden = !open;
    this.setAttribute("aria-expanded", open ? "true" : "false");
    this.setAttribute("aria-label", open ? "후원 랭킹 접기" : "후원 랭킹 10위까지 펼치기");
  });

  /* 모바일 재생화면 탭 (66132:100340) — 플레이어를 누르면 앱바 대신 플레이어 위 버튼 · 아래 방송 정보, 다시 누르거나 ⌄ 로 닫음 */
  var mobile = matchMedia("(max-width: 767px)");
  function tapped(on) { fw.classList.toggle("is-tapped", on); }
  box.addEventListener("click", function (e) {
    if (!mobile.matches || e.target.closest("button, a, .fquality__menu")) return;
    tapped(!fw.classList.contains("is-tapped"));
  });
  fw.querySelector("[data-fpm-close]").addEventListener("click", function () { tapped(false); });
  // 재생화면 탭의 실시간 · 소리 · 전체화면은 PC 컨트롤 버튼과 같은 동작
  var fpmMap = { live: "[data-fplayer-live]", mute: "[data-fplayer-mute]", full: "[data-fplayer-full]" };
  var fpms = fw.querySelectorAll("[data-fpm]");
  for (var fp = 0; fp < fpms.length; fp++) fpms[fp].addEventListener("click", function () {
    fw.querySelector(fpmMap[this.getAttribute("data-fpm")]).click();
  });

  var chat = document.getElementById("wchat");
  var list = fw.querySelector("[data-fchat-list]");

  // 글자 크기 3단계 — 아래 채팅 설정에서
  var sizes = fw.querySelectorAll("[data-fchat-size]");

  /* 채팅 설정 (2026-11-25 새 시안 67859:71717) — 고정 영역 3종 · 칭호 배지 · 가볍게 보기 · 글자 크기 · 채팅 이름.
     이 기기에 저장 (localStorage funnation-fw-prefs, 서버 연동 전). 채팅 얼리기는 관리자 설정으로 옮김 */
  var frozen = false;
  var queue = [];
  var PREF_KEY = "funnation-fw-prefs";
  var prefs = { rankbar: true, pindonate: true, pinmsg: true, lite: false, badge: true, size: "14", name: "", nameAt: 0 };
  try { var saved = JSON.parse(localStorage.getItem(PREF_KEY) || "{}"); for (var pk in saved) prefs[pk] = saved[pk]; } catch (e) {}
  function savePrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {} }
  var ftop = fw.querySelector("[data-ftop]");
  function measureTop() { chat.style.setProperty("--ftop-h", (ftop ? ftop.offsetHeight : 0) + "px"); }
  if (ftop && window.ResizeObserver) new ResizeObserver(measureTop).observe(ftop);
  function applyPrefs() {
    var areas = fw.querySelectorAll("[data-pref-area]");
    for (var i = 0; i < areas.length; i++) {
      var k = areas[i].getAttribute("data-pref-area");
      // 고정 후원은 큰 후원이 들어온 뒤에만 내용이 생김
      areas[i].hidden = !prefs[k] || (k === "pindonate" && !areas[i].innerHTML.trim());
    }
    chat.classList.toggle("is-lite", !!prefs.lite);
    chat.classList.toggle("is-nobadge", !prefs.badge);
    var bb = fw.querySelector("[data-fopt-badge]");
    if (bb) bb.setAttribute("aria-pressed", prefs.badge ? "true" : "false");
    list.style.setProperty("--fmsg-size", prefs.size + "px");
    for (var z = 0; z < sizes.length; z++) sizes[z].setAttribute("aria-pressed", sizes[z].getAttribute("data-fchat-size") === String(prefs.size) ? "true" : "false");
    var opts = fw.querySelectorAll("[data-fopt]");
    for (var o = 0; o < opts.length; o++) opts[o].checked = !!prefs[opts[o].getAttribute("data-fopt")];
    measureTop();
  }
  for (var z = 0; z < sizes.length; z++) sizes[z].addEventListener("click", function () {
    prefs.size = this.getAttribute("data-fchat-size");
    savePrefs();
    applyPrefs();
  });
  var optEls = fw.querySelectorAll("[data-fopt]");
  for (var o = 0; o < optEls.length; o++) optEls[o].addEventListener("change", function () {
    prefs[this.getAttribute("data-fopt")] = this.checked;
    savePrefs();
    applyPrefs();
  });
  var badgeBtn = fw.querySelector("[data-fopt-badge]");
  if (badgeBtn) badgeBtn.addEventListener("click", function () {
    prefs.badge = !prefs.badge;
    savePrefs();
    applyPrefs();
  });
  // 채팅 이름 — 하루 1번 · 1~10자 · 중복/금칙어 불가 (중복 · 금칙어 검사는 서버 연동 전이라 샘플 목록으로)
  var nameForm = fw.querySelector("[data-fopt-name]");
  if (nameForm) {
    var nameInput = nameForm.querySelector("[data-fopt-name-input]");
    var nameMsg = fw.querySelector("[data-fopt-name-msg]");
    if (prefs.name) nameInput.placeholder = prefs.name;
    nameForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = nameInput.value.trim();
      var err = "";
      if (root.getAttribute("data-auth") === "out") { location.hash = "login"; return; }
      if (!v || v.length > 10) err = "1~10자로 입력해주세요";
      else if (CUSERS[v] || v === prefs.name) err = "이미 사용 중인 이름이에요";
      else if (/시발|씨발|병신|운영자|관리자/.test(v)) err = "사용할 수 없는 이름이에요";
      else if (prefs.nameAt && Date.now() - prefs.nameAt < 86400000) err = "채팅 이름은 하루에 한 번만 바꿀 수 있어요";
      nameMsg.hidden = false;
      nameMsg.classList.toggle("is-error", !!err);
      if (err) { nameMsg.textContent = err; return; }
      prefs.name = v;
      prefs.nameAt = Date.now();
      savePrefs();
      nameInput.value = "";
      nameInput.placeholder = v;
      nameMsg.textContent = "채팅 이름을 '" + v + "'(으)로 바꿨어요";
    });
  }
  /* 관리자 설정 (67859:72300) — 채팅 얼리기(켜 둔 동안 새 메시지를 모았다가 끄면 한꺼번에) · 채팅 참여(전체 · 팔로워 · 구독자, 서버 연동 전 표시만) */
  var adminBtn = fw.querySelector("[data-fadmin-btn]");
  var adminPop = document.getElementById("fadmin");
  function adminOpen(on) {
    if (!adminPop) return;
    adminPop.hidden = !on;
    adminBtn.setAttribute("aria-expanded", on ? "true" : "false");
  }
  if (adminBtn) {
    adminBtn.addEventListener("click", function (e) { e.stopPropagation(); adminOpen(adminPop.hidden); });
    adminPop.querySelector("[data-fadmin-close]").addEventListener("click", function () { adminOpen(false); });
    document.addEventListener("click", function (e) { if (!adminPop.hidden && !adminPop.contains(e.target)) adminOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !adminPop.hidden) adminOpen(false); });
    adminPop.querySelector("[data-fadmin-freeze]").addEventListener("change", function () {
      frozen = this.checked;
      if (!frozen) {
        var follow = atBottom();
        while (queue.length) list.appendChild(queue.shift());
        trim();
        if (follow) list.scrollTop = list.scrollHeight;
      }
    });
    var joins = adminPop.querySelectorAll("[data-fadmin-join]");
    for (var j = 0; j < joins.length; j++) joins[j].addEventListener("click", function () {
      for (var k = 0; k < joins.length; k++) {
        var on = joins[k] === this;
        joins[k].setAttribute("aria-checked", on ? "true" : "false");
        joins[k].setAttribute("aria-pressed", on ? "true" : "false");
      }
    });
  }
  // 고정 메시지 접기
  var pinFold = fw.querySelector("[data-fpin-fold]");
  if (pinFold) pinFold.addEventListener("click", function () {
    var box = this.closest(".fpin");
    var folded = !box.hasAttribute("data-folded");
    box.toggleAttribute("data-folded", folded);
    this.setAttribute("aria-expanded", folded ? "false" : "true");
    this.setAttribute("aria-label", folded ? "고정 메시지 펼치기" : "고정 메시지 접기");
    measureTop();
  });
  // 고정 후원 — 1만원 이상 후원이 들어오면 맨 위에 고정
  function pinDonation(m) {
    var box = fw.querySelector("[data-fpin-donate]");
    if (!box || !m.amount || m.amount < 10000) return;
    box.innerHTML = '<img src="assets/fun-watch/v2/gift.svg" width="20" height="20" alt=""><b>' + esc(m.name) + "</b><span>" + esc(m.text || "후원 감사합니다") + "</span><em>" + m.amount.toLocaleString("ko-KR") + "원</em>";
    applyPrefs();
  }

  // 바깥을 누르면 설정 카드를 닫음
  var settings = document.getElementById("fchat-settings");
  document.addEventListener("click", function (e) {
    if (settings.hidden || settings.contains(e.target) || e.target.closest('[data-donate="settings"]')) return;
    if (window.funDonateCurrent && window.funDonateCurrent() === "settings") window.funDonateShow(null);
  });

  /* 모바일 더보기 ⋮ (2026-12-09 시안 68735:77859 · 68735:78079) — 고정 줄에 영상 · 미션 칩이 안 들어가 설정 자리에 ⋮,
     누르면 아래에서 메뉴: 영상 후원(영상 시트) · 미션 후원(준비 중) · 설정(채팅 설정 시트). 바깥 · Esc · 항목을 누르면 닫힘 */
  var dmenu = document.getElementById("fdmenu");
  var dmenuBtn = fw.querySelector("[data-fdmenu-btn]");
  function dmenuOpen(on) {
    if (!dmenu || dmenu.hidden === !on) return;
    dmenu.hidden = !on;
    dmenuBtn.setAttribute("aria-expanded", on ? "true" : "false");
  }
  if (dmenu && dmenuBtn) {
    dmenuBtn.addEventListener("click", function () { dmenuOpen(dmenu.hidden); });
    dmenu.addEventListener("click", function (e) {
      var item = e.target.closest("[data-fdmenu]");
      if (!item) return;
      var key = item.getAttribute("data-fdmenu");
      dmenuOpen(false);
      e.stopPropagation(); // 연 시트가 같은 누름의 '바깥 누르면 닫기'에 바로 닫히지 않게
      if (key === "settings") {
        var gear = fw.querySelector('[data-donate="settings"]');
        if (gear) gear.click();
      } else if ((key === "video" || key === "mission") && window.funDonateShow) {
        window.funDonateShow(window.funDonateCurrent() === key ? null : key);
      }
    });
    document.addEventListener("click", function (e) {
      if (!dmenu.hidden && !dmenu.contains(e.target) && !dmenuBtn.contains(e.target)) dmenuOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !dmenu.hidden) { e.stopImmediatePropagation(); dmenuOpen(false); dmenuBtn.focus(); }
    }, true);
  }

  // 채팅 팝업 · 채팅 새 창으로 보기 — 이 화면을 채팅만 보이는 작은 창으로 (?chat=popout)
  var popouts = fw.querySelectorAll("[data-chat-popout]");
  for (var po = 0; po < popouts.length; po++) popouts[po].addEventListener("click", function () {
    window.open(location.pathname + "?chat=popout", "fun-chat", "width=420,height=760");
  });

  /* 채팅 목록 — 맨 아래에 있을 때만 새 메시지를 따라 내려감 (위로 올려 읽는 중이면 그대로) */
  function atBottom() { return list.scrollHeight - list.scrollTop - list.clientHeight < 40; }
  function trim() { while (list.children.length > 200) list.removeChild(list.firstElementChild); }
  function now() {
    var d = new Date();
    return (d.getHours() < 10 ? "0" : "") + d.getHours() + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes();
  }
  /* 메시지 모양 — 2026-11-23 구현 그대로 (2026-11-25 사용자 결정): 등급 배지(아이콘 + 등급 이름) · 이름 색 · 크리에이터 강조 · 후원 말풍선.
     m = { name, text, amount? (후원), me? } */
  var GRADES = { 1: "동화", 2: "은화", 3: "금화", 4: "백금화", 5: "다이아", 6: "사파이어", 7: "에메랄드", 8: "루비", 9: "토파즈", 10: "자수정", 11: "크라운", 17: "시리우스", 18: "헬리오스", 19: "갤럭시", 20: "코스모스" };
  var GCOLORS = ["#ff9f43", "#c4b5fd", "#57dff7", "#7bed9f", "#ffd336", "#ff8fab", "#a0c4ff", "#f7b267"];
  var CUSERS = {
    "YM상사": { role: "creator" },
    "초사단_미카엘": { grade: 5 }, "은버들": { grade: 2 }, "청림호수": { grade: 8 },
    "불법충": { grade: 10 }, "더유니크이예또팬": { grade: 6 }, "백마토끼": { grade: 18 },
    "한량왕자": { grade: 17 }, "부아앙": { grade: 11 }, "산책중입니다": {}, "오늘도함께": { grade: 1 }, "예또팬": { grade: 3 }
  };
  function colorOf(name) {
    var h = 0;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return GCOLORS[h % GCOLORS.length];
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function badgeHtml(name) {
    var u = CUSERS[name] || {};
    if (u.role === "creator") return '<span class="lw-msg__badge lw-msg__badge--creator">크리에이터</span>';
    if (!u.grade) return "";
    var g = u.grade < 10 ? "0" + u.grade : String(u.grade);
    return '<span class="lw-msg__badge" style="color:' + colorOf(GRADES[u.grade] || "") + '"><img src="assets/v2/station/grade/grade-' + g + '-s.webp" alt="">' + esc(GRADES[u.grade] || "") + "</span>";
  }
  function add(m) {
    var li = document.createElement("li");
    var u = CUSERS[m.name] || {};
    li.setAttribute("data-user", m.name);
    var time = '<time class="fmsg__time">' + now() + "</time>";
    var who = '<button type="button" class="lw-msg__name" data-fuser' + (m.me || u.role === "creator" ? "" : ' style="color:' + colorOf(m.name) + '"') + ">" + esc(m.name) + "</button>";
    if (m.amount) {
      pinDonation(m);
      li.className = "lw-dono";
      li.innerHTML = time + '<button type="button" class="lw-dono__head" data-fuser>' + esc(m.name) + '</button><span class="lw-dono__won">' + m.amount.toLocaleString("ko-KR") + "원</span>" + (m.text ? '<p class="lw-dono__text">' + esc(m.text) + "</p>" : "");
    } else {
      li.className = "lw-msg" + (u.role === "creator" ? " lw-msg--creator" : "") + (m.me ? " lw-msg--me" : "");
      li.innerHTML = time + badgeHtml(m.name) + who + '<span class="lw-msg__text">' + esc(m.text) + "</span>";
    }
    if (frozen) {
      queue.push(li);
      return;
    }
    // 작업표 14 (11/06) — 유저 카드가 열린 동안은 자동 스크롤을 멈춤 (닫은 뒤 새 메시지 알림으로 내려감)
    var follow = atBottom() && document.getElementById("fuser").hidden;
    list.appendChild(li);
    trim();
    if (follow) list.scrollTop = list.scrollHeight;
    else unread(1);
  }
  // 처음 메시지 (2026-11-23 구현과 같은 내용)
  [
    ["YM상사", "오늘도 방송 와주셔서 감사합니다 🎃 후원 점수는 만원 이상부터 적용돼요!"],
    ["불법충", "예또팬님 깡통까지는 본인이 계산 때려봐야할거같고 본계정은 10억 찍히네여", 100],
    ["초사단_미카엘", "칭호빼면됨"],
    ["은버들", "나 신규가입이고 등급신청안해서 아무것도 없었는데 그냥 들어가니 인사했어"],
    ["초사단_미카엘", "ㅋㅋ"],
    ["초사단_미카엘", "닉때문에 걸리신듯"],
    ["YM상사", "다들 반가워요~ 오늘은 할로윈 특집!"],
    ["은버들", "어쩔수없이 후원했는..."],
    ["청림호수", "유튜브닉보면 형들은 거의다아는"],
    ["불법충", "ㅋㅋㅋㅋ 설정란에서 R 안뜨게 숨길수있어요 그거 안숨기면 열혈팬배처럼 떠요", 100],
    ["초사단_미카엘", "미카엘은 6명이상봄"],
    ["청림호수", "펀네이션은 생소한형들이 많음"],
    ["더유니크이예또팬", "불법님 숲 닉 뭐임?"]
  ].forEach(function (x) { add({ name: x[0], text: x[1], amount: x[2] }); });
  var newLine = document.createElement("li");
  newLine.className = "lw-divider";
  newLine.setAttribute("role", "separator");
  newLine.textContent = "여기부터 새 채팅";
  list.appendChild(newLine);
  add({ name: "불법충", text: "닉 깔거였으면 불법충으로 안왔죠 ㅋㅋㅋ 그냥 산책중입니다", amount: 100 });
  add({ name: "초사단_미카엘", text: "숲닉 내분캐아는분 없어서 모름." });
  applyPrefs();
  list.scrollTop = list.scrollHeight;
  requestAnimationFrame(function () { list.scrollTop = list.scrollHeight; });
  list.scrollTop = list.scrollHeight;

  /* 새 메시지 알림 (67427:72034) — 위로 올려 읽는 동안 쌓인 수(10 넘으면 10+). 누르거나 맨 아래로 내리면 사라짐 */
  var jump = fw.querySelector("[data-fchat-jump]");
  var jumpCount = fw.querySelector("[data-fchat-jump-count]");
  var unreadN = 0;
  function unread(n) {
    unreadN = n ? unreadN + n : 0;
    jumpCount.textContent = unreadN > 10 ? "10+" : unreadN;
    jump.hidden = !unreadN;
  }
  jump.addEventListener("click", function () {
    list.scrollTop = list.scrollHeight;
    unread(0);
  });
  list.addEventListener("scroll", function () { if (unreadN && atBottom()) unread(0); });
  // 데모 새 메시지 — 모바일 시안(66132:100189)의 메시지
  var DEMO = [
    { name: "초사단_미카엘", text: "ㅋㅋㅋ" }, { name: "은버들", text: "오 대박" }, { name: "청림호수", text: "브금 좋다" },
    { name: "더유니크이예또팬", text: "할로윈 분위기 미쳤다" }, { name: "산책중입니다", text: "형님 오늘 몇시까지 해요?" },
    { name: "오늘도함께", text: "ㅎㅇㅎㅇ" }, { name: "예또팬", text: "이거 무슨 노래에요?" }, { name: "부아앙", text: "방송 잘 보고 있어요!", amount: 5000 },
    { name: "초사단_미카엘", text: "화질 좋네요" }, { name: "은버들", text: "오늘 텐션 좋다" }
  ];
  var d = 0;
  setInterval(function () {
    if (document.hidden) return;
    add(DEMO[d++ % DEMO.length]);
  }, 3500);

  // 보내기 — Enter 로 보내고 Shift+Enter 는 줄바꿈. 로그아웃 상태면 로그인 화면으로
  var form = fw.querySelector("[data-fchat-form]");
  var input = fw.querySelector("[data-fchat-input]");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (root.getAttribute("data-auth") === "out") {
      location.hash = "login";
      return;
    }
    var text = input.value.trim();
    if (!text) return;
    list.scrollTop = list.scrollHeight;
    add({ name: "토비라마", text: text, me: true });
    input.value = "";
    input.dispatchEvent(new Event("input"));
  });
  /* 비로그인 (67427:72843) — 입력칸 안내 "로그인 후 채팅에 참여할 수 있어요", 입력칸을 누르면 로그인 화면으로 */
  function authInput() {
    var out = root.getAttribute("data-auth") === "out";
    input.placeholder = out ? "로그인 후 채팅에 참여할 수 있어요" : "메시지 입력";
    input.readOnly = out;
  }
  input.addEventListener("click", function () {
    if (root.getAttribute("data-auth") === "out") location.hash = "login";
  });
  authInput();
  new MutationObserver(authInput).observe(root, { attributes: true, attributeFilter: ["data-auth"] });

  /* 방송 종료 (67427:72975) — 서버 연동 전 미리보기는 #ended. 다시보기로 이동 → 아래 "이 채널의 다시보기" */
  var ended = fw.querySelector("[data-fplayer-ended]");
  function syncEnded() {
    var on = location.hash === "#ended";
    ended.hidden = !on;
    box.classList.toggle("is-ended", on);
    if (on && video && !video.paused) video.pause();
    if (endedBtn) {
      endedBtn.classList.toggle("is-active", on);
      endedBtn.setAttribute("aria-pressed", on ? "true" : "false");
    }
  }
  /* [미리보기] 다시보기 정렬 옆 "방송종료" 칩 — #ended 켜고 끄고 플레이어로 올라감 */
  var endedBtn = fw.querySelector("[data-fended-toggle]");
  if (endedBtn) endedBtn.addEventListener("click", function (e) {
    e.stopPropagation(); // 공통 칩 선택 코드가 켜짐 표시를 다시 덮지 않게
    if (location.hash === "#ended") history.replaceState(null, "", location.pathname + location.search);
    else history.replaceState(null, "", "#ended");
    syncEnded();
    window.scrollTo({ top: 0, behavior: "smooth" });
    var main = fw.querySelector(".fwatch__main");
    if (main) main.scrollTo({ top: 0, behavior: "smooth" });
  });
  fw.querySelector("[data-fplayer-replay]").addEventListener("click", function (e) {
    e.preventDefault();
    var t = document.getElementById("wmore-title");
    if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  window.addEventListener("hashchange", syncEnded);
  syncEnded();

  // 작업표 14 (11/17) — 모바일에서 입력칸 밖을 누르면 키보드를 닫고 화면이 원래대로 돌아옴
  document.addEventListener("touchstart", function (e) {
    if (document.activeElement === input && !form.contains(e.target)) input.blur();
  }, { passive: true });

  // 모바일 — 글이 있으면 입력칸 오른쪽 보내기 버튼을 보여줌 (66132:110337)
  var go = fw.querySelector("[data-fchat-go]");
  input.addEventListener("input", function () {
    var has = !!this.value.trim();
    form.classList.toggle("has-text", has);
    if (go) go.setAttribute("aria-disabled", has ? "false" : "true");
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  /* 채팅 보이스 (66132:105659) — 후원 팝오버의 목소리 버튼으로 열면 그 팝오버 자리에 목록. ← 로 돌아감,
     줄을 누르면 그 목소리로 바꾸고 돌아감 [구현 제안] */
  var voice = document.getElementById("fvoice");
  var voiceFrom = null;
  function voiceBack(focus) {
    if (voice.hidden) return;
    voice.hidden = true;
    if (voiceFrom) {
      voiceFrom.hidden = false;
      if (focus) voiceFrom.querySelector("[data-donate-voice]").focus();
    }
    voiceFrom = null;
  }
  var voiceBtns = fw.querySelectorAll("[data-donate-voice]");
  for (var vb = 0; vb < voiceBtns.length; vb++) voiceBtns[vb].addEventListener("click", function () {
    voiceFrom = this.closest(".donate");
    voiceFrom.hidden = true;
    voice.hidden = false;
    voice.querySelector('.fvoice__item[aria-pressed="true"]').focus();
  });
  voice.querySelector("[data-fvoice-back]").addEventListener("click", function () { voiceBack(true); });
  var voiceItems = voice.querySelectorAll("[data-fvoice]");
  for (var vi = 0; vi < voiceItems.length; vi++) voiceItems[vi].addEventListener("click", function () {
    var name = this.getAttribute("data-fvoice");
    for (var i = 0; i < voiceItems.length; i++) voiceItems[i].setAttribute("aria-pressed", voiceItems[i] === this ? "true" : "false");
    for (var j = 0; j < voiceBtns.length; j++) voiceBtns[j].querySelector("span").textContent = name;
    voiceBack(true);
  });

  // 미리 듣기 (67427:79878) — [구현 제안] 목소리 파일 연동 전이라 2초 동안 재생 중 표시만
  var previews = voice.querySelectorAll("[data-fvoice-preview]");
  for (var pv = 0; pv < previews.length; pv++) previews[pv].addEventListener("click", function () {
    var btn = this;
    for (var i = 0; i < previews.length; i++) previews[i].classList.remove("is-playing");
    btn.classList.add("is-playing");
    clearTimeout(btn._t);
    btn._t = setTimeout(function () { btn.classList.remove("is-playing"); }, 2000);
  });

  /* 유저 찾기 (66132:107275) — 참여자 수 버튼으로 열고 X · ESC 로 닫음. 검색어가 들어간 이름만 보여줌 */
  var users = document.getElementById("fusers");
  // PC 는 채팅 메뉴의 참여자 수, 모바일은 재생화면 탭 정보의 참여자 수(66132:100461)
  var usersBtns = fw.querySelectorAll("[data-fusers-btn]");
  var usersBtn = usersBtns[0];
  var search = users.querySelector("[data-fusers-search]");
  function usersToggle(open) {
    users.hidden = !open;
    for (var i = 0; i < usersBtns.length; i++) usersBtns[i].setAttribute("aria-expanded", open ? "true" : "false");
    if (open) search.focus();
    else closeUser();
  }
  for (var ub = 0; ub < usersBtns.length; ub++) usersBtns[ub].addEventListener("click", function () {
    usersBtn = this;
    usersToggle(users.hidden);
  });
  users.querySelector("[data-fusers-close]").addEventListener("click", function () {
    usersToggle(false);
    usersBtn.focus();
  });
  search.addEventListener("input", function () {
    var q = this.value.trim().toLowerCase();
    var groups = users.querySelectorAll(".fusers__group");
    var any = false;
    for (var g = 0; g < groups.length; g++) {
      var rows = groups[g].querySelectorAll("li");
      var shown = 0;
      for (var r = 0; r < rows.length; r++) {
        var hit = !q || rows[r].textContent.toLowerCase().indexOf(q) > -1;
        rows[r].hidden = !hit;
        if (hit) shown++;
      }
      groups[g].hidden = !shown;
      if (shown) any = true;
    }
    users.querySelector("[data-fusers-none]").hidden = any;
  });

  /* 유저 팝업 (66132:107341) — 채팅 이름 · 랭킹 · 유저 찾기 줄을 누르면 그 줄 높이에 맞춰 채팅 왼쪽에 띄움.
     X · 바깥 클릭 · ESC 로 닫힘. 즐겨찾기한 날짜 · 프로필 사진은 서버 연동 전이라 시안 값 */
  var pop = document.getElementById("fuser");
  var popFrom = null;
  function closeUser(focus) {
    if (pop.hidden) return;
    pop.hidden = true;
    if (popFrom) {
      popFrom.classList.remove("is-on");
      if (focus) popFrom.focus();
    }
    popFrom = null;
  }
  fw.addEventListener("click", function (e) {
    var who = e.target.closest("[data-fuser]");
    if (!who) return;
    var same = popFrom === who;
    closeUser();
    if (same) return;
    popFrom = who;
    who.classList.add("is-on");
    var name = who.querySelector("span, b") || who;
    pop.querySelector("[data-fuser-name]").textContent = name.textContent.trim();
    pop.hidden = false;
    // 모바일은 아래 시트로 뜨고, PC 는 누른 줄 높이에 맞춤 (채팅 칸 안으로)
    if (matchMedia("(min-width: 768px)").matches) {
      var box = chat.getBoundingClientRect();
      var at = who.getBoundingClientRect();
      var top = Math.max(8, Math.min(at.top - box.top - 12, box.height - pop.offsetHeight - 8));
      pop.style.top = top + "px";
    } else pop.style.top = "";
    pop.querySelector("[data-fuser-close]").focus();
  });
  pop.querySelector("[data-fuser-close]").addEventListener("click", function () { closeUser(true); });
  document.addEventListener("click", function (e) {
    if (!pop.hidden && !pop.contains(e.target) && !e.target.closest("[data-fuser]")) closeUser();
  });
  // ESC — 유저 팝업 → 채팅 보이스 → 유저 찾기 순서로 하나씩 닫음 (후원 팝오버 ESC 보다 먼저)
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!pop.hidden) closeUser(true);
    else if (!voice.hidden) voiceBack(true);
    else if (!users.hidden) {
      usersToggle(false);
      usersBtn.focus();
    } else return;
    e.stopImmediatePropagation();
  }, true);
})();

/* 하단 내비 "내 정보" (65183:65641) — 로그인/로그아웃 × 선택/선택 안 됨 4가지.
   선택: 로그아웃이면 로그인 · 회원가입 화면, 로그인이면 "내 정보"로 여는 모바일 메뉴 드로어가 열려 있을 때.
   "내 정보"가 선택되면 지금 페이지 메뉴(홈 · 라이브 · 크리에이터)의 선택 표시는 끔 */
(function () {
  var root = document.documentElement;
  var account = document.getElementById("bn-account");
  if (!account) return;
  var current = document.querySelector(".bottom-nav__item.is-active:not(#bn-account)");
  var mobile = matchMedia("(max-width: 767px)");
  function sync() {
    var view = root.getAttribute("data-view");
    // data-current: "내 정보" 자체가 지금 페이지 (설정)
    var on = (account.hasAttribute("data-current") && !view) || view === "login" || view === "signup" ||
      (root.getAttribute("data-auth") !== "out" && mobile.matches && root.getAttribute("data-drawer") === "open");
    account.classList.toggle("is-active", on);
    if (current) current.classList.toggle("is-active", !on);
  }
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["data-view", "data-auth", "data-drawer"] });
  mobile.addEventListener("change", sync);
  sync();
})();

/* PC 알림 팝업 (64686:113964) — GNB 종 아이콘으로 열고 닫음. X · 바깥 클릭 · ESC 로도 닫힘.
   목록은 모바일 알림 화면(#notice-view)과 같은 내용이라 복사해 씀 */
(function () {
  var btn = document.getElementById("notice-btn");
  var pop = document.getElementById("notice-pop");
  if (!btn || !pop) return;
  var body = pop.querySelector("[data-notice-body]");
  var groups = document.querySelectorAll("#notice-view .notice-group");
  for (var i = 0; i < groups.length; i++) {
    var copy = groups[i].cloneNode(true);
    copy.removeAttribute("data-node-id");
    body.appendChild(copy);
  }
  function toggle(open) {
    pop.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  btn.addEventListener("click", function () { toggle(pop.hidden); });
  pop.querySelector("[data-notice-close]").addEventListener("click", function () {
    toggle(false);
    btn.focus();
  });
  document.addEventListener("click", function (e) {
    if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) toggle(false);
  });
  // 캡처 단계에서 먼저 받아, 영상 상세의 후원 패널처럼 ESC 를 쓰는 다른 화면은 함께 닫히지 않게 함
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !pop.hidden) {
      e.stopImmediatePropagation();
      toggle(false);
      btn.focus();
    }
  }, true);
})();

/* 언어 변경 팝업 (65514:33873) — PC 지구본 아이콘(로그인 · 로그아웃 상태 각각) · 모바일 앱바 언어 아이콘으로 열고 닫음.
   팝업 하나를 누른 아이콘이 있는 헤더로 옮겨, 아이콘 아래 3px · 가운데에 띄움 (화면 밖으로는 8px 안쪽까지).
   바깥 클릭 · ESC 로 닫힘. 번역 기능은 아직 없어 선택 표시만 바꿈 */
(function () {
  var pop = document.getElementById("lang-pop");
  var btns = document.querySelectorAll("[data-lang-btn]");
  if (!pop || !btns.length) return;
  var items = pop.querySelectorAll(".lang-pop__item");
  var owner = null;

  function close() {
    if (pop.hidden) return;
    pop.hidden = true;
    if (owner) owner.setAttribute("aria-expanded", "false");
  }
  function place() {
    var wrap = pop.offsetParent.getBoundingClientRect();
    var r = owner.getBoundingClientRect();
    var w = pop.offsetWidth;
    var left = Math.min(Math.max(r.left + r.width / 2 - w / 2, 8), window.innerWidth - w - 8);
    pop.style.left = left - wrap.left + "px";
    pop.style.top = r.bottom + 3 - wrap.top + "px";
  }
  function open(btn) {
    owner = btn;
    var host = btn.closest(".top-nav__inner, .mo-appbar, .wbar, .lnb");
    if (host && pop.parentNode !== host) host.appendChild(pop);
    pop.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    place();
  }
  for (var i = 0; i < btns.length; i++) {
    btns[i].addEventListener("click", function () {
      var same = owner === this && !pop.hidden;
      close();
      if (!same) open(this);
    });
  }
  for (var k = 0; k < items.length; k++) {
    items[k].addEventListener("click", function () {
      for (var j = 0; j < items.length; j++) items[j].setAttribute("aria-checked", items[j] === this ? "true" : "false");
      setLabels(this.textContent.trim());
      syncMenu(this.lang);
      close();
      owner.focus();
    });
  }
  function setLabels(name) {
    var labels = document.querySelectorAll("[data-lang-label]");
    for (var q = 0; q < labels.length; q++) labels[q].textContent = name;
  }
  // 내 정보 메뉴의 언어 버튼(한 · EN · 日 · 简 · 繁)과 같은 선택을 씀. 繁 은 이 팝업에 없어 고르면 팝업엔 선택 없음
  var menuBtns = document.querySelectorAll("[data-me-lang]");
  function syncMenu(lang) {
    for (var m = 0; m < menuBtns.length; m++) menuBtns[m].setAttribute("aria-pressed", menuBtns[m].getAttribute("data-me-lang") === lang ? "true" : "false");
  }
  for (var b = 0; b < menuBtns.length; b++) {
    menuBtns[b].addEventListener("click", function () {
      var lang = this.getAttribute("data-me-lang");
      for (var j = 0; j < items.length; j++) items[j].setAttribute("aria-checked", items[j].lang === lang ? "true" : "false");
      setLabels(this.getAttribute("aria-label"));
      syncMenu(lang);
    });
  }
  document.addEventListener("click", function (e) {
    if (!pop.hidden && !pop.contains(e.target) && !owner.contains(e.target)) close();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !pop.hidden) {
      e.stopImmediatePropagation();
      close();
      owner.focus();
    }
  }, true);
  // 영상 상세 더보기 메뉴의 "언어 변경"에서 ⋮ 버튼 아래로 엶
  window.funOpenLangPop = function (btn) {
    close();
    open(btn);
  };
  // 창 폭이 바뀌면 아이콘 위치도 바뀌므로 다시 맞춤
  // PC ↔ 모바일 폭을 넘어가 누른 아이콘이 사라지면 닫음
  window.addEventListener("resize", function () {
    if (pop.hidden) return;
    if (owner.offsetParent) place();
    else close();
  });
})();

/* GNB 아이콘 호버 레이어 — data-tooltip 이 있는 버튼에 마우스를 올리면 바로 띄우고, 벗어나면 닫음.
   body 에 붙인 레이어 하나를 버튼 아래 가운데로 옮겨 씀. 키보드 포커스에서도 같은 레이어 표시 */
(function () {
  var targets = document.querySelectorAll("[data-tooltip]");
  if (!targets.length) return;
  var layer = document.createElement("div");
  layer.className = "hover-layer";
  layer.setAttribute("role", "tooltip");
  layer.hidden = true;
  document.body.appendChild(layer);
  var current = null;

  function show(el) {
    // 알림 팝업처럼 버튼이 연 창이 떠 있으면 겹치지 않게 띄우지 않음
    if (el.getAttribute("aria-expanded") === "true") return hide();
    current = el;
    layer.textContent = el.getAttribute("data-tooltip");
    layer.hidden = false;
    // 버튼(48px) 대신 보이는 아이콘 그림(24px) 기준으로 아래 10px 에 띄움
    var icon = el.querySelector("img") || el;
    var r = icon.getBoundingClientRect();
    var w = layer.offsetWidth;
    // 화면 밖으로 나가지 않게 좌우 8px 안쪽으로 맞춤
    var left = Math.min(Math.max(r.left + r.width / 2 - w / 2, 8), window.innerWidth - w - 8);
    layer.style.left = left + "px";
    layer.style.top = r.bottom + 10 + "px";
  }
  function hide() {
    current = null;
    layer.hidden = true;
  }

  for (var i = 0; i < targets.length; i++) {
    targets[i].addEventListener("mouseenter", function () { show(this); });
    targets[i].addEventListener("mouseleave", hide);
    targets[i].addEventListener("focus", function () {
      if (this.matches(":focus-visible")) show(this);
    });
    targets[i].addEventListener("blur", hide);
    // 누르면 팝업 등이 열리므로 일단 닫고, 마우스가 남아 있으면 바뀐 상태에 맞춰 다시 판단
    targets[i].addEventListener("click", function () {
      var el = this;
      hide();
      setTimeout(function () { if (el.matches(":hover")) show(el); }, 0);
    });
  }
  // 레이어는 화면 고정 위치라 스크롤·크기 변경 시 버튼과 어긋나지 않게 닫음
  window.addEventListener("scroll", function () { if (current) hide(); }, { passive: true });
  window.addEventListener("resize", function () { if (current) hide(); });
})();

// 서비스 소개 — WHY FUNNATION 카드 캐러셀 (화살표 · 점 · 좌우 밀기)
(function () {
  var root = document.querySelector("[data-about-carousel]");
  if (!root) return;
  var track = root.querySelector("[data-carousel-track]");
  var cards = track.children;
  var dots = root.querySelectorAll("[data-carousel-dot]");
  var prev = root.querySelector("[data-carousel-prev]");
  var next = root.querySelector("[data-carousel-next]");
  var index = 0;

  // 시안은 첫 카드에서도 양쪽 화살표가 모두 켜져 있음 — 끝에서 처음으로 돌아감
  function go(i) {
    index = (i + cards.length) % cards.length;
    track.style.setProperty("--index", index);
    for (var c = 0; c < cards.length; c++) {
      cards[c].classList.toggle("is-active", c === index);
      cards[c].classList.toggle("is-before", c < index);
      cards[c].setAttribute("aria-hidden", c === index ? "false" : "true");
    }
    for (var d = 0; d < dots.length; d++) {
      dots[d].classList.toggle("is-active", d === index);
      dots[d].setAttribute("aria-current", d === index ? "true" : "false");
    }
  }

  prev.addEventListener("click", function () { go(index - 1); });
  next.addEventListener("click", function () { go(index + 1); });
  for (var d = 0; d < dots.length; d++) {
    dots[d].addEventListener("click", (function (n) { return function () { go(n); }; })(d));
  }
  // 옆에 걸친 카드를 누르면 그 카드로
  for (var c = 0; c < cards.length; c++) {
    cards[c].addEventListener("click", (function (n) { return function () { if (n !== index) go(n); }; })(c));
  }

  // 터치로 좌우 밀기 — 40px 넘게 밀면 넘김
  var startX = null;
  track.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener("touchend", function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    startX = null;
    var to = index + (dx < 0 ? 1 : -1);
    if (Math.abs(dx) > 40 && to >= 0 && to < cards.length) go(to);
  });

  go(0);
})();

/* 준비 중 메뉴 (LNB 크리에이터 랭킹 등) — 이동하지 않고 알림만 띄움. data-coming-soon 을 단 링크·버튼 공통 */
document.addEventListener("click", function (e) {
  var el = e.target.closest("[data-coming-soon]");
  if (!el) return;
  e.preventDefault();
  alert("서비스 준비 중입니다.");
});

/* ============================================================
   설정 (settings.html · Figma 66318:13684) — 계정 · 알림 · 보안 탭, 모달 · 시트 · 토스트.
   서버 연동 전이라 저장 · 연결 · 탈퇴는 화면 상태만 바꿈
   ============================================================ */
(function () {
  var page = document.querySelector(".page--settings");
  if (!page) return;
  var mobile = matchMedia("(max-width: 767px)");

  /* ---------- 토스트 (3초) ---------- */
  var toastEl = document.querySelector(".st-toast");
  var toastTimer;
  function toast(text) {
    toastEl.querySelector("[data-toast-text]").textContent = text;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3000);
  }

  /* ---------- 모달 · 시트 ---------- */
  var openStack = [];
  function openLayer(id, opener) {
    var el = document.getElementById(id);
    if (!el) return;
    // 시트에서 모달을 열면 시트는 닫고 모달만
    if (openStack.length && el.classList.contains("st-modal")) {
      var top = openStack[openStack.length - 1];
      if (top.el.classList.contains("st-sheet")) closeLayer(true);
    }
    el.hidden = false;
    openStack.push({ el: el, opener: opener || document.activeElement });
    var f = el.querySelector(".st-modal__btn--primary, .st-modal__btn--danger, .st-modal__btn, .st-sheet__item, .st-seg__item");
    if (f) f.focus();
  }
  function closeLayer(keepFocus) {
    var item = openStack.pop();
    if (!item) return;
    item.el.hidden = true;
    if (!keepFocus && item.opener && item.opener.focus) item.opener.focus();
  }
  document.addEventListener("click", function (e) {
    var op = e.target.closest("[data-modal-open], [data-sheet-open]");
    if (op && !op.disabled) {
      e.preventDefault();
      openLayer(op.getAttribute("data-modal-open") || op.getAttribute("data-sheet-open"), op);
      return;
    }
    if (e.target.closest("[data-modal-close]")) { closeLayer(); return; }
    // 어두운 바깥을 누르면 닫힘
    if (e.target.classList && (e.target.classList.contains("st-modal") || e.target.classList.contains("st-sheet"))) closeLayer();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && openStack.length) closeLayer();
  });

  /* ---------- 탭 (#account · #notify · #security) ---------- */
  var tabs = page.querySelectorAll("[data-settings-tab]");
  var panels = page.querySelectorAll("[data-settings-panel]");
  var pendingLeave = null; // 저장 안 한 변경이 있을 때 "나가기" 뒤 할 일
  function show(name) {
    if (!page.querySelector('[data-settings-panel="' + name + '"]')) name = "account";
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute("data-settings-tab") === name;
      tabs[i].classList.toggle("subnav__tab--active", on);
      tabs[i].setAttribute("aria-selected", on ? "true" : "false");
      if (on) tabs[i].setAttribute("aria-current", "page"); else tabs[i].removeAttribute("aria-current");
    }
    for (var j = 0; j < panels.length; j++) panels[j].hidden = panels[j].getAttribute("data-settings-panel") !== name;
  }
  function currentTab() { return location.hash.replace("#", "") || "account"; }
  for (var t = 0; t < tabs.length; t++) {
    tabs[t].addEventListener("click", function (e) {
      e.preventDefault();
      var name = this.getAttribute("data-settings-tab");
      if (name === currentTab()) return;
      var go = function () { history.replaceState(null, "", "#" + name); show(name); };
      if (isDirty()) { pendingLeave = function () { resetAccount(); go(); }; openLayer("unsaved-modal", this); }
      else go();
    });
  }
  window.addEventListener("hashchange", function () { show(currentTab()); });
  show(currentTab());

  /* ---------- 계정 ---------- */
  var nickInput = page.querySelector("[data-nickname-input]");
  var nickBtn = page.querySelector("[data-nickname-change]");
  var bio = page.querySelector("[data-bio-input]");
  var bioCount = page.querySelector("[data-bio-count]");
  var saved = { nick: nickInput.value, bio: bio.value };
  function isDirty() { return bio.value !== saved.bio || nickInput.value.trim() !== saved.nick; }
  function resetAccount() { bio.value = saved.bio; nickInput.value = saved.nick; syncNick(); syncBio(); }
  function syncNick() { var v = nickInput.value.trim(); nickBtn.disabled = !v || v === saved.nick; }
  function syncBio() { bioCount.textContent = bio.value.length; }
  nickInput.addEventListener("input", syncNick);
  bio.addEventListener("input", syncBio);
  nickBtn.addEventListener("click", function () {
    document.querySelector("[data-nickname-from]").textContent = saved.nick;
    document.querySelector("[data-nickname-to]").textContent = nickInput.value.trim();
    openLayer("nickname-modal", nickBtn);
  });
  document.querySelector("[data-nickname-confirm]").addEventListener("click", function () {
    saved.nick = nickInput.value.trim();
    nickInput.value = saved.nick;
    var labels = document.querySelectorAll("[data-nickname-label], .profile__name");
    for (var i = 0; i < labels.length; i++) labels[i].textContent = saved.nick;
    syncNick();
    closeLayer();
    toast("변경사항을 저장했어요.");
  });
  page.querySelector("[data-account-save]").addEventListener("click", function () {
    saved.bio = bio.value;
    toast("변경사항을 저장했어요.");
  });
  // 프로필 사진 — 고른 파일을 바로 미리 보여 줌 / 삭제하면 기본 이미지
  var photoImgs = page.querySelectorAll("[data-profile-img]");
  function setPhoto(src, isDefault) {
    for (var i = 0; i < photoImgs.length; i++) {
      photoImgs[i].src = src;
      photoImgs[i].parentNode.classList.toggle("is-default", !!isDefault);
    }
  }
  var photoInputs = document.querySelectorAll("[data-photo-input]");
  for (var p = 0; p < photoInputs.length; p++) {
    photoInputs[p].addEventListener("change", function () {
      var file = this.files && this.files[0];
      this.value = "";
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () { setPhoto(reader.result, false); };
      reader.readAsDataURL(file);
      if (openStack.length) closeLayer(true);
      toast("변경사항을 저장했어요.");
    });
  }
  document.querySelector("[data-photo-delete]").addEventListener("click", function () {
    setPhoto("assets/imgAccountCircle.svg", true);
    closeLayer();
  });
  // 저장 안 하고 홈으로 나가기
  var back = page.querySelector("[data-settings-leave]");
  back.addEventListener("click", function (e) {
    if (!isDirty() || currentTab() !== "account") return;
    e.preventDefault();
    var href = this.href;
    pendingLeave = function () { location.href = href; };
    openLayer("unsaved-modal", this);
  });
  document.querySelector("[data-unsaved-leave]").addEventListener("click", function () {
    closeLayer(true);
    if (pendingLeave) pendingLeave();
    pendingLeave = null;
  });

  /* ---------- 알림 — 바꾸면 바로 저장 ---------- */
  function notifySaved() { toast("알림 설정을 저장했어요."); }
  var table = page.querySelector("[data-notify-table]");
  var appNote = page.querySelector("[data-app-off-note]");
  function syncApp(on) {
    table.classList.toggle("is-app-off", !on);
    appNote.hidden = on;
    var cells = table.querySelectorAll('.st-check[data-col="app"]');
    for (var i = 0; i < cells.length; i++) {
      if (on) cells[i].removeAttribute("aria-disabled"); else cells[i].setAttribute("aria-disabled", "true");
    }
  }
  var dndSwitches = page.querySelectorAll("[data-dnd-switch]");
  var timeBtns = page.querySelectorAll("[data-time-btn]");
  function syncDnd(on) {
    for (var i = 0; i < dndSwitches.length; i++) dndSwitches[i].setAttribute("aria-checked", on ? "true" : "false");
    for (var j = 0; j < timeBtns.length; j++) timeBtns[j].disabled = !on;
  }
  page.addEventListener("click", function (e) {
    var sw = e.target.closest(".st-switch");
    if (sw) {
      var on = sw.getAttribute("aria-checked") !== "true";
      sw.setAttribute("aria-checked", on ? "true" : "false");
      if (sw.getAttribute("data-channel") === "app") syncApp(on);
      if (sw.hasAttribute("data-dnd-switch")) syncDnd(on);
      if (sw.hasAttribute("data-notify-change")) notifySaved();
      return;
    }
    var ck = e.target.closest(".st-check");
    if (ck && ck.getAttribute("aria-disabled") !== "true") {
      ck.setAttribute("aria-checked", ck.getAttribute("aria-checked") === "true" ? "false" : "true");
      notifySaved();
    }
  });
  syncApp(page.querySelector('[data-channel="app"]').getAttribute("aria-checked") === "true");

  // 방해금지 시간 — 0~47 (30분 단위)
  var times = { start: 44, end: 16 };
  // 입력칸은 "오전 08:00", 드롭다운 목록은 "오후 9:00" (시안 66318:17170)
  function label(i, noPad) {
    var h = Math.floor(i / 2), m = i % 2 ? "30" : "00";
    var ampm = h < 12 ? "오전" : "오후";
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return ampm + " " + (h12 < 10 && !noPad ? "0" + h12 : h12) + ":" + m;
  }
  function renderTimes() {
    ["start", "end"].forEach(function (k) {
      var els = document.querySelectorAll('[data-time-value="' + k + '"], [data-seg-value="' + k + '"]');
      for (var i = 0; i < els.length; i++) els[i].textContent = label(times[k]);
    });
    page.querySelector("[data-dnd-summary]").textContent = "매일 " + label(times.start) + " ~ " + label(times.end);
  }
  // PC 드롭다운
  var menus = page.querySelectorAll("[data-time-menu]");
  function closeMenus() {
    for (var i = 0; i < menus.length; i++) menus[i].hidden = true;
    for (var j = 0; j < timeBtns.length; j++) timeBtns[j].setAttribute("aria-expanded", "false");
  }
  function openMenu(key, btn) {
    var menu = page.querySelector('[data-time-menu="' + key + '"]');
    var html = "";
    for (var i = 0; i < 48; i++) html += '<li role="option" data-i="' + i + '" aria-selected="' + (i === times[key]) + '">' + label(i, true) + "</li>";
    menu.innerHTML = html;
    closeMenus();
    menu.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    var sel = menu.querySelector('[aria-selected="true"]');
    menu.scrollTop = sel.offsetTop - 6 - 72;
    menu.onclick = function (e) {
      var li = e.target.closest("li");
      if (!li) return;
      times[key] = +li.getAttribute("data-i");
      renderTimes();
      closeMenus();
      btn.focus();
      notifySaved();
    };
  }
  for (var tb = 0; tb < timeBtns.length; tb++) {
    timeBtns[tb].addEventListener("click", function (e) {
      e.stopPropagation();
      var key = this.getAttribute("data-time-btn");
      if (mobile.matches) { openSheet(key, this); return; }
      if (this.getAttribute("aria-expanded") === "true") closeMenus(); else openMenu(key, this);
    });
  }
  document.addEventListener("click", function (e) { if (!e.target.closest(".st-menu")) closeMenus(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenus(); });

  // 모바일 시간 시트 — 오전/오후 · 시 · 분 휠 (스크롤 스냅)
  var draft = { start: 0, end: 0 }, seg = "start";
  var cols = {
    ampm: document.querySelector('[data-wheel-col="ampm"]'),
    hour: document.querySelector('[data-wheel-col="hour"]'),
    min: document.querySelector('[data-wheel-col="min"]')
  };
  cols.ampm.innerHTML = "<li>오전</li><li>오후</li>";
  var hh = ""; for (var h = 1; h <= 12; h++) hh += "<li>" + h + "</li>";
  cols.hour.innerHTML = hh;
  cols.min.innerHTML = "<li>00</li><li>30</li>";
  function colIndex(col) { return Math.max(0, Math.min(col.children.length - 1, Math.round(col.scrollTop / 48))); }
  function markCol(col) {
    var idx = colIndex(col);
    for (var i = 0; i < col.children.length; i++) col.children[i].classList.toggle("is-on", i === idx);
  }
  function wheelValue() {
    var pm = colIndex(cols.ampm) === 1, h12 = colIndex(cols.hour) + 1, half = colIndex(cols.min);
    var h24 = (h12 % 12) + (pm ? 12 : 0);
    return h24 * 2 + half;
  }
  function setWheel(i) {
    var h = Math.floor(i / 2);
    cols.ampm.scrollTop = (h >= 12 ? 1 : 0) * 48;
    cols.hour.scrollTop = ((h % 12 === 0 ? 12 : h % 12) - 1) * 48;
    cols.min.scrollTop = (i % 2) * 48;
    Object.keys(cols).forEach(function (k) { markCol(cols[k]); });
  }
  Object.keys(cols).forEach(function (k) {
    var col = cols[k];
    col.addEventListener("scroll", function () {
      markCol(col);
      draft[seg] = wheelValue();
      document.querySelector('[data-seg-value="' + seg + '"]').textContent = label(draft[seg]);
    });
    col.addEventListener("click", function (e) {
      var li = e.target.closest("li");
      if (li) col.scrollTo({ top: Array.prototype.indexOf.call(col.children, li) * 48, behavior: "smooth" });
    });
  });
  var segBtns = document.querySelectorAll("[data-seg]");
  function selectSeg(key) {
    seg = key;
    for (var i = 0; i < segBtns.length; i++) segBtns[i].setAttribute("aria-selected", segBtns[i].getAttribute("data-seg") === key ? "true" : "false");
    setWheel(draft[key]);
  }
  for (var sb = 0; sb < segBtns.length; sb++) segBtns[sb].addEventListener("click", function () { selectSeg(this.getAttribute("data-seg")); });
  function openSheet(key, opener) {
    draft.start = times.start; draft.end = times.end;
    renderTimes();
    openLayer("time-sheet", opener);
    selectSeg(key);
  }
  document.querySelector("[data-time-sheet-ok]").addEventListener("click", function () {
    times.start = draft.start; times.end = draft.end;
    renderTimes();
    closeLayer();
    notifySaved();
  });
  renderTimes();

  /* ---------- 보안 ---------- */
  var pwForm = page.querySelector("[data-pw-form]");
  var pwInputs = pwForm.querySelectorAll("[data-pw-input]");
  var pwSubmit = pwForm.querySelector("[data-pw-submit]");
  var pwMismatch = pwForm.querySelector("[data-pw-mismatch]");
  function syncPw() {
    var a = pwInputs[0].value, b = pwInputs[1].value, c = pwInputs[2].value;
    var mismatch = !!c && b !== c;
    pwMismatch.hidden = !mismatch;
    pwSubmit.disabled = !a || !b || !c || mismatch;
  }
  for (var pi = 0; pi < pwInputs.length; pi++) pwInputs[pi].addEventListener("input", syncPw);
  pwForm.addEventListener("click", function (e) {
    var eye = e.target.closest(".st-eye");
    if (!eye) return;
    var input = eye.parentNode.querySelector("input");
    var show = input.type === "password";
    input.type = show ? "text" : "password";
    eye.setAttribute("aria-pressed", show ? "true" : "false");
    eye.setAttribute("aria-label", show ? "비밀번호 숨기기" : "비밀번호 보기");
  });
  pwForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (pwSubmit.disabled) return;
    pwForm.reset();
    syncPw();
    openLayer("pw-done-modal", pwSubmit);
  });

  // 로그인 연결 계정 — 연결하기 ↔ 연결 해제(확인 모달)
  var unlinkRow = null;
  page.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-sns-btn]");
    if (!btn) return;
    var row = btn.closest("[data-sns]");
    var name = row.getAttribute("data-sns-name");
    if (row.classList.contains("is-linked")) {
      unlinkRow = row;
      var slots = document.querySelectorAll("[data-sns-name-slot]");
      for (var i = 0; i < slots.length; i++) slots[i].textContent = name;
      openLayer("sns-unlink-modal", btn);
    } else {
      row.classList.add("is-linked");
      row.querySelector("[data-sns-state]").textContent = "연결됨";
      btn.textContent = "연결 해제";
      toast(name + " 계정을 연결했어요.");
    }
  });
  document.querySelector("[data-sns-unlink]").addEventListener("click", function () {
    if (unlinkRow) {
      unlinkRow.classList.remove("is-linked");
      unlinkRow.querySelector("[data-sns-state]").textContent = "연결 안 됨";
      unlinkRow.querySelector("[data-sns-btn]").textContent = "연결하기";
    }
    closeLayer();
  });
  // 연결된 서비스 끊기
  document.querySelector("[data-app-unlink]").addEventListener("click", function () {
    var row = page.querySelector("[data-app-row]");
    if (row) row.remove();
    page.querySelector("[data-apps-empty]").hidden = false;
    closeLayer(true);
  });

  // 회원 탈퇴 — '탈퇴합니다' 그대로 입력해야 버튼이 켜짐
  var leaveInput = page.querySelector("[data-leave-input]");
  var leaveBtn = page.querySelector("[data-leave-submit]");
  leaveInput.addEventListener("input", function () { leaveBtn.disabled = leaveInput.value.trim() !== "탈퇴합니다"; });
  document.querySelector("[data-leave-confirm]").addEventListener("click", function () {
    closeLayer(true);
    openLayer("leave-done-modal");
  });

  /* ---------- 모바일 짧은 안내 문구 (placeholder) ---------- */
  var phs = page.querySelectorAll("[data-mo-placeholder]");
  for (var q = 0; q < phs.length; q++) phs[q].setAttribute("data-pc-placeholder", phs[q].placeholder);
  function syncPh() {
    for (var i = 0; i < phs.length; i++) phs[i].placeholder = phs[i].getAttribute(mobile.matches ? "data-mo-placeholder" : "data-pc-placeholder");
  }
  mobile.addEventListener("change", syncPh);
  syncPh();
})();

/* GNB 프로필 사진 "내 정보" (PC) — 마우스를 올리면 바로 드롭다운(#me-pop), 사진과 메뉴를 모두 벗어나면 0.2초 뒤 닫힘 (2026-12-30 사용자 요청, 이전엔 툴팁 + 눌러서 열기).
   터치 · 키보드는 눌러서 열고 닫음. 메뉴 구성은 2026-12-29 IA 기획서 기준.
   바깥 누름 · Esc · 메뉴 선택 · 창 폭 변경이면 닫힘 */
(function () {
  var btn = document.querySelector("[data-me-btn]"), pop = document.getElementById("me-pop");
  if (!btn || !pop) return;
  var root = document.documentElement;
  var themeBtns = pop.querySelectorAll("[data-me-theme]");

  function close() {
    pop.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  }
  function open() {
    pop.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    var wrap = pop.offsetParent.getBoundingClientRect(), r = btn.getBoundingClientRect();
    // 사진 가운데 아래 (언어 팝업과 같음), 화면 밖으로는 8px 안쪽까지
    var w = pop.offsetWidth, vw = document.documentElement.clientWidth;
    pop.style.left = Math.max(Math.min(r.left + r.width / 2 - w / 2, vw - w - 8), 8) - wrap.left + "px";
    pop.style.top = r.bottom + 3 - wrap.top + "px";
  }
  // 마우스 — 사진에서 메뉴로 건너가는 틈(3px)에서 닫히지 않게 잠깐 기다렸다 닫음
  var hovering = false, timer = 0;
  function enter(e) {
    if (e.pointerType !== "mouse") return;
    hovering = true;
    clearTimeout(timer);
    if (pop.hidden) {
      // 언어 팝업이 열려 있으면 겹치지 않게 닫음
      var lang = document.querySelector('[data-lang-btn][aria-expanded="true"]');
      if (lang) lang.click();
      open();
    }
  }
  function leave(e) {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX; my = e.clientY;
    clearTimeout(timer);
    timer = setTimeout(leaveCheck, 200);
  }
  // 테마를 바꾸면 화면 페이드가 잠깐 전체를 덮어 벗어난 것처럼 신호가 옴 → 마우스가 아직 사진 · 메뉴 위면 닫지 않고 다시 확인
  var mx = 0, my = 0;
  function inside(el, x, y) {
    var r = el.getBoundingClientRect();
    return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
  }
  function leaveCheck() {
    if (!pop.hidden && (inside(btn, mx, my) || inside(pop, mx, my))) { timer = setTimeout(leaveCheck, 200); return; }
    hovering = false;
    close();
  }
  document.addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
  [btn, pop].forEach(function (el) {
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
  });
  btn.addEventListener("click", function (e) {
    // 마우스로 올려 이미 열린 메뉴는 눌러도 닫지 않음 (키보드 누름은 detail 0)
    if (pop.hidden) open();
    else if (!hovering || e.detail === 0) close();
  });
  document.addEventListener("click", function (e) {
    // 테마 버튼은 LNB 테마 스위치를 코드로 누르므로(isTrusted 아님) 바깥 누름으로 치지 않음
    if (pop.hidden || !e.isTrusted || btn.contains(e.target)) return;
    // 테마 페이드 중에는 메뉴 안을 눌러도 대상이 html 로 옴 → 위치로 한 번 더 확인
    if (e.target === root && inside(pop, e.clientX, e.clientY)) return;
    if (!pop.contains(e.target) || e.target.closest("a")) close();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || pop.hidden) return;
    e.stopImmediatePropagation();
    close();
    btn.focus();
  }, true);
  window.addEventListener("resize", close);

  // 화면 테마 — 이 브라우저에 저장
  function syncTheme() {
    for (var i = 0; i < themeBtns.length; i++)
      themeBtns[i].setAttribute("aria-pressed", themeBtns[i].getAttribute("data-me-theme") === root.getAttribute("data-theme") ? "true" : "false");
  }
  for (var i = 0; i < themeBtns.length; i++) {
    // 라이트는 준비 중 — 누르면 "서비스 준비 중" 알림만, 테마는 안 바뀜 (2026-12-30 사용자 요청). 다시 열려면 이 줄과 continue 를 지우면 됨
    if (themeBtns[i].getAttribute("data-me-theme") === "light") { themeBtns[i].setAttribute("data-coming-soon", ""); continue; }
    themeBtns[i].addEventListener("click", function () {
      if (this.getAttribute("data-me-theme") !== root.getAttribute("data-theme")) window.FunThemeToggle();
    });
  }
  new MutationObserver(syncTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  syncTheme();

  // 데모 · 홈 영상 노출 수 — 홈 추천 라이브에 보일 방송 수(플레이어 + 오른쪽 칸), 이 브라우저에 저장. 모양은 styles.css [data-hl-count]
  var HL_KEY = "funnation-hl-count", hlBtns = pop.querySelectorAll("[data-me-hl]"), hl = null;
  try { hl = localStorage.getItem(HL_KEY); } catch (e) {}
  function setHl(v) {
    root.setAttribute("data-hl-count", v);
    for (var i = 0; i < hlBtns.length; i++) hlBtns[i].setAttribute("aria-pressed", hlBtns[i].getAttribute("data-me-hl") === v ? "true" : "false");
  }
  setHl(/^[01235]$/.test(hl) ? hl : "5"); // 4 는 버튼이 없음(예전 저장값이면 5)
  for (var h = 0; h < hlBtns.length; h++) {
    hlBtns[h].addEventListener("click", function () {
      var v = this.getAttribute("data-me-hl");
      setHl(v);
      try { localStorage.setItem(HL_KEY, v); } catch (e) {}
    });
  }

  // 로그아웃 — 내 정보 페이지의 로그아웃과 같게: 로그인 상태만 끄고 홈으로
  pop.querySelector("[data-me-logout]").addEventListener("click", function () {
    close();
    var auth = document.getElementById("auth-btn");
    if (auth && root.getAttribute("data-auth") !== "out") auth.click();
    if (!document.querySelector(".page--home")) location.href = "index.html";
  });
})();

/* 내 정보 (profile.html · Figma "내 정보" 보드 66398:153864) — 확인 모달 · 표시 토글(바로 저장 + 토스트) · 다음 등급 미리보기 */
(function () {
  var page = document.querySelector(".page--profile");
  if (!page) return;
  var root = document.documentElement;
  var lastFocus = null;

  function openModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    lastFocus = document.activeElement;
    m.hidden = false;
    var b = m.querySelector("button");
    if (b) b.focus();
  }
  function closeModals() {
    var open = document.querySelectorAll(".st-modal:not([hidden])");
    for (var i = 0; i < open.length; i++) open[i].hidden = true;
    if (lastFocus) lastFocus.focus();
  }
  document.addEventListener("click", function (e) {
    var opener = e.target.closest("[data-modal-open]");
    if (opener) { e.preventDefault(); openModal(opener.getAttribute("data-modal-open")); return; }
    if (e.target.closest("[data-modal-close]") || e.target.classList.contains("st-modal")) closeModals();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.querySelector(".st-modal:not([hidden])")) closeModals();
  });

  // 로그아웃 — 화면 로그인 상태만 끄고 홈으로
  var logout = document.querySelector("[data-logout-confirm]");
  if (logout) logout.addEventListener("click", function () {
    closeModals();
    var auth = document.getElementById("auth-btn");
    if (auth && root.getAttribute("data-auth") !== "out") auth.click();
    location.href = "index.html";
  });
  // 크리에이터 화면 — 크리에이터 화면은 아직 없어 닫고 토스트만
  var creator = document.querySelector("[data-creator-confirm]");
  if (creator) creator.addEventListener("click", function () {
    closeModals();
    toast("크리에이터 화면은 준비 중이에요.");
  });

  var toastEl = document.querySelector(".st-toast");
  var toastTimer;
  function toast(text) {
    if (!toastEl) return;
    toastEl.querySelector("[data-toast-text]").textContent = text;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3000);
  }

  var switches = page.querySelectorAll("[data-profile-switch]");
  for (var i = 0; i < switches.length; i++) {
    switches[i].addEventListener("click", function () {
      var on = this.getAttribute("aria-checked") !== "true";
      this.setAttribute("aria-checked", on ? "true" : "false");
      var name = this.getAttribute("data-profile-switch");
      var code = name.charCodeAt(name.length - 1) - 0xac00;
      var josa = code >= 0 && code < 11172 && code % 28 === 0 ? "를" : "을";
      toast(name + josa + (on ? " 켰어요." : " 껐어요."));
    });
  }

  // 다음 등급 미리보기 — VIP → VVIP 모습, 되돌리기로 복귀
  var card = page.querySelector("[data-grade-card]");
  if (!card) return;
  var q = function (s) { return card.querySelector(s); };
  var steps = card.querySelectorAll(".grade-step");
  var states = {
    now: { name: "VIP", recent: "최근 30일 300,000원", fill: "23%", from: "VIP", pct: "23%", to: "VVIP",
      next: "다음 등급까지 <strong>999,000원</strong> 후원 필요", benefit: "후원 알림에 VIP 배지 · 채팅 닉네임 반짝임", cur: 1 },
    preview: { name: "VVIP", recent: "최근 30일 1,299,000원부터", fill: "100%", from: "VIP", pct: "100%", to: "VVIP",
      next: "VVIP 달성 시 이렇게 보여요.", benefit: "후원 알림에 VVIP 배지 · 입장 알림 강조 · 채팅 닉네임 반짝임", cur: 2 }
  };
  function show(key) {
    var s = states[key];
    var preview = key === "preview";
    card.classList.toggle("is-preview", preview);
    q("[data-grade-name]").textContent = s.name;
    q("[data-grade-preview-badge]").hidden = !preview;
    q("[data-grade-recent]").textContent = s.recent;
    q("[data-grade-fill]").style.width = s.fill;
    q("[data-grade-from]").textContent = s.from;
    q("[data-grade-pct]").textContent = s.pct;
    q("[data-grade-to]").textContent = s.to;
    q("[data-grade-next]").innerHTML = s.next;
    q("[data-grade-benefit]").textContent = s.benefit;
    q("[data-grade-reset]").hidden = !preview;
    q("[data-grade-preview]").hidden = preview;
    for (var j = 0; j < steps.length; j++) {
      steps[j].classList.toggle("is-done", j < s.cur);
      steps[j].classList.toggle("is-current", j === s.cur);
      var dot = steps[j].querySelector(".grade-step__dot");
      dot.innerHTML = j < s.cur ? '<img src="assets/v2/profile/check-12.svg" width="12" height="12" alt="">'
        : j > s.cur ? '<img src="assets/v2/profile/lock-12.svg" width="12" height="12" alt="">' : "";
    }
  }
  q("[data-grade-preview]").addEventListener("click", function () { show("preview"); });
  q("[data-grade-reset]").addEventListener("click", function () { show("now"); });
})();

/* 개인 방송국 진입 — 크리에이터 찾기 카드, 영상 목록 · 영상 상세의 방송인 사진 · 이름을 누르면 방송국(station.html)으로.
   카드 전체 링크(영상 재생)보다 먼저 받아서 영상으로 넘어가지 않게 캡처 단계에서 처리 */
(function () {
  /* 사진 → 바로 방송국. 이름 → 방송인 팝오버(Figma 67446:87950, 2026-11-24 변경): 방송국 홈 · 채팅톡하기 · 팔로우(취소) · 차단(풀기).
     광고 카드(.card--ad)의 이름은 방송인이 아니라 팝오버 없이 예전처럼 방송국으로 */
  var PIC = ".creator-card__thumb, .creator-grid .crew-card__av, .winfo__pic, .wbar__pic, .fbar__channel img, .card__avatar, .fav-card__avatar";
  var NAME = ".creator-card__name, .creator-grid .crew-card__name, .winfo__name, .card__channel, .fav-card__channel";
  var STATION = "station.html";
  /* 추가할 때 즐겨찾기 페이지에 보일 사진 — 이름이 있는 카드 · 정보 줄의 방송인 사진 */
  var BOX = ".creator-card, .card, .fav-card, .winfo, .wbar, article, li";

  var pop, anchor, name;

  function loggedIn() { return document.documentElement.getAttribute("data-auth") !== "out"; }

  function picOf(el) {
    var box = el.closest(BOX);
    var p = box && box.querySelector(PIC);
    if (!p) return null;
    if (p.tagName !== "IMG") { var imgs = p.querySelectorAll("img"); p = imgs[imgs.length - 1]; }
    return p ? p.getAttribute("src") : null;
  }

  var toastTimer;
  function toast(text) {
    var el = document.querySelector(".st-toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "st-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      el.innerHTML = '<img src="assets/v2/settings/toast-check-18.svg" width="18" height="18" alt=""><span data-toast-text></span>';
      document.body.appendChild(el);
    }
    el.querySelector("[data-toast-text]").textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3000);
  }

  function build() {
    pop = document.createElement("div");
    pop.className = "ch-pop";
    pop.setAttribute("role", "menu");
    pop.hidden = true;
    pop.innerHTML =
      '<button type="button" class="ch-pop__btn ch-pop__btn--home" role="menuitem" data-ch="home" aria-label="방송국 홈"><img src="assets/v2/popover/home.svg" width="24" height="24" alt=""></button>' +
      '<button type="button" class="ch-pop__btn ch-pop__btn--msg" role="menuitem" data-ch="talk" aria-label="채팅톡하기"><img src="assets/v2/popover/chat.svg" width="24" height="24" alt=""></button>' +
      '<button type="button" class="ch-pop__btn ch-pop__btn--fav" role="menuitem" data-ch="fav" aria-pressed="false" aria-label="팔로우"><img class="ch-pop__on" src="assets/v2/popover/heart.svg" width="24" height="24" alt=""><img class="ch-pop__off" src="assets/v2/popover/heart-off.svg" width="24" height="24" alt=""></button>' +
      '<button type="button" class="ch-pop__btn ch-pop__btn--block" role="menuitem" data-ch="block" aria-pressed="false" aria-label="차단하기"><img class="ch-pop__on" src="assets/v2/popover/block.svg" width="24" height="24" alt=""><img class="ch-pop__off" src="assets/v2/popover/block-on.svg" width="24" height="24" alt=""></button>';
    document.body.appendChild(pop);
    pop.addEventListener("click", onAction);
  }

  function nameOf(el) {
    var s = el.querySelector("span") || el;
    return (s.textContent || "").trim();
  }

  function syncFav() {
    var on = FunFav.has(name);
    var b = pop.querySelector("[data-ch=fav]");
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", on ? "팔로우 취소" : "팔로우");
    var blocked = FunBlock.has(name);
    var k = pop.querySelector("[data-ch=block]");
    k.setAttribute("aria-pressed", blocked ? "true" : "false");
    k.setAttribute("aria-label", blocked ? "차단 풀기" : "차단하기");
  }

  /* 이름 아래 8px, 왼쪽은 이름 왼쪽에 맞춤 — 화면 밖으로 나가면 안쪽 16 으로 밀고, 아래가 모자라면 위로 (2026-11-19 확정) */
  function place() {
    var r = anchor.getBoundingClientRect();
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var bottomNav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bottom-nav-h")) || 0;
    if (vw >= 768) bottomNav = 0;
    var left = Math.min(Math.max(16, r.left), vw - w - 16);
    var top = r.bottom + 8;
    if (top + h > vh - bottomNav - 8) top = r.top - 8 - h;
    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(top) + "px";
  }

  function open(el) {
    if (!pop) build();
    if (anchor === el && !pop.hidden) { close(); return; }
    anchor = el;
    name = nameOf(el);
    syncFav();
    pop.hidden = false;
    place();
    anchor.setAttribute("aria-expanded", "true");
  }

  function close() {
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    if (anchor) anchor.removeAttribute("aria-expanded");
    anchor = null;
  }

  function onAction(e) {
    var b = e.target.closest("[data-ch]");
    if (!b) return;
    var act = b.getAttribute("data-ch");
    if (act === "home") { location.href = STATION; return; }
    if (!loggedIn()) { close(); location.hash = "login"; return; }
    if (act === "talk") {
      var pic = picOf(anchor);
      location.href = "talk.html?to=" + encodeURIComponent(name) + "&n=" + encodeURIComponent(name) + (pic ? "&av=" + encodeURIComponent(pic) : "");
      return;
    }
    if (act === "block") {
      if (FunBlock.has(name)) { FunBlock.remove(name); toast("차단을 풀었어요"); }
      else { FunBlock.add(name); toast("차단했어요"); }
      syncFav();
      return;
    }
    if (act === "fav") {
      if (FunFav.has(name)) { FunFav.remove(name); toast("팔로우를 취소했어요"); }
      else { FunFav.add(name, picOf(anchor)); toast("팔로우했어요"); }
      syncFav();
    }
  }

  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    if (pop && pop.contains(e.target)) return;
    var n = e.target.closest(NAME);
    var p = !n && e.target.closest(PIC);
    if (n && n.closest(".card--ad")) { p = n; n = null; }
    if (!n && !p) { close(); return; }
    e.preventDefault();
    e.stopPropagation();
    if (p) { location.href = STATION; return; }
    open(n);
  }, true);

  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  window.addEventListener("resize", close);
  document.addEventListener("scroll", close, true);
})();

/* ============================================================
   이벤트 (events.html · Figma 66606:178434) — 진행 중 / 종료 탭(#ongoing · #ended), 카드 목록, 빈 화면.
   서버 연동 전 샘플: 진행 중 9개(시안 그대로) · 종료 0개(→ 빈 화면 66606:181952).
   카드 5번째 값(상세 페이지 주소)이 있으면 그 페이지로, 없으면 "준비 중" 알림.
   6번째 값(시작 시각)이 있으면 시작 전엔 칩이 "진행 예정"
   ============================================================ */
(function () {
  var page = document.querySelector(".page--events");
  if (!page) return;

  var ONGOING = [
    ["card-newyear-2027", "2027.01.01 ~ 01.31", "새해 첫 응원, 나의 최애에게", "응원 댓글을 남기면 추첨으로 한정판 프로필 테두리를 드려요.", "event-newyear-2027.html", "2027-01-01T00:00:00+09:00"],
    ["card-01", "12.01 ~ 12.25", "크리스마스 홀리데이 라이브", "따뜻한 연말 밤, 크리에이터와 함께 라이브를 즐겨보세요."],
    ["card-02", "11.20 ~ 12.25", "크리스마스 트리 꾸미기", "후원 하트를 모아 우리만의 크리스마스 트리를 완성해보세요."],
    ["card-03", "11.10 ~ 12.10", "나의 새로운 최애 찾기", "취향 맞춤 추천으로 새로운 크리에이터를 만나보세요."],
    ["card-04", "12.05 ~ 12.31", "윈터 시티 라이브 페스타", "도심 대형 스크린에서 펼쳐지는 겨울 라이브 축제에 참여하세요."],
    ["card-05", "11.25 ~ 12.20", "눈사람 노래자랑", "크리에이터의 무대에 투표하고 특별한 선물을 받아가세요."],
    ["card-06", "11.02 ~ 12.25", "연말 선물상자 대잔치", "미션 완료하고 매일 열리는 선물상자 혜택을 받아보세요."],
    ["card-07", "12.10 ~ 12.24", "산타 게이머 챌린지", "게임 크리에이터와 함께하는 크리스마스 챌린지에 도전하세요."],
    ["card-08", "12.01 ~ 12.31", "겨울 출석체크 이벤트", "매일 출석하고 스탬프를 모아 따뜻한 보상을 받아가세요."],
    ["card-09", "12.26 ~ 12.31", "카운트다운 라이브 페스티벌", "크리에이터들과 함께 2027년 새해를 맞이해보세요."]
  ];
  var ENDED = [];
  var TABS = {
    ongoing: { title: "🎉 진행 중인 이벤트", empty: "진행 중인 이벤트가 없습니다.", list: ONGOING, status: "진행중", hero: true },
    ended: { title: "🎉 종료된 이벤트", empty: "종료된 이벤트가 없습니다.", list: ENDED, status: "종료", hero: false }
  };

  var hero = document.getElementById("event-hero");
  var grid = document.getElementById("event-grid");
  var empty = document.getElementById("event-empty");
  var emptyText = document.getElementById("event-empty-text");
  var title = document.getElementById("event-list-title");
  var tabs = page.querySelectorAll("[data-event-tab]");

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function render() {
    var key = location.hash.replace("#", "");
    if (!TABS[key]) key = "ongoing";
    var t = TABS[key];
    tabs.forEach(function (a) {
      var on = a.getAttribute("data-event-tab") === key;
      a.classList.toggle("subnav__tab--active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    title.textContent = t.title;
    hero.hidden = !(t.hero && t.list.length);
    grid.innerHTML = t.list.map(function (e) {
      var status = e[5] && Date.now() < Date.parse(e[5]) ? "진행 예정" : t.status;
      return '<a class="event-card" ' + (e[4] ? 'href="' + esc(e[4]) + '"' : 'href="#" data-coming-soon') + '>' +
        '<span class="event-card__thumb"><img src="assets/v2/event/' + e[0] + '.webp" width="1792" height="768" alt="" loading="lazy"></span>' +
        '<span class="event-card__body">' +
          '<span class="event-card__meta"><span class="event-card__status">' + status + '</span><span class="event-card__date">' + esc(e[1]) + '</span></span>' +
          '<span class="event-card__text"><strong class="event-card__title">' + esc(e[2]) + '</strong><span class="event-card__desc">' + esc(e[3]) + '</span></span>' +
        '</span></a>';
    }).join("");
    grid.hidden = !t.list.length;
    empty.hidden = !!t.list.length;
    emptyText.textContent = t.empty;
  }

  window.addEventListener("hashchange", render);
  render();
})();

/* 이벤트 상세 · 2027 새해 첫 응원 — 프로필 테두리 움직임 (2026-12-28).
   움직임 줄이기면 멈춘 그림 그대로, Safari · iOS 는 webm 투명이 안 돼 움직이는 webp 로 */
(function () {
  var ring = document.getElementById("ny27-ring");
  if (!ring || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var ua = navigator.userAgent;
  var webkit = /iPhone|iPad|iPod/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua));
  var v = document.createElement("video");
  if (webkit || !v.canPlayType('video/webm; codecs="vp9"')) { ring.src = ring.dataset.anim; return; }
  v.className = "ny27__ring";
  v.muted = v.loop = v.playsInline = true;
  v.setAttribute("aria-hidden", "true");
  v.addEventListener("playing", function () { ring.style.opacity = 0; }, { once: true });
  v.src = ring.dataset.video;
  ring.after(v);
  var p = v.play(); if (p && p.catch) p.catch(function () { v.remove(); });
})();

/* 역대 명예의 전당 · 보상 미리보기 — 테두리 4종 움직임 (2026-12-30). 화면에 보일 때만 불러와 재생, 벗어나면 멈춤.
   움직임 줄이기면 멈춘 그림 그대로, Safari · iOS 는 webm 투명이 안 돼 움직이는 webp 로 */
(function () {
  var rings = document.querySelectorAll("[data-reward]");
  if (!rings.length || !window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var ua = navigator.userAgent;
  var webkit = /iPhone|iPad|iPod/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua));
  var still = webkit || !document.createElement("video").canPlayType('video/webm; codecs="vp9"');
  var io = new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      var img = e.target, v = img.nextElementSibling;
      if (still) { if (e.isIntersecting) { img.src = img.dataset.reward + ".webp"; io.unobserve(img); } return; }
      if (!v && e.isIntersecting) {
        v = document.createElement("video");
        v.className = "hof-arc__medal-ring";
        v.muted = v.loop = v.playsInline = true;
        v.setAttribute("aria-hidden", "true");
        v.addEventListener("playing", function () { img.style.opacity = 0; }, { once: true });
        v.src = img.dataset.reward + ".webm";
        img.after(v);
      }
      if (!v) return;
      if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
    });
  });
  rings.forEach(function (r) { io.observe(r); });
})();

/* 이벤트 상세 — 응원 댓글 (2026-12-28 사용자 요청). 스트리머 이름 + 응원 메시지로 남김, 최신순 · 인기순, 좋아요, 내 댓글 삭제.
   [서버 연동 전] 샘플 15개, 내가 쓴 댓글 · 좋아요는 이 브라우저(localStorage funnation-event-ny27)에만 저장 */
(function () {
  var root = document.getElementById("ecmt");
  if (!root) return;
  var KEY = "funnation-event-ny27", PAGE = 10, R = "assets/v2/hof/";
  var now = Date.now();
  /* 샘플 등급 — 위에서부터 한 줄씩. gold · silver · bronze · ""(등급 없음, 테두리 없음). 로그인한 나(작성자)는 늘 gold (사용자 결정) */
  var GRADE = ["silver", "gold", "bronze", "silver", "", "gold", "bronze", "silver", "bronze", "gold", "", "silver", "bronze", "", "silver"];
  /* [작성자, 사진, 스트리머, 메시지, 몇 분 전, 좋아요] */
  var SAMPLE = [
    ["달빛산책", R + "av-r11.webp", "펀상사", "새해 첫 응원은 역시 펀상사님께! 2027년에도 퇴근길 웃음 책임져 주세요 😆", 4, 12],
    ["우파루파", R + "av-r12.webp", "루나", "루나님 목소리 덕분에 힘든 한 해를 잘 버텼어요. 새해에도 매일 밤 들으러 올게요 🌙", 17, 38],
    ["웰시궁뎅이", R + "av-r13.webp", "다온", "다온님 새해 복 많이 받으세요! 올해는 꼭 생방 개근할게요 🐶", 32, 9],
    ["밤의마법사", R + "av-r14.webp", "서하린", "하린님 노래 커버 듣고 입덕했어요. 2027년엔 단독 콘서트 가즈아!", 58, 27],
    ["랫서판다", R + "av-r15.webp", "민도윤", "도윤님 게임 방송은 언제 봐도 최고예요. 새해엔 다이아 꼭 찍으세요 ㅋㅋㅋ", 95, 15],
    ["우주먼지", R + "av-r16.webp", "채이", "채이님 웃음소리가 제 비타민이에요. 아프지 말고 오래오래 방송해 주세요 💜", 140, 51],
    ["데이지꽃", R + "av-r17.webp", "루나", "작년 첫 방송부터 지금까지 쭉 함께했어요. 올해도 가장 먼저, 루나님의 팬으로!", 210, 44],
    ["까만콩", R + "av-r18.webp", "새벽결재", "새벽마다 같이 야근해 주는 유일한 방송이에요. 새해엔 우리 같이 칼퇴해요!", 330, 33],
    ["안경선배", R + "av-r19.webp", "펀상사", "부장님 개그에 웃는 제가 싫지만 또 보러 옵니다. 새해 복 많이 받으세요!", 480, 21],
    ["푸른고래", R + "av-r20.webp", "다온", "고3 수험 생활 내내 다온님 방송이 휴식이었어요. 덕분에 합격했습니다! 감사해요 🎓", 700, 86],
    ["시바견집사", R + "av-c4.webp", "서하린", "하린님은 노래할 때 제일 빛나요. 2027년에도 반짝반짝 응원할게요 ✨", 1100, 18],
    ["은하수K", R + "av-c6.webp", "채이", "처음 닉네임 불러주신 날을 아직도 못 잊어요. 새해에도 잘 부탁드려요!", 1500, 24],
    ["솜뭉치", R + "av-c7.webp", "민도윤", "도윤님 건강이 최고예요! 밥 잘 챙겨 드시고 새해에도 즐겁게 방송해요.", 2100, 7],
    ["펭귄대장", R + "av-c8.webp", "새벽결재", "응원합니다! 새해엔 구독자 10만 가자 🚀", 2900, 13],
    ["복숭아톡", R + "av-c9.webp", "루나", "루나님 덕분에 좋은 사람들을 많이 만났어요. 우리 팬들 모두 새해 복 많이 받아요 🍑", 4000, 29]
  ];
  var S = { mine: [], liked: {} }, sort = "new", cur = 1;
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (Array.isArray(saved.mine)) S.mine = saved.mine;
    if (saved.liked && typeof saved.liked === "object") S.liked = saved.liked;
  } catch (e) {}

  function $(s) { return root.querySelector(s); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function out() { return document.documentElement.getAttribute("data-auth") === "out"; }
  function ago(t) {
    var m = Math.floor((Date.now() - t) / 60000);
    return m < 1 ? "방금 전" : m < 60 ? m + "분 전" : m < 1440 ? Math.floor(m / 60) + "시간 전" : Math.floor(m / 1440) + "일 전";
  }
  var toastTimer;
  function toast(text) {
    var el = document.querySelector(".st-toast");
    el.querySelector("[data-toast-text]").textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3000);
  }

  function all() {
    return S.mine.map(function (c) {
      return { k: c.k, n: "텔레토비", g: "gold", av: "assets/imgWhiteBg-photo.png", to: c.to, text: c.text, at: c.at, likes: 0, mine: true };
    }).concat(SAMPLE.map(function (c, i) {
      return { k: "s" + i, n: c[0], g: GRADE[i], av: c[1], to: c[2], text: c[3], at: now - c[4] * 60000, likes: c[5] };
    })).map(function (c) { c.on = !!S.liked[c.k]; c.likes += c.on ? 1 : 0; return c; });
  }
  function render() {
    var l = all().sort(function (a, b) { return (sort === "hot" && b.likes - a.likes) || b.at - a.at; });
    var last = Math.max(1, Math.ceil(l.length / PAGE));
    cur = Math.min(cur, last);
    $("[data-ecmt-count]").textContent = l.length;
    $("[data-ecmt-list]").innerHTML = l.slice((cur - 1) * PAGE, cur * PAGE).map(function (c) {
      return '<li class="ecmt__item"><img class="ecmt__av' + (c.g ? " ecmt__av--" + c.g : "") + '" src="' + esc(c.av) + '" width="40" height="40" alt="" loading="lazy"><div class="ecmt__body">' +
        '<p class="ecmt__head"><b>' + esc(c.n) + "</b><time>" + ago(c.at) + "</time></p>" +
        '<p class="ecmt__msg"><strong>To. ' + esc(c.to) + "</strong>" + esc(c.text) + "</p>" +
        '<div class="ecmt__acts"><button class="ecmt__like" type="button" data-like="' + esc(c.k) + '" aria-pressed="' + c.on + '" aria-label="좋아요 ' + c.likes + '">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="' + (c.on ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v10H4V10zM7 10l4-7c1.7 0 2.6 1.2 2.3 2.9L12.8 9H19a2 2 0 0 1 2 2.3l-1.2 6.9A2.2 2.2 0 0 1 17.6 20H7"/></svg>' + c.likes + "</button>" +
          (c.mine ? '<button class="ecmt__del" type="button" data-del="' + esc(c.k) + '">삭제</button>' : "") + "</div></div></li>";
    }).join("");
    /* 페이지 버튼 — 숫자는 한 번에 5개 */
    function arrow(name, label, page, off, back) {
      return '<button class="pager__arrow' + (back ? " pager__arrow--back" : "") + '" type="button" aria-label="' + label + '" data-page-go="' + page + '"' + (off ? " disabled" : "") + '><img src="assets/v2/wallet/page-' + name + '.svg" width="28" height="28" alt=""></button>';
    }
    var from = Math.floor((cur - 1) / 5) * 5 + 1, nums = "";
    for (var i = from; i <= Math.min(from + 4, last); i++) {
      nums += '<button class="pager__num' + (i === cur ? " is-active" : "") + '" type="button" data-page-go="' + i + '"' + (i === cur ? ' aria-current="page"' : "") + ">" + i + "</button>";
    }
    $("[data-ecmt-pager]").innerHTML = arrow("first", "처음 페이지", 1, cur === 1, true) + arrow("prev", "이전 페이지", cur - 1, cur === 1, true) + nums +
      arrow("next", "다음 페이지", cur + 1, cur === last) + arrow("last", "마지막 페이지", last, cur === last);
  }

  var form = $("form"), to = form.elements.to, text = form.elements.text, go = $(".ecmt__go");
  function sync() {
    $("[data-ecmt-len]").textContent = text.value.length;
    go.setAttribute("aria-disabled", String(!to.value.trim() || !text.value.trim()));
  }
  function auth() {
    to.readOnly = text.readOnly = out();
    text.placeholder = out() ? "로그인 후 응원 메시지를 남길 수 있어요." : "응원 메시지를 입력해 주세요.";
  }
  form.addEventListener("input", sync);
  form.addEventListener("click", function () { if (out()) location.hash = "login"; });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (out()) { location.hash = "login"; return; }
    if (!to.value.trim()) { to.focus(); return; }
    if (!text.value.trim()) { text.focus(); return; }
    S.mine.push({ k: "m" + Date.now(), to: to.value.trim(), text: text.value.trim(), at: Date.now() });
    save();
    form.reset(); sync();
    setSort("new");
    toast("응원 댓글을 등록했어요.");
  });
  function setSort(v) {
    sort = v;
    cur = 1;
    root.querySelectorAll("[data-ecmt-sort]").forEach(function (b) {
      var on = b.getAttribute("data-ecmt-sort") === v;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    render();
  }
  root.addEventListener("click", function (e) {
    var b = e.target.closest("button"), k;
    if (!b) return;
    if (b.hasAttribute("data-ecmt-sort")) setSort(b.getAttribute("data-ecmt-sort"));
    else if (b.hasAttribute("data-page-go")) {
      cur = +b.getAttribute("data-page-go");
      render();
      var active = $("[data-ecmt-pager] .is-active");
      if (active) active.focus({ preventScroll: true });
      /* 새 페이지 첫 댓글부터 보이게 — 정렬 칩이 화면 위(모바일은 고정 앱바 · 탭 아래)에 오도록 */
      $(".ecmt__sort").scrollIntoView({ block: "start", behavior: "instant" });
    }
    else if ((k = b.getAttribute("data-like"))) {
      if (out()) { location.hash = "login"; return; }
      if (S.liked[k]) delete S.liked[k]; else S.liked[k] = 1;
      save();
      /* 인기순에서 누른 줄이 바로 튀지 않게 그 버튼만 바꿈 */
      var on = !!S.liked[k], n = parseInt(b.textContent, 10) + (on ? 1 : -1);
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", "좋아요 " + n);
      b.querySelector("svg").setAttribute("fill", on ? "currentColor" : "none");
      b.lastChild.textContent = n;
    } else if ((k = b.getAttribute("data-del"))) {
      S.mine = S.mine.filter(function (c) { return c.k !== k; });
      delete S.liked[k];
      save(); render();
      toast("댓글을 삭제했어요.");
    }
  });
  /* 댓글 바로 쓰기 플로팅 버튼 — 입력칸으로 내려가 커서를 둠(로그아웃이면 로그인). 댓글 영역이 화면에 들어오면 숨김 */
  var fab = document.getElementById("ecmt-fab");
  if (fab) {
    fab.querySelector("button").addEventListener("click", function () {
      if (out()) { location.hash = "login"; return; }
      to.focus({ preventScroll: true });      /* 누른 바로 그때 커서를 둬야 iOS 가 키보드를 띄움 */
      root.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (l) {
      var e = l[l.length - 1];
      fab.classList.toggle("is-hidden", e.isIntersecting || e.boundingClientRect.top < 0);
    }, { rootMargin: "0px 0px -120px 0px" }).observe(root);
  }
  new MutationObserver(auth).observe(document.documentElement, { attributes: true, attributeFilter: ["data-auth"] });
  auth(); sync(); render();
})();

/* ============================================================
   지갑 충전내역 — 건수에 따른 표 상태 (2026-11 시안).
   7줄보다 적으면 빈 줄(선만)로 채우고(65571:45287), 0건이면 "내역이 없습니다."(65571:45179) · 페이지 1 · "0건".
   서버 연동 전이라 미리보기용: wallet.html#one(1건) · #empty(0건). 그 외는 샘플 7줄 그대로
   ============================================================ */
(function () {
  var page = document.querySelector(".page--wallet");
  if (!page) return;
  var tbody = page.querySelector(".wallet-table tbody");
  var count = page.querySelector(".wallet-count");
  var pager = page.querySelector(".wallet-pager .pager");
  if (!tbody || !count || !pager) return;
  var ROWS = 7;
  var original = Array.prototype.slice.call(tbody.rows);
  var pagerHTML = pager.innerHTML;
  var countText = count.textContent;

  function blankRow() {
    var tr = document.createElement("tr");
    tr.className = "wallet-table__blank";
    tr.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 8; i++) tr.appendChild(document.createElement("td"));
    return tr;
  }

  function onePage() {
    pager.innerHTML = pagerHTML;
    pager.querySelectorAll(".pager__num").forEach(function (b, i) { if (i) b.remove(); });
    pager.querySelectorAll(".pager__arrow").forEach(function (b) { b.disabled = true; });
  }

  function render() {
    var mode = location.hash.replace("#", "");
    var rows = mode === "empty" ? [] : mode === "one" ? original.slice(0, 1) : original;
    tbody.innerHTML = "";
    if (!rows.length) {
      tbody.innerHTML = '<tr class="wallet-table__empty"><td colspan="8">내역이 없습니다.</td></tr>';
      count.textContent = "0건";
      onePage();
      return;
    }
    rows.forEach(function (r) { tbody.appendChild(r); });
    for (var i = rows.length; i < ROWS; i++) tbody.appendChild(blankRow());
    if (rows.length === original.length) {
      count.textContent = countText;
      pager.innerHTML = pagerHTML;
    } else {
      count.textContent = rows.length + "건";
      onePage();
    }
  }

  window.addEventListener("hashchange", function () {
    if (/^#(one|empty)?$/.test(location.hash)) render();
  });
  render();
})();

/* ============================================================
   크리에이터 찾기 — 검색 (creators.html). 서버 연동 전이라 화면의 카드 이름으로 거름.
   맞는 카드가 없으면 "검색결과가 없습니다." (66606:182395). 검색어를 지우면 전체로 돌아감
   ============================================================ */
(function () {
  var form = document.getElementById("creators-search");
  var empty = document.getElementById("creators-empty");
  var grid = document.querySelector(".creator-grid");
  if (!form || !empty || !grid) return;
  var input = form.querySelector("input");
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".creator-card"));

  function run() {
    var q = input.value.trim().toLowerCase().replace(/\s+/g, "");
    var shown = 0;
    cards.forEach(function (c) {
      var name = (c.querySelector(".creator-card__name, .crew-card__name") || {}).textContent || "";
      var hit = !q || name.toLowerCase().replace(/\s+/g, "").indexOf(q) > -1;
      c.hidden = !hit;
      if (hit) shown++;
    });
    grid.hidden = !shown;
    empty.hidden = !!shown;
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); run(); });
  /* 지우기(×) · 빈 값이면 바로 전체 복귀 */
  input.addEventListener("input", function () { if (!input.value.trim()) run(); });
})();

/* 서비스 소개 히어로 배경 — HarpCoil (Originkit Full Frame Abstract) 를 바닐라 WebGL2 로 옮김 (2026-12-22 사용자 요청, 이전 Tunnel Square Cross 대신).
   빛나는 가는 선 묶음이 고리 · S 자로 휘어 흐르는 효과. 원본 프리셋(선 35 · 굵기 10 · 깊이 6.3 · 흐름 forward · 흔들림 reverse · hover 10 · 속도 10 · drift 5)
   그대로, 색만 펀네이션 브랜드로 — Gradient: Primary #4A92FF → Secondary #4962FF → Tertial #A72FC5, 바탕 #07070D(PC 홈 배경 끝색).
   마우스를 올리면 선이 비켜 휘고 밝아짐. WebGL2 가 없거나 셰이더가 실패하면 캔버스만 숨기고 기존 그라데이션 그대로 */
(function () {
  var hero = document.querySelector(".about-hero");
  var canvas = hero && hero.querySelector(".about-hero__fx");
  if (!canvas) return;
  function hex(h) { h = h.replace("#", ""); return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]; }
  var C = { bg: hex("#191B24"), line: hex("#4A92FF"), line2: hex("#4962FF"), line3: hex("#A72FC5"), multi: 1,
    lines: 35, lineWeight: 10, depth: 6.3, hover: 10, speed: 10, drift: 5, zoom: 100,
    dir: { rotate: "auto", mirror: "none", flow: "forward", sway: "reverse" } };
  var MAX_DPR = 2, POINTER_EASE = 6, REDUCED = 0.25, DEFAULT_LINES = 24;
  var REF_W = 736, REF_H = 1308, SEGS = 6, BAND_COUNT = 6, MAX_SQUASH = 1.2;
  var BANDS = [
    { knots: [-90, -90, 40, 5, 155, 95, 192, 235, 155, 400, 45, 540, -90, 650], lines: 23, pitch: 6.3, fan: 1.1, ramp: [0.5, 0.9], gain: [1, 0.34], echo: false, phase: 0 },
    { knots: [-90, 100, 40, 195, 155, 285, 192, 425, 150, 575, 40, 695, -90, 800], lines: 20, pitch: 7, fan: 1, ramp: [0, 1], gain: [0.15, 0.1], echo: true, phase: 0 },
    { knots: [900, -140, 635, 95, 458, 315, 384, 545, 465, 735, 650, 840, 890, 870], lines: 22, pitch: 6, fan: 1.5, ramp: [0.5, 0.85], gain: [0.9, 0.1], echo: false, phase: 2.1 },
    { knots: [950, -40, 740, 180, 575, 400, 395, 690, 470, 940, 650, 1080, 890, 1140], lines: 20, pitch: 7, fan: 1.45, ramp: [0.4, 0.8], gain: [0.17, 0.03], echo: true, phase: 2.1 },
    { knots: [-140, 845, 50, 835, 210, 860, 335, 935, 400, 1055, 410, 1200, 400, 1440], lines: 23, pitch: 9.3, fan: 0.73, ramp: [0.3, 0.8], gain: [0.22, 0.03], echo: false, phase: 4.2 },
    { knots: [-160, 1075, 30, 1065, 190, 1090, 315, 1165, 380, 1285, 390, 1430, 380, 1670], lines: 22, pitch: 9.3, fan: 0.73, ramp: [0.3, 0.8], gain: [0.07, 0.03], echo: true, phase: 4.2 }
  ];
  var LOOK = { sigma: 0.13, tone: 2.83, loopS: 12, swayPx: 45, swayStep: 0.35, breathe: 0.06, echoLagS: 0.8,
    flowRate: 0.25, flowWaves: 3, flowSkew: 0.015, flowPeak: 1.6, flowDip: 0.35, paletteStep: 0.33, hoverRadius: 0.25, hoverPush: 0.37, hoverGlow: 0.3 };
  var SWAY_ENV = [0, 0.6, 0.9, 1, 0.9, 0.6, 0];
  var L = { cp: new Float32Array(BAND_COUNT * SEGS * 8), box: new Float32Array(BAND_COUNT * 4), band: new Float32Array(BAND_COUNT * 4), shape: new Float32Array(BAND_COUNT * 4) };
  var KX = new Float64Array(SEGS + 3), KY = new Float64Array(SEGS + 3);

  function layoutBands(W, H, time) {
    var dir = C.dir, turns = W > H ? 1 : 0, sideways = turns % 2 === 1;
    var cw = sideways ? REF_H : REF_W, ch = sideways ? REF_W : REF_H;
    var sx = W / cw, sy = H / ch;
    if (sx > sy) sy = Math.max(sy, sx / MAX_SQUASH); else sx = Math.max(sx, sy / MAX_SQUASH);
    var z = C.zoom / 100; sx *= z; sy *= z;
    var ox = (W - cw * sx) / 2, oy = (H - ch * sy) / 2, unit = Math.sqrt(sx * sy);
    var w = Math.PI * 2 / LOOK.loopS, amp = C.drift / 10 * LOOK.swayPx, depthK = C.depth / 5, echoMul = Math.max(0, 2 - depthK), lineK = C.lines / DEFAULT_LINES;
    for (var b = 0; b < BAND_COUNT; b++) {
      var d = BANDS[b], lag = d.echo ? LOOK.echoLagS : 0, sign = dir.sway === "reverse" ? -1 : 1;
      var t = sign * (time - lag), t0 = sign * -lag, k, s, p;
      for (k = 0; k <= SEGS; k++) {
        var x = d.knots[k * 2], y = d.knots[k * 2 + 1], env = SWAY_ENV[k], ph = d.phase + k * LOOK.swayStep;
        x += amp * env * (Math.sin(w * t + ph) - Math.sin(w * t0 + ph));
        y += amp * env * (Math.cos(w * t + ph + 1.3) - Math.cos(w * t0 + ph + 1.3));
        var uu = x, vv = y;
        if (turns === 1) { uu = REF_H - y; vv = x; }
        KX[k + 1] = ox + uu * sx; KY[k + 1] = H - (oy + vv * sy);
      }
      KX[0] = 2 * KX[1] - KX[2]; KY[0] = 2 * KY[1] - KY[2];
      KX[SEGS + 2] = 2 * KX[SEGS + 1] - KX[SEGS]; KY[SEGS + 2] = 2 * KY[SEGS + 1] - KY[SEGS];
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (s = 0; s < SEGS; s++) {
        var a = s + 1;
        var pts = [KX[a], KY[a], KX[a] + (KX[a + 1] - KX[a - 1]) / 6, KY[a] + (KY[a + 1] - KY[a - 1]) / 6,
          KX[a + 1] - (KX[a + 2] - KX[a]) / 6, KY[a + 1] - (KY[a + 2] - KY[a]) / 6, KX[a + 1], KY[a + 1]];
        for (p = 0; p < 8; p += 2) {
          L.cp[(b * SEGS + s) * 8 + p] = pts[p]; L.cp[(b * SEGS + s) * 8 + p + 1] = pts[p + 1];
          minX = Math.min(minX, pts[p]); maxX = Math.max(maxX, pts[p]); minY = Math.min(minY, pts[p + 1]); maxY = Math.max(maxY, pts[p + 1]);
        }
      }
      var n = Math.max(2, Math.round(d.lines * lineK));
      var breathe = 1 + LOOK.breathe * (Math.sin(w * t + d.phase + Math.PI) - Math.sin(w * t0 + d.phase + Math.PI));
      var gap = d.pitch * d.lines / n * unit * breathe, reach = W + H;
      [[1, 2], [SEGS + 1, SEGS]].forEach(function (e) {
        var dx = KX[e[0]] - KX[e[1]], dy = KY[e[0]] - KY[e[1]], len = Math.hypot(dx, dy) || 1;
        var ex = KX[e[0]] + dx / len * reach, ey = KY[e[0]] + dy / len * reach;
        minX = Math.min(minX, ex); maxX = Math.max(maxX, ex); minY = Math.min(minY, ey); maxY = Math.max(maxY, ey);
      });
      var pad = (n * 0.5 + 1) * gap * Math.max(1, d.fan);
      L.box.set([minX - pad, minY - pad, maxX + pad, maxY + pad], b * 4);
      var lead = d.echo ? echoMul : 1, g0 = d.gain[0] * lead, g1 = d.gain[0] * Math.pow(d.gain[1] / d.gain[0], depthK) * lead;
      L.band.set([g0, g1, n, gap], b * 4);
      L.shape.set([d.fan, d.ramp[0], d.ramp[1], 0], b * 4);
    }
  }

  var VERT = "#version 300 es\nin vec2 aPos;\nvoid main() { gl_Position = vec4(aPos, 0.0, 1.0); }";
  var FRAG = "#version 300 es\nprecision highp float;\nuniform vec2 uRes;uniform vec2 uMouse;uniform float uHover;uniform vec3 uBg;uniform float uBgAlpha;" +
    "uniform vec3 uLine;uniform vec3 uLine2;uniform vec3 uLine3;uniform float uMulti;uniform vec2 uFlow;uniform float uSigma;uniform float uTone;uniform vec3 uLens;" +
    "uniform vec4 uCP[" + (BAND_COUNT * SEGS * 8 / 4) + "];uniform vec4 uBox[" + BAND_COUNT + "];uniform vec4 uBand[" + BAND_COUNT + "];uniform vec4 uShape[" + BAND_COUNT + "];out vec4 outColor;\n" +
    "const int SEGS = " + SEGS + ";\n" +
    "vec3 palette(float t){float p=1.0-abs(1.0-mod(t,2.0));return p<0.5?mix(uLine,uLine2,p*2.0):mix(uLine2,uLine3,p*2.0-1.0);}\n" +
    "vec2 cp(int i){vec4 v=uCP[i>>1];return (i&1)==0?v.xy:v.zw;}\n" +
    "void curve(int base,float T,out vec2 B,out vec2 D,out vec2 DD){int s=clamp(int(floor(T)),0,SEGS-1);float t=T-float(s);int i=base+s*4;vec2 a=cp(i),b=cp(i+1),c=cp(i+2),d=cp(i+3);float m=1.0-t;" +
    "B=m*m*m*a+3.0*m*m*t*b+3.0*m*t*t*c+t*t*t*d;D=3.0*m*m*(b-a)+6.0*m*t*(c-b)+3.0*t*t*(d-c);DD=6.0*m*(c-2.0*b+a)+6.0*t*(d-2.0*c+b);}\n" +
    "void main(){vec2 frag=gl_FragCoord.xy;float mn=max(min(uRes.x,uRes.y),1.0);vec2 dv=frag-uMouse*uRes;float R=uLens.x*mn;float fall=exp(-dot(dv,dv)/max(R*R,1e-4))*uHover;vec2 p=frag-dv*uLens.y*fall;" +
    "float light=0.0;vec3 tint=vec3(0.0);\n" +
    "for(int r=0;r<" + BAND_COUNT + ";r++){vec4 bx=uBox[r];if(p.x<bx.x||p.y<bx.y||p.x>bx.z||p.y>bx.w)continue;int base=r*SEGS*4;vec2 B,D,DD;float T=0.0;float best=1e20;" +
    "for(int k=0;k<=SEGS*4;k++){float tk=float(k)*0.25;curve(base,tk,B,D,DD);vec2 q=B-p;float d2=dot(q,q);if(d2<best){best=d2;T=tk;}}" +
    "for(int it=0;it<5;it++){curve(base,T,B,D,DD);vec2 q=B-p;float f=dot(q,D);float fp=dot(D,D)+dot(q,DD);fp=fp>1e-6?fp:max(dot(D,D),1e-6);T=clamp(T-clamp(f/fp,-0.5,0.5),0.0,float(SEGS));}" +
    "curve(base,T,B,D,DD);vec2 q=p-B;float dist=(D.x*q.y-D.y*q.x)/max(length(D),1e-6);vec4 bd=uBand[r];float s=T/float(SEGS);vec4 sh=uShape[r];" +
    "float gap=max(bd.w*mix(1.0,sh.x,smoothstep(sh.y,sh.z,s)),1e-3);float n=bd.z;float x=dist/gap+(n-1.0)*0.5;if(x<-1.0||x>n)continue;float k=clamp(floor(x+0.5),0.0,n-1.0);float f=(x-k)*gap;" +
    "float sig0=uSigma*gap;float sig=max(sig0,0.6);float prof=exp(-0.5*f*f/(sig*sig))*(sig0/sig);float g=mix(bd.x,bd.y,s);" +
    "float wave=0.5+0.5*cos(6.2831853*(s*" + LOOK.flowWaves.toFixed(1) + "-uFlow.y+k*" + LOOK.flowSkew + "));g*=1.0+uFlow.x*(" + LOOK.flowPeak + "*pow(wave,6.0)-" + LOOK.flowDip + ");" +
    "float l=g*prof;light+=l;tint+=palette(s*1.5-0.2+float(r/2)*" + LOOK.paletteStep + "-uFlow.y/" + LOOK.flowWaves.toFixed(1) + ")*l;}\n" +
    "light*=1.0+uLens.z*fall;vec3 hue=uMulti>0.5?tint/max(light,1e-5):uLine;vec3 glow=hue*(1.0-exp(-uTone*light))/(1.0-exp(-uTone));" +
    "float a=clamp(max(uBgAlpha,max(glow.r,max(glow.g,glow.b))),0.0,1.0);vec3 rgb=1.0-(1.0-uBg*uBgAlpha)*(1.0-glow);outColor=vec4(min(rgb,vec3(a)),a);}";

  var gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error("HarpCoil", gl.getShaderInfoLog(s)); return null; } return s; }
  var prog = null;
  if (gl) {
    var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (vs && fs) { prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) prog = null; }
  }
  if (!prog) { canvas.hidden = true; return; }
  gl.useProgram(prog);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, "aPos"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var cache = {}; function u(n) { if (!(n in cache)) cache[n] = gl.getUniformLocation(prog, n); return cache[n]; }
  gl.uniform3f(u("uLens"), LOOK.hoverRadius, LOOK.hoverPush, LOOK.hoverGlow);
  gl.uniform1f(u("uTone"), LOOK.tone);
  gl.uniform3fv(u("uBg"), C.bg); gl.uniform1f(u("uBgAlpha"), 1);
  gl.uniform3fv(u("uLine"), C.line); gl.uniform3fv(u("uLine2"), C.line2); gl.uniform3fv(u("uLine3"), C.line3);
  gl.uniform1f(u("uMulti"), C.multi);
  gl.uniform1f(u("uSigma"), LOOK.sigma * (C.lineWeight / 5));
  hero.classList.add("about-hero--fx");

  var mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, over = 0, hov = 0;
  hero.addEventListener("pointermove", function (e) {
    var r = canvas.getBoundingClientRect(); if (r.width <= 0 || r.height <= 0) return;
    tx = (e.clientX - r.left) / r.width; ty = 1 - (e.clientY - r.top) / r.height; over = 1;
  });
  hero.addEventListener("pointerleave", function () { over = 0; });

  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var wrap = LOOK.loopS * 300, flowWrap = 2 * LOOK.flowWaves, clock = 0, flowPhase = 0, raf = 0, last = -1, visible = true;
  function frame(now) {
    var dt = last < 0 ? 0 : Math.min((now - last) / 1000, 1 / 20); last = now;
    var step = dt * (C.speed / 5) * (reduced ? REDUCED : 1);
    clock = (clock + step) % wrap;
    flowPhase = (flowPhase + step * LOOK.flowRate + flowWrap) % flowWrap;
    var k = 1 - Math.exp(-dt * POINTER_EASE);
    mx += (tx - mx) * k; my += (ty - my) * k; hov += (over - hov) * k;
    var dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    var bw = Math.max(1, Math.round(canvas.clientWidth * dpr)), bh = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    layoutBands(bw, bh, clock);
    gl.viewport(0, 0, bw, bh);
    gl.uniform2f(u("uRes"), bw, bh); gl.uniform2f(u("uMouse"), mx, my);
    gl.uniform1f(u("uHover"), hov * (C.hover / 5));
    gl.uniform2f(u("uFlow"), 1, flowPhase);
    gl.uniform4fv(u("uCP"), L.cp); gl.uniform4fv(u("uBox"), L.box); gl.uniform4fv(u("uBand"), L.band); gl.uniform4fv(u("uShape"), L.shape);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
  }
  function resume() { if (raf || !visible || document.hidden) return; last = -1; raf = requestAnimationFrame(frame); }
  function pause() { cancelAnimationFrame(raf); raf = 0; }
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? resume() : pause(); }).observe(hero);
  document.addEventListener("visibilitychange", function () { document.hidden ? pause() : resume(); });
  resume();
})();

/* 펀네이션 영상 상세 — 시그니처 전체보기 (67427:82312) · 선택한 시그니처 (67427:80726 · 67427:81516).
   고르는 동작(금액 자동 입력 · 확인)은 위 후원 코드의 .dsig__item 처리를 그대로 씀. 여기서는 팝오버 열고 닫기 · 미리보기 · 검색 · 필터.
   [구현 제안] 최근사용은 이 브라우저에서 고른 순서(최대 12개), 조건에 맞는 것이 없을 때 문구, 빈 화면 미리보기는 #nosig */
(function () {
  var pop = document.getElementById("fsigall");
  var panel = document.getElementById("donate-signature");
  if (!pop || !panel) return;
  var opens = panel.querySelectorAll("[data-sig-open]");
  var box = panel.querySelector("[data-sig-pick]");
  var empty = box.querySelector(".dpick__empty");
  var sel = box.querySelector(".dpick__sel");
  var grid = pop.querySelector("[data-sig-grid]");
  var search = pop.querySelector("[data-sig-search]");
  var tabs = pop.querySelectorAll("[data-sig-tab]");
  var rangeBtn = pop.querySelector("[data-sig-range-btn]");
  var menu = pop.querySelector("#fsig-range");
  var noneBox = pop.querySelector("[data-sig-empty]");
  var noneText = pop.querySelector("[data-sig-empty-text]");
  var KEY = "funnation-sig-recent";
  var state = { q: "", tab: "all", min: 0, max: Infinity };

  if (location.hash === "#nosig") grid.textContent = "";
  var items = pop.querySelectorAll(".dsig__item");
  pop.querySelector("[data-sig-count]").textContent = items.length + "개";
  for (var i = 0; i < items.length; i++) items[i].setAttribute("data-sig-i", i);

  function recent() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  }
  function fmt(n) { return n.toLocaleString("ko-KR"); }

  function apply() {
    var r = recent(), shown = 0, q = state.q.trim().toLowerCase();
    for (var i = 0; i < items.length; i++) {
      var it = items[i], price = +it.getAttribute("data-price");
      var ok = (!q || it.getAttribute("data-sig-name").toLowerCase().indexOf(q) > -1) &&
        (state.tab !== "recent" || r.indexOf(i) > -1) && price >= state.min && price <= state.max;
      it.parentNode.hidden = !ok;
      if (ok) shown++;
    }
    noneBox.hidden = shown > 0;
    noneText.textContent = !items.length ? "스트리머가 등록한 시그니처가 없어요"
      : state.tab === "recent" && !r.length ? "최근 사용한 시그니처가 없어요" : "조건에 맞는 시그니처가 없어요";
  }

  function setMenu(on) {
    menu.hidden = !on;
    rangeBtn.setAttribute("aria-expanded", on ? "true" : "false");
  }
  function setOpen(on) {
    pop.hidden = !on;
    for (var i = 0; i < opens.length; i++) opens[i].setAttribute("aria-expanded", on ? "true" : "false");
    if (!on) setMenu(false);
    else { apply(); search.focus(); }
  }
  for (var o = 0; o < opens.length; o++) opens[o].addEventListener("click", function () { setOpen(pop.hidden); });

  // 미리보기 — 고른 시그니처(aria-pressed)가 바뀔 때마다. 금액 칩 · 지우기로 선택이 풀려도 따라감
  function sync() {
    var it = pop.querySelector('.dsig__item[aria-pressed="true"]');
    box.classList.toggle("is-picked", !!it);
    empty.hidden = !!it;
    sel.hidden = !it;
    if (!it) return;
    box.querySelector("[data-sig-pick-img]").src = it.querySelector("img").getAttribute("src");
    box.querySelector("[data-sig-pick-name]").textContent = it.getAttribute("data-sig-name");
    box.querySelector("[data-sig-pick-price]").textContent = fmt(+it.getAttribute("data-price")) + "원";
  }
  new MutationObserver(sync).observe(grid, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
  sync();

  // 고르면 최근사용에 넣고 닫음. 모바일 시트(67427:89835)는 확인을 눌러 닫음
  var mobile = matchMedia("(max-width: 767px)");
  var ok = pop.querySelector("[data-sig-ok]");
  grid.addEventListener("click", function (e) {
    var it = e.target.closest(".dsig__item");
    if (!it) return;
    var i = +it.getAttribute("data-sig-i"), r = recent().filter(function (x) { return x !== i; });
    r.unshift(i);
    try { localStorage.setItem(KEY, JSON.stringify(r.slice(0, 12))); } catch (err) {}
    if (mobile.matches) ok.classList.remove("is-off");
    else setTimeout(function () { setOpen(false); }, 120);
  });
  ok.addEventListener("click", function () { if (!this.classList.contains("is-off")) setOpen(false); });
  pop.querySelector("[data-sig-back]").addEventListener("click", function () { setOpen(false); });
  new MutationObserver(function () {
    if (!pop.hidden) ok.classList.toggle("is-off", !pop.querySelector('.dsig__item[aria-pressed="true"]'));
  }).observe(pop, { attributes: true, attributeFilter: ["hidden"] });

  search.addEventListener("input", function () { state.q = this.value; apply(); });
  for (var t = 0; t < tabs.length; t++) tabs[t].addEventListener("click", function () {
    state.tab = this.getAttribute("data-sig-tab");
    for (var j = 0; j < tabs.length; j++) tabs[j].setAttribute("aria-pressed", tabs[j] === this ? "true" : "false");
    apply();
  });
  rangeBtn.addEventListener("click", function () { setMenu(menu.hidden); });
  var opts = menu.querySelectorAll("[data-sig-range]");
  for (var m = 0; m < opts.length; m++) opts[m].addEventListener("click", function () {
    var v = this.getAttribute("data-sig-range");
    for (var j = 0; j < opts.length; j++) opts[j].setAttribute("aria-checked", opts[j] === this ? "true" : "false");
    state.min = v ? +v.split("-")[0] : 0;
    state.max = v ? +v.split("-")[1] : Infinity;
    pop.querySelector("[data-sig-range-label]").textContent = v ? this.textContent : "금액 전체";
    rangeBtn.classList.toggle("is-on", !!v);
    setMenu(false);
    apply();
  });

  // 바깥을 누르거나 ESC · 시그니처 팝오버가 닫히면 함께 닫음 (금액 메뉴만 열려 있으면 메뉴 먼저)
  document.addEventListener("click", function (e) {
    if (pop.hidden) return;
    if (!menu.hidden && !e.target.closest(".fsigall__range")) setMenu(false);
    if (pop.contains(e.target) || e.target.closest("[data-sig-open]")) return;
    setOpen(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || pop.hidden) return;
    e.stopImmediatePropagation();
    if (!menu.hidden) setMenu(false);
    else { setOpen(false); opens[box.classList.contains("is-picked") ? 1 : 0].focus(); }
  }, true);
  new MutationObserver(function () { if (panel.hidden) setOpen(false); }).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
})();

/* 유저 정보 (67427:86236) — 채팅 안보기: 그 사람 메시지를 채팅에서 숨김, 다시 누르면 보임.
   [구현 제안] 서버 연동 전이라 이 화면에서만 기억. 사용자 차단 · 신고는 준비 중 알림 */
(function () {
  var pop = document.getElementById("fuser");
  var list = document.querySelector("[data-fchat-list]");
  var btn = pop && pop.querySelector("[data-fuser-mute]");
  if (!btn || !list) return;
  var muted = {};
  function who() { return pop.querySelector("[data-fuser-name]").textContent.trim(); }
  function blocked(n) { return !!(window.FunBlock && window.FunBlock.has(n)); }
  function apply() {
    var rows = list.querySelectorAll("[data-user]");
    for (var i = 0; i < rows.length; i++) {
      var un = rows[i].getAttribute("data-user");
      rows[i].hidden = !!muted[un] || blocked(un);
    }
  }
  // 쪽지 보내기 · 사용자 차단 (2026-11-25 새 시안 67859:80808)
  var talk = pop.querySelector("[data-fuser-talk]");
  var blockBtn = pop.querySelector("[data-fuser-block]");
  if (blockBtn) blockBtn.addEventListener("click", function () {
    var n = who();
    if (!window.FunBlock) return;
    if (blocked(n)) window.FunBlock.remove(n); else window.FunBlock.add(n);
    sync();
    apply();
  });
  function sync() {
    var on = !!muted[who()];
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.querySelector("span").textContent = on ? "채팅 다시 보기" : "채팅 안보기";
    var nm = who();
    if (talk) talk.href = "talk.html?to=" + encodeURIComponent(nm) + "&n=" + encodeURIComponent(nm);
    if (blockBtn) {
      blockBtn.setAttribute("aria-pressed", blocked(nm) ? "true" : "false");
      blockBtn.querySelector("span").textContent = blocked(nm) ? "차단 풀기" : "사용자 차단";
    }
  }
  btn.addEventListener("click", function () {
    var n = who();
    muted[n] = !muted[n];
    sync();
    apply();
  });
  // 팝업을 열 때 · 다른 사람 이름으로 바뀔 때만 (버튼 글자 변경은 보지 않음)
  new MutationObserver(sync).observe(pop, { attributes: true, attributeFilter: ["hidden"] });
  new MutationObserver(sync).observe(pop.querySelector("[data-fuser-name]"), { childList: true, characterData: true, subtree: true });
  new MutationObserver(apply).observe(list, { childList: true });
})();

/* ============================================================
   채팅톡 안 읽음 수 (2026-11-23) — GNB · 모바일 앱바 종 알림을 없애고, 숫자를 채팅톡 메뉴에 붙임.
   숫자 = 1:1 메시지 안 읽음(알림 끈 대화 제외) + 알림 탭 안 읽음. 라이브 빨강(#FF4242).
   PC 는 LNB "채팅톡" 오른쪽, 모바일은 하단 내비 채팅톡 아이콘 위. 로그아웃이거나 0 이면 숨김.
   대화는 talk.js 가 localStorage funnation-talk 에 저장 — 아직 저장이 없으면 talk.js 첫 데이터와 같은 6(메시지 4 + 알림 2)
   ============================================================ */
(function () {
  var html = document.documentElement;
  var DEFAULT = 11; /* 처음(저장 없음) — 대화 안 읽음 4 + 알림 안 읽음 7 (talk.js 샘플, 2026-12-14) */
  var notiCount = 0; /* 그중 알림 탭 안 읽음 — 내 정보 드롭다운 "알림" 숫자 */
  function count() {
    var s;
    try { s = JSON.parse(localStorage.getItem("funnation-talk")); } catch (e) { s = null; }
    notiCount = !s || s.nv !== 2 ? 7 : (s.notis || []).filter(function (x) { return !x.read; }).length;
    if (!s || s.v !== 1 || !s.convs) return DEFAULT;
    var n = 0;
    s.convs.forEach(function (c) { if (!c.mute && !c.blocked) n += c.unread || 0; });
    if (s.nv !== 2) n += 7; /* 채팅톡을 아직 안 연 저장 — 새 알림 샘플(안 읽음 7)로 바뀔 예정 */
    else (s.notis || []).forEach(function (x) { if (!x.read) n++; });
    return n;
  }
  function render() {
    var n = html.getAttribute("data-auth") === "out" ? 0 : count();
    var label = n > 99 ? "99+" : String(n);
    var items = document.querySelectorAll('.lnb__item[href="talk.html"], .bottom-nav__item[href="talk.html"], .gnb-chip[href="talk.html"]');
    for (var i = 0; i < items.length; i++) {
      var b = items[i].querySelector(".talk-count");
      if (!n) { if (b) b.remove(); items[i].setAttribute("aria-label", "채팅톡"); continue; }
      if (!b) {
        b = document.createElement("span");
        b.className = "talk-count";
        b.setAttribute("aria-hidden", "true");
        items[i].appendChild(b);
      }
      b.textContent = label;
      items[i].setAttribute("aria-label", "채팅톡, 안 읽은 메시지 " + n + "개");
    }
    /* 내 정보 드롭다운 "알림" 오른쪽 숫자 */
    var ni = document.querySelector('.me-pop__item[href="talk.html#noti"]');
    if (ni) ni.innerHTML = "알림" + (n && notiCount ? '<span class="talk-count">' + (notiCount > 99 ? "99+" : notiCount) + "</span>" : "");
    /* PC GNB 내 정보 프사 오른쪽 위 레드닷 — 실서비스 개발 서버 GNB 내 정보와 같은 모양(8 · #FF4242 · BG100 링 2), 숫자 없음 (2026-11-27 사용자 요청) */
    var avs = document.querySelectorAll(".nav-icon__av");
    for (var k = 0; k < avs.length; k++) {
      var btn = avs[k].parentNode, nd = btn.querySelector(".nav-icon__dot");
      if (!n) { if (nd) nd.remove(); btn.setAttribute("aria-label", "내 정보"); continue; }
      if (!nd) {
        nd = document.createElement("span");
        nd.className = "nav-icon__dot";
        nd.setAttribute("aria-hidden", "true");
        btn.appendChild(nd);
      }
      btn.setAttribute("aria-label", "내 정보, 안 읽은 메시지 " + n + "개");
    }
  }
  render();
  window.addEventListener("storage", function (e) { if (e.key === "funnation-talk") render(); });
  document.addEventListener("talk:change", render);
  new MutationObserver(render).observe(html, { attributes: true, attributeFilter: ["data-auth"] });
})();

/* ============================================================
   마켓 (market.html) — 탭(#shop · #subs · #passes, 기본 내 이용권), 이용권 장수 1~100 · 합계,
   스트리머 검색(서버 연동 전이라 늘 빈 결과), 새로고침. 가입 · 구매는 준비 중 알림(data-coming-soon)
   ============================================================ */
(function () {
  var page = document.querySelector(".page--market");
  if (!page) return;
  var tabs = page.querySelectorAll("[data-market-tab]");
  var panels = page.querySelectorAll("[data-market-panel]");

  function render() {
    var key = location.hash.replace("#", "");
    // 2026-11-30 개발 서버 구성: 멤버십 · 구독권 · 크리에이터 상품(#studio) · 내 구독(#my) · 인벤토리
    if (key === "shop") key = "membership"; // 예전 상품 탭 주소
    if (key === "passes") key = "studio"; // 예전 크리에이터 상품 주소
    if (!page.querySelector('[data-market-panel="' + key + '"]')) key = "membership";
    tabs.forEach(function (a) {
      var on = a.getAttribute("data-market-tab") === key;
      a.classList.toggle("subnav__tab--active", on);
      a.setAttribute("aria-selected", on ? "true" : "false");
    });
    panels.forEach(function (p) {
      p.hidden = p.getAttribute("data-market-panel") !== key;
    });
  }
  window.addEventListener("hashchange", function () {
    render();
    window.scrollTo(0, 0);
  });
  render();

  // 이용권 장수 — 1~100, 합계 = 4,900원 × 장수 (2026-11-30 개발 서버 값)
  var PRICE = 4900;
  var input = page.querySelector("[data-qty-input]");
  var total = page.querySelector("[data-qty-total]");
  var minus = page.querySelector('[data-qty-step="-1"]');
  var plus = page.querySelector('[data-qty-step="1"]');
  function setQty(n) {
    n = Math.min(100, Math.max(1, parseInt(n, 10) || 1));
    input.value = n;
    total.textContent = (PRICE * n).toLocaleString("ko-KR") + "원";
    minus.disabled = n <= 1;
    plus.disabled = n >= 100;
  }
  if (input) {
    page.querySelectorAll("[data-qty-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        setQty((parseInt(input.value, 10) || 1) + Number(b.getAttribute("data-qty-step")));
      });
    });
    input.addEventListener("input", function () {
      input.value = input.value.replace(/\D/g, "").slice(0, 3);
      var n = parseInt(input.value, 10);
      if (n) {
        if (n > 100) setQty(100);
        else total.textContent = (PRICE * n).toLocaleString("ko-KR") + "원";
      }
    });
    input.addEventListener("blur", function () { setQty(input.value); });
    setQty(1);
  }

  // 스트리머 검색 — 서버 연동 전. 방송국 "구독권 구매"로 들어오면(?q=방송국 이름&av=사진#subs) 그 방송국을 검색한 상태로
  // 결과 한 줄(사진 · 이름 · 월 구독료 · 구독하기 · 구독권 사기)을 보여 줌 (2026-11-27). 다른 이름은 결과 없음
  var form = page.querySelector("[data-market-search]");
  var empty = page.querySelector("[data-market-search-empty]");
  var results = page.querySelector("[data-market-results]");
  var params = new URLSearchParams(location.search);
  // 방송국에서 오지 않으면 개발 서버처럼 구독을 연 스트리머 '펀스튜디오' 한 줄을 처음부터 보여 줌 (2026-11-30)
  var known = params.get("q") ? { name: params.get("q"), av: params.get("av") || "assets/imgWhiteBg-photo.png" } : { name: "펀스튜디오", av: "assets/v2/creator/av-daon.webp" };
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // 구독 상태 — 서버 연동 전이라 이 브라우저에 저장(funnation-market-subs). 구독하기 ↔ 구독해제 (2026-11-27 사용자 요청)
  var SUBKEY = "funnation-market-subs";
  function subs() { try { return JSON.parse(localStorage.getItem(SUBKEY)) || {}; } catch (e) { return {}; } }
  function setSub(name, on) {
    var m = subs();
    if (on) m[name] = 1; else delete m[name];
    try { localStorage.setItem(SUBKEY, JSON.stringify(m)); } catch (e) {}
  }
  var lastQ = "";
  function search(q) {
    lastQ = q;
    var hit = known && (!q || known.name.toLowerCase().indexOf(q.toLowerCase()) !== -1);
    if (results) {
      var on = hit && !!subs()[known.name];
      results.hidden = !hit;
      results.innerHTML = hit
        ? '<li class="market-res"><img class="market-res__av" src="' + esc(known.av) + '" width="48" height="48" alt="">' +
          '<div class="market-plan__body"><b class="market-plan__title">' + esc(known.name) + (on ? ' <span class="market-badge">구독 중</span>' : "") + '</b><p class="market-plan__desc"><b>월 4,900원</b> · 매월 자동결제 · 구독권 1장 = 1개월</p></div>' +
          '<div class="market-res__btns">' +
            (on
              ? '<button class="st-btn market-buy__cta" type="button" data-sub-toggle="0">구독해제</button>'
              : '<button class="st-btn st-btn--primary" type="button" data-sub-toggle="1">구독하기</button>') +
            '<button class="st-btn market-buy__cta" type="button" data-coming-soon>구독권 사기</button></div></li>'
        : "";
    }
    empty.hidden = !!hit;
    empty.textContent = q ? "‘" + q + "’ 검색 결과가 없어요." : "아직 구독을 연 스트리머가 없어요.";
  }
  if (results) {
    results.addEventListener("click", function (e) {
      var b = e.target.closest("[data-sub-toggle]");
      if (!b || !known) return;
      setSub(known.name, b.getAttribute("data-sub-toggle") === "1");
      search(lastQ);
      var nb = results.querySelector("[data-sub-toggle]");
      if (nb && e.detail === 0) nb.focus(); // 키보드로 눌렀을 때만 새 버튼으로 포커스 옮김
    });
  }
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      search(form.querySelector("input").value.trim());
    });
    if (params.get("q")) {
      form.querySelector("input").value = known.name;
      search(known.name);
    } else {
      search("");
    }
  }

  // 멤버십 칭호 영상 — 움직임 줄이기 설정이면 멈추고 첫 그림(poster)만
  var emblem = page.querySelector("[data-market-emblem]");
  if (emblem && window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) {
    emblem.removeAttribute("autoplay");
    emblem.pause();
  }

  // 내 구독 등록 카드 — 자동결제 · 자동충전 토글(표시만, 서버 연동 전)
  page.querySelectorAll("[data-market-switch]").forEach(function (sw) {
    sw.addEventListener("click", function () {
      sw.setAttribute("aria-checked", sw.getAttribute("aria-checked") === "true" ? "false" : "true");
    });
  });

  // 새로고침 — 한 바퀴 도는 표시만
  var refresh = page.querySelector("[data-market-refresh]");
  if (refresh) {
    refresh.addEventListener("click", function () {
      refresh.classList.remove("is-spin");
      void refresh.offsetWidth;
      refresh.classList.add("is-spin");
    });
  }
})();

/* 홈 인기 Catch — 좌우 화살표로 한 화면(보이는 카드 수)씩 넘김, 끝이면 그쪽 화살표 숨김 (2026-11-27) */
(function () {
  document.querySelectorAll("[data-catch]").forEach(function (box) {
    var track = box.querySelector("[data-catch-track]");
    if (!track) return;
    var prev = box.querySelector('[data-catch-dir="-1"]');
    var next = box.querySelector('[data-catch-dir="1"]');
    function update() {
      var max = track.scrollWidth - track.clientWidth;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max - 2;
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-catch-dir]");
      if (!b) return;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      track.scrollBy({ left: Number(b.dataset.catchDir) * (track.clientWidth + gap), behavior: "smooth" });
    });
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    box.addEventListener("catch:update", update);
    update();
  });
})();

/* 홈 공지 배너 슬라이드 (로그아웃, Figma 68734:33897 · 2026-12-09) — 5초마다 한 장씩 왼쪽으로(씨미 상단 배너 참고).
   앞 카드 몇 장을 뒤에 복제해 두고, 복제본까지 가면 transition 없이 처음 자리로 돌아가 끊김 없이 돎.
   마우스 · 포커스가 있거나 탭이 숨겨지면 멈춤. 한 화면 장수는 씨미 기준 화면 폭으로 정해 CSS --qc-per 에 넣음(1921 이상 5 · 1600 이상 4 · 1024 이상 3 · 그 아래 2) */
(function () {
  var box = document.querySelector("[data-quick-slider]");
  if (!box) return;
  var track = box.querySelector("[data-quick-track]");
  var cards = Array.prototype.slice.call(track.children);
  var total = cards.length;
  var per = 4;
  var i = 0;
  var timer = null;
  var hold = false;
  var lastW = -1;

  // 가장 많이 보이는 장수(5)만큼 복제 — 읽기 프로그램 · 탭 이동에서는 빠짐
  cards.slice(0, 5).forEach(function (c) {
    var k = c.cloneNode(true);
    k.setAttribute("aria-hidden", "true");
    k.setAttribute("tabindex", "-1");
    k.removeAttribute("data-node-id");
    track.appendChild(k);
  });

  // 한 장 = 다음 카드까지 거리(카드 폭)
  function step() { return cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left; }
  function go(n, animate) {
    i = n;
    track.style.transition = animate ? "" : "none";
    track.style.transform = "translateX(" + (-i * step()) + "px)";
    if (!animate) { void track.offsetWidth; track.style.transition = ""; }
  }
  function next() {
    if (hold || document.hidden || box.offsetParent === null) return;
    if (box.clientWidth !== lastW) measure(); // 로그인 상태가 바뀌어 숨김 → 보임이 된 경우 등
    if (total <= per) return;
    go(i + 1, true);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches && i >= total) go(0, false);
  }
  track.addEventListener("transitionend", function (e) {
    if (e.target === track && i >= total) go(i - total, false);
  });
  function start() { clearInterval(timer); timer = setInterval(next, 5000); }
  function measure() {
    var w = lastW = box.clientWidth;
    if (!w) return; // 숨겨진 동안은 재지 않음
    var vw = window.innerWidth;
    // LNB 를 펼쳐 띠가 860 보다 좁으면 3장이어도 2장 — 카드가 약 280 아래로 줄면 제목이 잘림
    per = vw >= 1921 ? 5 : vw >= 1600 ? 4 : vw >= 1024 && w >= 860 ? 3 : 2;
    box.style.setProperty("--qc-per", per);
    go(i % total, false);
  }
  // 좌우 넘김 — 이전은 처음 자리면 복제본 끝(같은 모습)으로 순간 이동한 뒤 한 장 뒤로
  function prev() {
    if (i <= 0) go(total, false);
    go(i - 1, true);
  }
  var pb = box.querySelector("[data-quick-prev]");
  var nb = box.querySelector("[data-quick-next]");
  if (pb) pb.addEventListener("click", function () { prev(); start(); });
  if (nb) nb.addEventListener("click", function () {
    if (i >= total) go(i - total, false);
    go(i + 1, true);
    start();
  });
  box.addEventListener("mouseenter", function () { hold = true; });
  box.addEventListener("mouseleave", function () { hold = false; });
  box.addEventListener("focusin", function () { hold = true; });
  box.addEventListener("focusout", function () { hold = box.matches(":hover"); });
  window.addEventListener("resize", measure);
  // 로그인 전환 · LNB 접기처럼 창 크기는 그대로인데 띠 폭만 바뀔 때
  if (window.ResizeObserver) new ResizeObserver(function () { if (box.clientWidth !== lastW) measure(); }).observe(box);
  measure();
  start();
})();

/* ===== 시작 팝업(우하단 배너) — 홈 =====
   SOOP 메인 팝업 동작: X = 이번에만 닫기(다시 들어오면 또 보임), "24시간 동안 보지 않기"를 누르면 바로 닫고 24시간 동안 안 보임(이 브라우저 저장) */
(function () {
  var pop = document.getElementById("start-pop");
  if (!pop) return;
  var KEY = "funnation-start-pop-hide-hof"; /* 팝업 내용이 바뀌면 이름도 바꿈 — 예전 팝업을 24시간 숨긴 사람도 새 팝업은 보이게 (2026-12-23 명예의 전당 리뉴얼 영상) */
  var until = 0;
  try { until = Number(localStorage.getItem(KEY)) || 0; } catch (e) {}
  if (Date.now() < until) return;
  pop.hidden = false;
  /* 영상은 팝업이 보일 때만 불러와 재생, 닫으면 멈춤. 움직임 줄이기면 정지 그림 */
  var video = pop.querySelector("video");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) video.poster = video.dataset.still;
  else { video.muted = true; var p = video.play(); if (p && p.catch) p.catch(function () {}); }
  function close() { pop.hidden = true; video.pause(); }
  pop.querySelector("[data-start-pop-close]").addEventListener("click", close);
  pop.querySelector("[data-start-pop-hide]").addEventListener("change", function (e) {
    if (!e.target.checked) return;
    try { localStorage.setItem(KEY, String(Date.now() + 24 * 60 * 60 * 1000)); } catch (err) {}
    setTimeout(close, 150);
  });
})();

/* ============================================================
   명예의 전당 · 리더 보드 (2026-12-15, Figma 68856:64456) — hall-of-fame.html
   - 기간 칩(누적 · 이번 달 · 이번 주): 세 섹션이 함께 바뀜, 선택 표시만 옮김 [서버 연동 전 — 순위는 그대로]
   - 전체 랭킹 더 보기: 10명씩 100위까지 샘플 줄을 붙임
   ============================================================ */
(function () {
  var page = document.querySelector(".page--hof");
  if (!page) return;

  page.addEventListener("click", function (e) {
    var btn = e.target.closest(".hof-period__btn");
    if (!btn) return;
    /* 세 섹션(TOP 3 · TOP 4~10 · 전체 랭킹) 칩은 하나처럼 — 같은 순서(누적 · 이번 달 · 이번 주)의 칩을 모두 함께 선택 */
    var idx = Array.prototype.indexOf.call(btn.parentNode.children, btn);
    page.querySelectorAll(".hof-period").forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (b, i) {
        var on = i === idx;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });
    });
  });

  var rows = document.getElementById("hof-rows");
  var more = document.getElementById("hof-more");
  var count = document.getElementById("hof-more-count");
  if (!rows || !more) return;
  var MAX = 100;
  var A = ["푸른", "고요한", "별빛", "새벽", "맑은", "포근한", "날랜", "하얀", "붉은", "깊은", "은빛", "작은"];
  var B = ["올빼미", "고래", "여우", "토끼", "기린", "사슴", "다람쥐", "판다", "펭귄", "수달", "불사조", "호랑이"];
  var first = rows.querySelector(".hof-row");
  var trophy = rows.getAttribute("data-trophy");

  if (rows.getAttribute("data-kind") === "crew") { /* 크루랭킹 페이지 — 크루 이름 샘플 */
    A = ["골든", "루나", "스타", "드림", "오로라", "네온", "레드문", "썬데이", "플레이", "미드나잇", "블루", "하이퍼"];
    B = ["레이블", "크루", "상사", "엔터", "스튜디오", "컴퍼니"];
  }
  function rowHTML(rank) {
    var name = A[(rank * 7) % A.length] + B[(rank * 5) % B.length];
    var xp = Math.max(0.5, 7.2 - (rank - 20) * 0.07).toFixed(2);
    return '<li class="hof-row"><span class="hof-row__rank">' + rank + '</span>' +
      '<span class="hof-row__who"><img class="hof-row__av" src="' + rows.getAttribute("data-av") + (11 + (rank - 11) % 10) + '.webp" width="34" height="34" alt="">' +
      '<span class="hof-row__name">' + name + '</span>' +
      '<img class="hof-row__title" src="' + rows.getAttribute("data-title") + '" width="32" height="23" alt="마스터"></span>' +
      '<span class="hof-row__xp">' + trophy + xp + '억 XP</span></li>';
  }

  function shown() { return 10 + rows.children.length; }
  more.addEventListener("click", function () {
    var from = shown() + 1;
    var html = "";
    for (var r = from; r < from + 10 && r <= MAX; r++) html += rowHTML(r);
    rows.insertAdjacentHTML("beforeend", html);
    count.textContent = shown() + " / " + MAX;
    if (shown() >= MAX) more.hidden = true;
  });
  if (first) count.textContent = shown() + " / " + MAX;
})();

/* 명예의 전당 TOP 3 회전 (2026-12-15 사용자 요청 [구현 제안]) — 4초마다 왼쪽 → 가운데 → 오른쪽 → 왼쪽으로 한 칸씩.
   가운데 사람의 이름 · 칭호 · XP · 뒤 큰 글자(1st)가 바뀜. 옆 사람을 누르면 바로 가운데로.
   마우스 · 포커스가 시상대에 있거나 화면 밖 · 다른 탭이면 멈춤, 움직임 줄이기 설정이면 자동으로 돌지 않음 */
(function () {
  var box = document.querySelector(".page--hof .hof-podium__box");
  if (!box) return;
  var people = Array.prototype.slice.call(box.querySelectorAll(".hof-podium__p"));
  if (people.length < 2) return;
  var info = document.getElementById("hof-podium-info");
  var nameEl = document.getElementById("hof-podium-name");
  var titleEl = document.getElementById("hof-podium-title");
  var xpEl = document.getElementById("hof-podium-xp");
  var ghost = document.getElementById("hof-podium-ghost");
  var LABEL = { 1: "1st", 2: "2nd", 3: "3rd" };
  var NEXT = { left: "center", center: "right", right: "left" };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timer = null, hover = false, visible = true, swapT = null;

  function center() { return people.filter(function (p) { return p.dataset.slot === "center"; })[0]; }

  function showInfo(p) {
    clearTimeout(swapT);
    var apply = function () {
      nameEl.textContent = p.dataset.name;
      titleEl.textContent = p.dataset.title;
      xpEl.textContent = p.dataset.xp;
      ghost.textContent = LABEL[p.dataset.rank];
      info.classList.remove("is-swap");
    };
    if (reduce) { apply(); return; }
    info.classList.add("is-swap");
    swapT = setTimeout(apply, 300);
  }

  /* 2026-12-22 QA: 빙빙 도는 회전 — 예전엔 CSS 가 자리끼리 곧장 이어 옮겨서 한쪽 방향에서는 사람이 서로 엇갈려 지나갔음.
     이제 각자 원 위 각도(가운데 0 · 오른쪽 120 · 뒤 180 · 왼쪽 240)를 가지고 같은 방향으로 함께 돎 — 왼쪽 ↔ 오른쪽으로 갈 때는
     가운데 뒤(작게 · 위로)를 지나감. 자동 · 왼쪽 누름 = +120(왼쪽이 가운데로), 오른쪽 누름 = −120(오른쪽이 가운데로) */
  /* 2026-12-22 사용자 요청(참고 파일 '명예의 전당 (2).html'): 세 자리(가운데 · 왼쪽 · 오른쪽 시안 값)를 지나는 **한 타원** 위를 같이 돎.
     각도 θ: 0 = 가운데, 120 = 오른쪽, 240 = 왼쪽, 사이는 타원(뒤로 갈수록 작고 위로) — 참고 파일과 같은 식 */
  var F = [0, 0, 1], L = [-175.42, -12.31, 0.66916], R = [240.04, -45.39, 0.507];
  var SLOT_ANGLE = { center: 0, right: 120, left: 240 };
  var ANGLE_SLOT = { 0: "center", 120: "right", 240: "left" };
  var angle = people.map(function (p) { return SLOT_ANGLE[p.dataset.slot]; });
  var raf = null;
  function place(i, a) {
    var t = a * Math.PI / 180, c = Math.cos(t) - 1, sn = Math.sin(t);
    var v = F.map(function (f, k) {
      var mid = (L[k] + R[k]) / 2;
      return f + (f - mid) * 2 / 3 * c + (R[k] - L[k]) / Math.sqrt(3) * sn;
    });
    people[i].style.transform = "translate(" + v[0].toFixed(2) + "px, " + v[1].toFixed(2) + "px) scale(" + v[2].toFixed(4) + ")";
    people[i].style.zIndex = String(Math.round(v[2] * 100));
  }
  box.classList.add("is-orbit");
  people.forEach(function (p, i) { place(i, angle[i]); });

  var aura = Array.prototype.slice.call(document.querySelectorAll(".hof-sky__aura"));
  function light(rank) {
    box.setAttribute("data-center", rank);
    var board = box.closest(".hof-board"); if (board) board.setAttribute("data-center", rank);
    aura.forEach(function (a) { a.classList.toggle("is-on", a.getAttribute("data-rank") === String(rank)); });
  }

  function turn(dir) { /* dir = +1 · −1 (120도씩) */
    if (raf) cancelAnimationFrame(raf);
    var from = angle.map(function (a) { return Math.round(a / 120) * 120; });
    var to = from.map(function (a) { return a + dir * 120; });
    people.forEach(function (p, i) { p.dataset.slot = ANGLE_SLOT[((to[i] % 360) + 360) % 360]; });
    people.forEach(function (p) { p.setAttribute("aria-pressed", p.dataset.slot === "center" ? "true" : "false"); });
    var c = center();
    showInfo(c); light(c.dataset.rank);
    var t0 = performance.now(), DUR = reduce ? 0 : 750; /* 참고 파일: 0.75초 · smoothstep */
    (function tick(now) {
      var u = DUR ? Math.min(1, (now - t0) / DUR) : 1;
      var e = u * u * (3 - 2 * u);
      angle = from.map(function (a, i) { return a + (to[i] - a) * e; });
      people.forEach(function (p, i) { place(i, angle[i]); });
      raf = u < 1 ? requestAnimationFrame(tick) : null;
      if (!raf) angle = to.map(function (a) { return ((a % 360) + 360) % 360; });
    })(t0);
  }
  function step(times) { turn(times === 2 ? -1 : 1); }
  light(center().dataset.rank);
  function stop() { clearInterval(timer); timer = null; }
  function start() {
    stop();
    if (reduce || hover || !visible || document.hidden) return;
    timer = setInterval(function () { if (!document.querySelector(".hofp:not([hidden])")) step(1); }, 4000); /* 프로필 팝업이 열려 있으면 돌지 않음 */
  }

  people.forEach(function (p) {
    p.setAttribute("aria-pressed", p.dataset.slot === "center" ? "true" : "false");
    p.addEventListener("click", function () {
      if (p.dataset.slot === "left") step(1);
      else if (p.dataset.slot === "right") step(2);
      else if (!raf && window.HofProfile) window.HofProfile.open(p); /* 맨 앞에 와 있을 때만 프로필 팝업(2026-12-23) — 돌아오는 중이면 열지 않음 */
      start();
    });
  });
  /* 가운데 이름을 눌러도 그 사람 팝업 */
  nameEl.addEventListener("click", function () { if (!raf && window.HofProfile) window.HofProfile.open(center()); });
  box.addEventListener("mouseenter", function () { hover = true; stop(); });
  box.addEventListener("mouseleave", function () { hover = false; start(); });
  box.addEventListener("focusin", function () { hover = true; stop(); });
  box.addEventListener("focusout", function () { hover = false; start(); });
  document.addEventListener("visibilitychange", start);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; start(); }).observe(box);
  }
  start();
})();

/* 명예의 전당 — 풀페이지 스크롤(fullPage.js 처럼, 2026-12-15 사용자 요청 [구현 제안]).
   PC(≥768)에서 휠 한 번 · ↑ ↓ · PageUp/Down · 스페이스 = 다음/이전 화면으로 0.7초 이동.
   멈추는 자리: 맨 위(키비주얼) → 각 섹션 시작(고정 탭 띠 69 아래) → … → 맨 아래(푸터).
   화면보다 긴 섹션(TOP 4~10 · 전체 랭킹)은 그 안에서 한 화면(창 높이 - 80)씩 넘김.
   트랙패드 관성은 한 동작으로 보고(휠이 0.2초 이상 멈춰야 다음 동작), LNB · 팝업 위 휠은 건드리지 않음.
   모바일(터치)은 기본 스크롤, 움직임 줄이기면 애니메이션 없이 바로 이동 */
(function () {
  var page = document.querySelector(".page--hof");
  if (!page) return;
  var main = page.querySelector(".main");
  var BAND = 54, DUR = 700; /* 고정 탭 띠 높이(2026-12-18 새 시안 69045:95590 — 54) */
  var mq = window.matchMedia("(min-width: 768px)");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var animating = false, lastWheel = 0, lastAbs = 0, lockUntil = 0;

  function maxY() { return document.documentElement.scrollHeight - window.innerHeight; }
  function stops() {
    var y0 = window.scrollY, max = maxY(), step = Math.max(200, window.innerHeight - BAND), out = [0];
    var starts = Array.prototype.map.call(page.querySelectorAll(".hof-sec"), function (el) {
      return Math.round(el.getBoundingClientRect().top + y0 - BAND);
    });
    var foot = page.querySelector(".footer");
    var ends = starts.slice(1).concat([foot ? Math.round(foot.getBoundingClientRect().top + y0) : max]);
    starts.forEach(function (s, i) {
      /* 섹션 끝까지 한 화면씩 — 마지막 조각은 섹션 끝이 화면 아래에 맞게 */
      for (var y = s; y < ends[i] - window.innerHeight + 40; y += step) out.push(y);
      out.push(Math.max(s, ends[i] - window.innerHeight + BAND));
    });
    out.push(max);
    return out.map(function (y) { return Math.max(0, Math.min(max, y)); })
      .sort(function (a, b) { return a - b; })
      /* 화면 높이 25% 보다 짧게만 움직이는 자리는 건너뜀(맨 아래는 늘 남김) */
      .reduce(function (acc, y, i, a) {
        if (!acc.length || y - acc[acc.length - 1] >= window.innerHeight * 0.25 || (i === a.length - 1 && y > acc[acc.length - 1])) acc.push(y);
        return acc;
      }, []);
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function go(dir) {
    var y = window.scrollY, list = stops(), target = null;
    if (dir > 0) { for (var i = 0; i < list.length; i++) if (list[i] > y + 4) { target = list[i]; break; } }
    else { for (var j = list.length - 1; j >= 0; j--) if (list[j] < y - 4) { target = list[j]; break; } }
    if (target === null) return;
    animateTo(target);
  }
  function animateTo(target) {
    var y = window.scrollY;
    if (Math.abs(target - y) < 2) return;
    if (reduce.matches) { window.scrollTo(0, target); lockUntil = Date.now() + 300; return; }
    animating = true;
    var from = y, t0 = performance.now();
    (function frame(now) {
      var p = Math.min(1, (now - t0) / DUR);
      window.scrollTo(0, from + (target - from) * ease(p));
      if (p < 1) requestAnimationFrame(frame);
      else { animating = false; lockUntil = Date.now() + 250; }
    })(t0);
  }
  function active() {
    return mq.matches && !document.querySelector(".modal.is-open, .lnb.is-open, [aria-modal='true']:not([hidden])");
  }

  main.addEventListener("wheel", function (e) {
    if (!active() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    var now = Date.now(), abs = Math.abs(e.deltaY);
    var fresh = now - lastWheel > 200 || abs > lastAbs * 1.6 + 8; /* 새 동작(멈췄다 다시 · 더 세게) */
    lastWheel = now; lastAbs = abs;
    if (animating || now < lockUntil || !fresh || abs < 2) return;
    go(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  document.addEventListener("keydown", function (e) {
    if (!active() || e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable) return;
    var dir = 0;
    if (e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) dir = 1;
    else if (e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey)) dir = -1;
    if (!dir || (e.key === " " && tag === "button")) return;
    e.preventDefault();
    if (!animating) go(dir);
  });

  /* 오른쪽 가운데 점 (fullPage.js 내비 점처럼) — 섹션마다 하나, 지금 보이는 섹션 표시, 누르면 그 섹션 시작으로 이동. PC 만 */
  var SECS = [{ label: "명예의 전당", el: null }].concat(
    Array.prototype.map.call(page.querySelectorAll(".hof-sec"), function (el) {
      return { label: (el.getAttribute("aria-label") || "").replace(/^.*?(TOP [\d~]+|전체 랭킹).*$/, "$1"), el: el };
    })
  );
  function secTop(s) { return s.el ? Math.max(0, Math.round(s.el.getBoundingClientRect().top + window.scrollY - BAND)) : 0; }
  var nav = document.createElement("nav");
  nav.className = "hof-dots";
  nav.setAttribute("aria-label", "섹션 이동");
  nav.innerHTML = SECS.map(function (s, i) {
    return '<button class="hof-dots__btn" type="button" data-i="' + i + '" aria-label="' + s.label + '">' +
      '<span class="hof-dots__label" aria-hidden="true">' + s.label + '</span><span class="hof-dots__dot" aria-hidden="true"></span></button>';
  }).join("");
  page.appendChild(nav);
  var dots = Array.prototype.slice.call(nav.querySelectorAll(".hof-dots__btn"));
  nav.addEventListener("click", function (e) {
    var b = e.target.closest(".hof-dots__btn");
    if (!b || animating) return;
    animateTo(Math.min(maxY(), secTop(SECS[+b.dataset.i])));
  });
  function mark() {
    var y = window.scrollY + window.innerHeight * 0.4, cur = 0;
    SECS.forEach(function (s, i) { if (secTop(s) <= y) cur = i; });
    if (window.scrollY >= maxY() - 2) cur = SECS.length - 1; /* 맨 아래(푸터)는 마지막 점 */
    dots.forEach(function (d, i) {
      d.classList.toggle("is-active", i === cur);
      if (i === cur) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
    });
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; mark(); });
  }, { passive: true });
  window.addEventListener("resize", mark);
  mark();
})();

/* 명예의 전당 차례로 등장 (2026-12-18 사용자 요청 [구현 제안]) — TOP 4~10 카드 · 전체 랭킹 줄.
   오른쪽 점과 같은 기준: 섹션 시작(고정 탭 띠 54 아래)이 화면 위에서 40% 선까지 올라오면 = 그 섹션 점이 켜질 때 등장
   (4~10위 = 3번째 점, 11위~ = 4번째 점, 맨 아래는 마지막 섹션). 스크롤을 올려 그 선 아래로 내려가면 다시 숨김.
   더 보기로 늘어난 줄은 바로 보임 */
(function () {
  if (!document.querySelector(".page--hof")) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var BAND = 54;
  var groups = [
    { sec: document.querySelector(".hof-top10"), items: ".hof-card" },
    { sec: document.querySelector(".hof-all"), items: ".hof-row" }
  ].filter(function (g) { return g.sec; });
  groups.forEach(function (g) {
    Array.prototype.forEach.call(g.sec.querySelectorAll(g.items), function (el, i) { el.style.setProperty("--hof-i", i); });
    g.sec.classList.add("hof-reveal");
  });
  function update() {
    var line = window.innerHeight * 0.4;
    var bottom = window.scrollY >= document.documentElement.scrollHeight - window.innerHeight - 2;
    groups.forEach(function (g, i) {
      var on = g.sec.getBoundingClientRect().top - BAND <= line || (bottom && i === groups.length - 1);
      g.sec.classList.toggle("is-in", on);
    });
  }
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; update(); });
  }, { passive: true });
  window.addEventListener("resize", update);
  update();
})();

/* 명예의 전당 · 칭호 갤러리 바로 가기 칩 (2026-12-18 시안 69045:65853) — 누르면 그 등급 섹션으로 부드럽게 이동,
   스크롤 위치에 따라 지금 보이는 등급 칩을 노랗게 */
(function () {
  var chips = Array.prototype.slice.call(document.querySelectorAll(".hof-tg__chip"));
  if (!chips.length) return;
  var secs = chips.map(function (c) { return document.querySelector(c.getAttribute("href")); });
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function mark(i) {
    chips.forEach(function (c, j) {
      c.classList.toggle("is-active", j === i);
      if (j === i) c.setAttribute("aria-current", "true"); else c.removeAttribute("aria-current");
    });
  }
  chips.forEach(function (c, i) {
    c.addEventListener("click", function (e) {
      if (!secs[i]) return;
      e.preventDefault();
      mark(i);
      secs[i].scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
  });
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var line = window.innerHeight * 0.4, cur = 0;
      secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) cur = i; });
      mark(cur);
    });
  }, { passive: true });
})();

/* 명예의 전당 · 칭호 갤러리 — 움직이는 엠블럼(2026-12-21, 개발 서버 title-emblems v13 영상).
   섹션이 화면에 보이는 동안만 재생 · 벗어나면 멈춤. Safari(webm 투명 미지원) · 움직임 줄이기면 그림 그대로 */
(function () {
  var ems = document.querySelectorAll(".hof-tg__em video[data-src]");
  if (!ems.length || !("IntersectionObserver" in window)) return;
  var ua = navigator.userAgent;
  var safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox|FxiOS|CriOS/.test(ua);
  var probe = document.createElement("video");
  if (safari || !probe.canPlayType('video/webm; codecs="vp9"')) return;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function start(v) {
    if (reduced.matches) return;
    if (!v.src) {
      /* 2026-12-21 사용자 요청(전부 똑같이 움직여 어색함): 시작 위치를 엠블럼마다 황금비 간격으로 엇갈리고 재생 속도도 0.9 ~ 1.1배로 조금씩 달리 —
         처음부터 박자가 다르고, 돌수록 더 흩어져 다시 맞춰지지 않음 */
      var i = Array.prototype.indexOf.call(v.closest(".hof-tg, .hof-my").querySelectorAll(".hof-tg__em video"), v); /* 섹션 안 순서 — 이웃끼리 박자가 멀게 */
      v.addEventListener("loadedmetadata", function () {
        if (isFinite(v.duration)) v.currentTime = v.duration * ((i * 0.618) % 1);
        v.playbackRate = 0.9 + ((i * 7) % 5) * 0.05;
      }, { once: true });
      v.src = v.dataset.src;
      v.addEventListener("playing", function () { v.parentNode.classList.add("is-playing"); });
    }
    v.muted = true;
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  var io = new IntersectionObserver(function (list) {
    list.forEach(function (en) {
      en.target.querySelectorAll(".hof-tg__em video").forEach(function (v) { if (en.isIntersecting) start(v); else if (v.src) v.pause(); });
    });
  }, { rootMargin: "200px 0px" });
  document.querySelectorAll(".hof-tg, .hof-my").forEach(function (s) { io.observe(s); });
  reduced.addEventListener && reduced.addEventListener("change", function () {
    if (reduced.matches) ems.forEach(function (v) { if (v.src) { v.pause(); v.parentNode.classList.remove("is-playing"); } });
  });
})();

/* 명예의 전당 · 역대 명예의 전당 — 공개 예정 / 집계 예정 버전 칩 (2026-12-21 시안 69045:107609 · 69045:109828) [샘플 · 서버 연동 전] */
(function () {
  var chips = Array.prototype.slice.call(document.querySelectorAll(".hof-arc__chip"));
  if (!chips.length) return;
  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      /* 2026-12-22 QA: 판 높이가 바뀌면 브라우저 스크롤 고정(scroll anchoring) · 세로 가운데 정렬 때문에 화면이 아래로 튀어
         집계 예정 버전에서 보상 미리보기가 먼저 보였음 — 누른 칩이 화면에서 같은 자리에 있도록 되돌림 */
      var before = c.getBoundingClientRect().top;
      chips.forEach(function (o) {
        var on = o === c;
        o.classList.toggle("is-active", on);
        o.setAttribute("aria-selected", on ? "true" : "false");
        var p = document.getElementById(o.getAttribute("aria-controls"));
        if (p) p.hidden = !on;
      });
      var fix = function () { var d = c.getBoundingClientRect().top - before; if (Math.abs(d) > 1) window.scrollBy({ top: d, behavior: "instant" }); };
      fix(); requestAnimationFrame(fix);
    });
  });
})();

/* 명예의 전당 탭 띠 — 모바일에서 가로 스크롤이라 선택 탭이 화면 밖이면 보이게 가운데로 (2026-12-21, 역대 명예의 전당 탭이 잘려 보여서) */
(function () {
  var bar = document.querySelector(".hof-kv__tabs"), on = bar && bar.querySelector(".hof-kv__tab.is-active");
  if (!on || bar.scrollWidth <= bar.clientWidth) return;
  bar.scrollLeft = Math.max(0, on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2);
})();

/* 명예의 전당 · 나의 랭킹 — 칩(월별 지표 · 정렬 · 활동 유형)은 같은 묶음 안에서 선택 표시만 옮김 (2026-12-21 시안 69155:66621) [샘플 · 서버 연동 전] */
(function () {
  document.querySelectorAll(".hof-my__chips").forEach(function (g) {
    g.addEventListener("click", function (e) {
      var b = e.target.closest(".hof-my__chip");
      if (!b) return;
      g.querySelectorAll(".hof-my__chip").forEach(function (o) {
        o.classList.toggle("is-active", o === b);
        o.setAttribute("aria-pressed", o === b ? "true" : "false");
      });
    });
  });
})();

/* ===== 명예의 전당 리더 보드 · 크루랭킹 — 순위 영역 배경이 아래로 내릴 때 자연스럽게 바뀜 (2026-12-22) =====
   --hof-sky-t: TOP 3 섹션 위가 고정 탭 띠(PC 54 · 모바일 앱바 + 탭 띠) 아래에 닿을 때 0, 거기서 TOP 3 높이만큼 더 내려가면 1.
   styles.css 끝 .hof-sky 가 이 값으로 색 빛을 흐리고 반짝임을 회색으로 */
(function () {
  var board = document.querySelector(".hof-board");
  var top3 = board && board.querySelector(".hof-top3");
  if (!top3) return;
  var tabs = document.querySelector(".hof-kv__tabs");
  var last = -1;
  function update() {
    var line = tabs ? Math.max(0, tabs.getBoundingClientRect().bottom) : 0;
    var r = top3.getBoundingClientRect();
    var t = (line - r.top) / Math.max(1, r.height);
    t = Math.round(Math.max(0, Math.min(1, t)) * 1000) / 1000;
    if (t !== last) { last = t; board.style.setProperty("--hof-sky-t", t); }
  }
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();

/* 명예의 전당 · 회원 프로필 팝업 (2026-12-23 사용자 요청, Figma PC 69307:63098 · 모바일 69307:64123) — 리더 보드 · 크루랭킹.
   TOP 4~10 · 전체 랭킹은 사진 · 이름, TOP 3 는 맨 앞(가운데)에 왔을 때만(위 회전 코드가 HofProfile.open 을 부름).
   이름 · 사진 · 칭호 · 누적 XP · 누적 순위는 누른 사람 것, 나머지(이번 달 · 이번 주 순위 · 가입 · 후원 횟수 · 대표 크리에이터)는 샘플 [서버 연동 전].
   닫기: × · 바깥(딤) · Esc */
(function () {
  var page = document.querySelector(".page--hof");
  if (!page || !page.querySelector(".hof-podium, .hof-card, .hof-row")) return;

  /* 엠블럼 = 칭호 갤러리와 같은 그림 · 영상(위치 · 크기 값도 같음) */
  var EM = {
    21: ["6.85%", "-1.29%", "86.61%"], 18: ["-5.38%", "-0.79%", "112.13%"],
    17: ["-17.11%", "-17.57%", "135.89%"], 16: ["-17.37%", "-17.13%", "135.97%"],
    15: ["-17.21%", "-17.13%", "136.06%"], 14: ["-16.84%", "-16.76%", "135.03%"]
  };
  /* 전체 랭킹 줄에는 칭호 이름이 없어 칭호 갤러리의 XP 구간으로 정함: 시작 XP(억) · 이름 · 엠블럼 · 다음 칭호 · 다음 시작 XP */
  var NOBLESSE = [[7, "노블레스 1", 17, "프라임 3", 10], [5, "노블레스 2", 16, "노블레스 1", 7], [3, "노블레스 3", 15, "노블레스 2", 5], [0, "노블레스 4", 14, "노블레스 3", 3]];
  var CREATORS = ["도토리방", "청춘로그", "리온TV", "새벽결재", "펀상사", "달빛라디오", "유나봄", "모닝콜", "겨울노래"];
  /* 크루랭킹 팝업 문구(2026-12-23 사용자 요청) — 개인 회원 문구 대신 크루 기준 */
  var crew = !!page.querySelector(".hof--crew");
  if (crew) CREATORS = ["도토리방", "청춘로그", "리온TV", "하늘담", "소다팝", "달빛라디오", "유나봄", "모닝콜", "겨울노래"]; /* 크루 이름과 겹치는 샘플(새벽결재 · 펀상사)은 뺌 */

  var ua = navigator.userAgent;
  var safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox|FxiOS|CriOS/.test(ua); /* webm 투명 미지원 */
  var webm = !safari && !!document.createElement("video").canPlayType('video/webm; codecs="vp9"');
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var root, box, opener = null;

  function $(k) { return root.querySelector("[data-p='" + k + "']"); }
  function build() {
    root = document.createElement("div");
    root.className = "hofp";
    root.hidden = true;
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", "hofp-name");
    root.innerHTML =
      '<div class="hofp__box" tabindex="-1">' +
        '<div class="hofp__head">' +
          '<div class="hofp__ring"><img class="hofp__av" data-p="av" alt=""></div>' +
          '<div class="hofp__em" data-p="em"><img alt=""><video muted loop playsinline preload="none" disablepictureinpicture aria-hidden="true"></video></div>' +
          '<div class="hofp__text"><p class="hofp__title" data-p="title"></p><h2 class="hofp__name" id="hofp-name" data-p="name"></h2>' +
          '<p class="hofp__rank" data-p="rank"></p><p class="hofp__since" data-p="since"></p></div>' +
          '<button class="hofp__close" type="button" aria-label="닫기"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>' +
        '</div>' +
        '<div class="hofp__body">' +
          '<div class="hofp__stats"><dl class="hofp__cols"><div><dt>누적 XP</dt><dd data-p="xp"></dd></div><div><dt>이번 달 순위</dt><dd data-p="month"></dd></div><div><dt>이번 주 순위</dt><dd data-p="week"></dd></div></dl>' +
          '<div class="hofp__goal"><div class="hofp__goal-row"><span data-p="next"></span><span data-p="left"></span></div><div class="hofp__bar"><span data-p="bar"></span></div></div></div>' +
          '<p class="hofp__top">' + (crew ? "대표 크루원" : "대표 후원 크리에이터") + ' <span>TOP 3</span></p><ol class="hofp__creators" data-p="creators"></ol>' +
          '<a class="hofp__go" href="station.html"><img src="assets/v2/hof/pop/house.svg" width="16" height="16" alt="">' + (crew ? "크루 방송국 가기" : "개인방송국 가기") + '</a>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);
    box = root.querySelector(".hofp__box");
    /* 팝업 안에서 눌러 끌다가 바깥에서 뗀 경우는 닫지 않게 누른 곳도 확인 */
    var downOut = false;
    root.addEventListener("pointerdown", function (e) { downOut = e.target === root; });
    root.addEventListener("click", function (e) { if ((e.target === root && downOut) || e.target.closest(".hofp__close")) close(); });
    document.addEventListener("keydown", function (e) {
      if (root.hidden) return;
      if (e.key === "Escape") { close(); return; }
      if (e.key !== "Tab") return;
      var f = root.querySelectorAll("button, a[href]"), first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === box)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    });
  }

  function read(el) { /* 누른 사람의 값 */
    var q = function (c) { return el.querySelector(c); }, xp, d;
    if (el.matches(".hof-podium__p")) {
      xp = parseFloat(el.dataset.xp);
      d = { rank: +el.dataset.rank, name: el.dataset.name, title: el.dataset.title, tier: "master", em: 21, img: q(".hof-podium__av") };
    } else if (el.matches(".hof-card")) {
      xp = parseFloat(q(".hof-card__xp").textContent);
      d = { rank: +q(".hof-card__rank").textContent, name: q(".hof-card__name").textContent, title: q(".hof-card__title").textContent.trim(), tier: "prime", em: 18, next: "마스터 프라임", goal: 30, img: q(".hof-card__av") };
    } else {
      xp = parseFloat(q(".hof-row__xp").textContent);
      var n = NOBLESSE.filter(function (t) { return xp >= t[0]; })[0];
      d = { rank: +q(".hof-row__rank").textContent, name: q(".hof-row__name").textContent, title: n[1], tier: "noblesse", em: n[2], next: n[3], goal: n[4], img: q(".hof-row__av") };
    }
    d.xp = xp;
    return d;
  }

  function open(el) {
    if (!root) build();
    var d = read(el), r = d.rank;
    root.setAttribute("data-tier", d.tier);
    var av = $("av");
    av.src = d.img.getAttribute("src").replace("/hof/av-r", "/hof/pop/av-r"); /* 전체 랭킹 사진은 목록용이 작아(68) 팝업용 큰 그림(252)을 씀 */
    av.classList.toggle("is-flip", /matrix\(-1/.test(getComputedStyle(d.img).transform)); /* 목록에서 좌우로 뒤집힌 사진은 팝업에서도 같게 */
    $("title").textContent = d.title;
    $("name").textContent = d.name;
    $("rank").textContent = "누적 #" + r;
    $("since").textContent = (crew ? "결성 " : "가입 ") + (2023 + r % 3) + "." + ("0" + (r * 5 % 12 + 1)).slice(-2) + (crew ? "  ·  크루원 " + (6 + r * 7 % 13) + "명" : "  ·  후원 " + Math.max(24, 660 - r * 6) + "회");
    $("xp").textContent = d.xp.toFixed(2) + "억";
    $("month").textContent = Math.max(1, r + (r * 7 % 5) - 2) + "위";
    $("week").textContent = Math.max(1, r + (r * 3 % 7) - 3) + "위";
    $("next").textContent = d.next ? d.next + "까지" : "최고 칭호";
    $("left").textContent = d.next ? (d.goal - d.xp).toFixed(2) + "억 XP 남음" : "달성 완료";
    $("bar").style.width = (d.next ? Math.min(100, d.xp / d.goal * 100) : 100) + "%";
    $("creators").innerHTML = [0, 1, 2].map(function (i) { return "<li><i>" + (i + 1) + "</i><span>" + CREATORS[((r - 1) * 3 + i) % CREATORS.length] + "</span></li>"; }).join("");

    var em = $("em"), v = em.querySelector("video"), src = "assets/v2/hof/tg/em-" + d.em;
    em.classList.remove("is-playing");
    em.querySelector("img").src = src + ".webp?v=2";
    ["--vl", "--vt", "--vw"].forEach(function (k, i) { em.style.setProperty(k, EM[d.em][i]); });
    if (webm && !reduced.matches) {
      v.onplaying = function () { em.classList.add("is-playing"); };
      v.src = src + ".webm";
      v.muted = true;
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    }

    opener = document.activeElement;
    var bar = window.innerWidth - document.documentElement.clientWidth; /* 스크롤바가 사라지며 화면이 밀리지 않게 */
    document.documentElement.style.overflow = "hidden";
    if (bar > 0) document.body.style.paddingRight = bar + "px";
    root.hidden = false;
    root.scrollTop = 0;
    box.focus({ preventScroll: true });
  }

  function close() {
    root.hidden = true;
    root.querySelector("video").pause();
    document.documentElement.style.overflow = "";
    document.body.style.paddingRight = "";
    /* 키보드로 연 경우만 초점을 돌려줌 — 마우스면 시상대에 초점이 남아 회전이 멈춰 있지 않게 */
    if (opener && opener !== document.body && keyboard) opener.focus({ preventScroll: true });
    opener = null;
  }

  var keyboard = false;
  document.addEventListener("keydown", function () { if (!root || root.hidden) keyboard = true; }, true);
  document.addEventListener("pointerdown", function () { if (!root || root.hidden) keyboard = false; }, true);

  page.addEventListener("click", function (e) {
    var t = e.target.closest(".hof-card__av, .hof-card__name, .hof-row__av, .hof-row__name");
    if (t) open(t.closest(".hof-card, .hof-row"));
  });
  /* 이름은 키보드로도(Tab → Enter · 스페이스), 더 보기로 늘어난 줄도 같게 */
  function buttons() {
    page.querySelectorAll(".hof-card__name:not([role]), .hof-row__name:not([role])").forEach(function (n) {
      n.setAttribute("role", "button"); n.tabIndex = 0; n.setAttribute("aria-haspopup", "dialog");
    });
  }
  buttons();
  var rows = document.getElementById("hof-rows");
  if (rows && window.MutationObserver) new MutationObserver(buttons).observe(rows, { childList: true });
  page.addEventListener("keydown", function (e) {
    if ((e.key !== "Enter" && e.key !== " ") || !e.target.matches(".hof-card__name, .hof-row__name")) return;
    e.preventDefault(); e.stopPropagation();
    open(e.target.closest(".hof-card, .hof-row"));
  });
  window.HofProfile = { open: open };
})();

/* 긴 제목 · 이름 전광판 — 카드에 마우스를 올리면 "…" 로 잘린 글자가 왼쪽으로 흘러 끝까지 보임 (2026-12-29 사용자 요청, kick.com 메인 카드 실측).
   초당 45px 일정한 속도 · 끝에서 멈춤 · 마우스를 빼면 바로 처음으로. 잘리지 않은 글자는 그대로. 모양은 styles.css .is-textflow */
(function () {
  if (!window.matchMedia || !Element.prototype.animate) return;
  var hover = window.matchMedia("(hover: hover)"), calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var CARD = ".card, .vod-card, .hl-tile, .catch-card";
  var TEXT = ".card__title, .vod-card__title, .card__channel > span, .hl-tile__title, .hl-tile .hl-line__name, .catch-card__title, .catch-card__name, .card__meta > span";
  var SPEED = 45, FADE = 16; /* 끝의 흐린 16 만큼 더 가서 마지막 글자까지 또렷하게 */
  var card = null, runs = [];

  function stop() {
    runs.forEach(function (r) {
      r.anim.cancel();
      while (r.run.firstChild) r.el.insertBefore(r.run.firstChild, r.run);
      r.run.remove();
      r.el.classList.remove("is-textflow");
    });
    runs = [];
    card = null;
  }

  function start(c) {
    card = c;
    var long = [].filter.call(c.querySelectorAll(TEXT), function (el) {
      return el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).whiteSpace === "nowrap";
    });
    long.forEach(function (el) {
      var run = document.createElement("span");
      run.className = "textflow__run";
      while (el.firstChild) run.appendChild(el.firstChild);
      el.appendChild(run);
      el.classList.add("is-textflow");
      var dist = run.offsetWidth - el.clientWidth + FADE;
      runs.push({ el: el, run: run, anim: run.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(" + -dist + "px)" }],
        { duration: dist / SPEED * 1000, easing: "linear", fill: "forwards" }) });
    });
  }

  document.addEventListener("mouseover", function (e) {
    var c = e.target.closest ? e.target.closest(CARD) : null;
    if (c === card) return;
    stop();
    if (c && hover.matches && !calm.matches) start(c);
  });
  document.documentElement.addEventListener("mouseleave", stop);
})();

/* ============================================================
   칭호 · 프로필 테두리 변경 (2026-12-30 사용자 요청, IA 기획서) — LNB 프로필 카드의 교환 버튼(data-title-swap)
   고르면 카드에 바로 미리 보이고, "적용"을 눌러야 저장(이 브라우저 funnation-title · funnation-ring). 취소 · × · 바깥 · Esc 는 원래대로.
   잠긴 테두리는 미리보기만. 칭호는 명예의 전당 등급 칭호만(사용자 요청), 획득일은 샘플 [서버 연동 전]
   ============================================================ */
(function () {
  var card = document.querySelector(".lnb .profile");
  var meTitle = document.querySelector(".me-pop__who small");
  if (!card && !meTitle) return;

  var EM = "assets/v2/hof/tg/em-";
  var TITLES = [
    /* 등급 칭호 — 명예의 전당 칭호 갤러리 순서 · XP 구간 그대로, 지금 등급(노블레스 2)까지 획득한 16개. 획득일은 샘플 */
    { id: "fn", name: "노블레스 2", desc: "5억 이상 ~ 7억 미만 XP", img: EM + "16.webp", got: "2026-12-20" },
    { id: "g15", name: "노블레스 3", desc: "3억 이상 ~ 5억 미만 XP", img: EM + "15.webp", got: "2026-08-22" },
    { id: "g14", name: "노블레스 4", desc: "1억 이상 ~ 3억 미만 XP", img: EM + "14.webp", got: "2026-04-11" },
    { id: "g13", name: "다이아 1", desc: "7,500만 이상 ~ 1억 미만 XP", img: EM + "13.webp", got: "2026-01-17" },
    { id: "g12", name: "다이아 2", desc: "6,000만 이상 ~ 7,500만 미만 XP", img: EM + "12.webp", got: "2025-11-02" },
    { id: "g10", name: "다이아 3", desc: "4,500만 이상 ~ 6,000만 미만 XP", img: EM + "10.webp", got: "2025-08-30" },
    { id: "g11", name: "다이아 4", desc: "3,000만 이상 ~ 4,500만 미만 XP", img: EM + "11.webp", got: "2025-06-14" },
    { id: "g09", name: "다이아 5", desc: "1,500만 이상 ~ 3,000만 미만 XP", img: EM + "09.webp", got: "2025-04-05" },
    { id: "g08", name: "골드 1", desc: "900만 이상 ~ 1,500만 미만 XP", img: EM + "08.webp", got: "2025-02-08" },
    { id: "g07", name: "골드 2", desc: "700만 이상 ~ 900만 미만 XP", img: EM + "07.webp", got: "2024-12-21" },
    { id: "g06", name: "골드 3", desc: "500만 이상 ~ 700만 미만 XP", img: EM + "06.webp", got: "2024-11-09" },
    { id: "g05", name: "실버 1", desc: "300만 이상 ~ 500만 미만 XP", img: EM + "05.webp", got: "2024-10-03" },
    { id: "g04", name: "실버 2", desc: "200만 이상 ~ 300만 미만 XP", img: EM + "04.webp", got: "2024-09-01" },
    { id: "g03", name: "실버 3", desc: "100만 이상 ~ 200만 미만 XP", img: EM + "03.webp", got: "2024-08-10" },
    { id: "g02", name: "브론즈", desc: "10만 이상 ~ 100만 미만 XP", img: EM + "02.webp", got: "2024-07-20" },
    { id: "g01", name: "아이언", desc: "0 이상 ~ 10만 미만 XP", img: EM + "01.webp", got: "2024-07-01" }
  ];
  var RINGS = [
    ["def", "기본", "골드 링 (기본값)"], ["iron", "아이언", "단색 링"], ["ny27", "새해 카운트다운", "2027 새해 이벤트"],
    ["flame", "플레임", "타오르는 불꽃 링"], ["galaxy", "갤럭시", "혜성 궤도 링"],
    ["prime", "프라임", "보랏빛 오라", "프라임 달성 시 해금"], ["dia", "다이아", "크리스탈 링", "다이아 달성 시 해금"], ["season", "시즌 한정", "골드 쉬머 링", "2026 시즌 한정 달성 시 해금"],
    ["aw-gold", "어워드 골드", "2026 어워드 1위", "2026 펀네이션 어워즈 1위 보상"], ["aw-silver", "어워드 실버", "2026 어워드 2위", "2026 펀네이션 어워즈 2위 보상"],
    ["aw-bronze", "어워드 브론즈", "2026 어워드 3위", "2026 펀네이션 어워즈 3위 보상"], ["aw-nickel", "어워드 기본", "2026 어워드 순위권", "2026 펀네이션 어워즈 순위권 보상"]
  ];
  var LOCK = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

  function titleOf(id) { return TITLES.filter(function (x) { return x.id === id; })[0]; }
  function ringOf(id) { return RINGS.filter(function (r) { return r[0] === id; })[0]; }
  function read(key, def, ok) { try { var v = localStorage.getItem(key); return v && ok(v) ? v : def; } catch (e) { return def; } }
  function write(key, v) { try { localStorage.setItem(key, v); } catch (e) {} }
  var cur = {
    title: read("funnation-title", "fn", titleOf),
    show: read("funnation-title-show", "on", function (v) { return v === "on" || v === "off"; }) !== "off",
    ring: read("funnation-ring", "def", function (v) { var r = ringOf(v); return r && !r[3]; })
  };

  /* 화면에 입히기 — LNB 카드의 사진 테두리 · 칭호, GNB 내 정보 메뉴의 칭호 */
  function paint(s) {
    var x = titleOf(s.title), r = s.ring, none = !s.show; /* 칭호 표시를 끄면 칭호 줄을 숨김 */
    if (meTitle) { meTitle.textContent = none ? "" : x.name; meTitle.hidden = none; }
    if (!card) return;
    card.querySelector(".profile__pic").setAttribute("data-ring", r);
    card.querySelector(".profile__title").innerHTML = none ? "" : '<img src="' + x.img + '" height="20" alt=""' + ">" + x.name;
  }
  paint(cur);

  var btn = card && card.querySelector("[data-title-swap]");
  if (!btn) return;
  var photo = card.querySelector(".profile__pic img").getAttribute("src");
  var mobile = matchMedia("(max-width: 767px)");
  var pop = document.createElement("div");
  pop.className = "tpick";
  pop.hidden = true;
  pop.innerHTML = '<div class="tpick__panel" role="dialog" aria-modal="true" aria-label="칭호 · 프로필 테두리 변경" tabindex="-1"></div>';
  document.body.appendChild(pop);
  var panel = pop.firstChild;
  var ui, pick, toastTimer;

  function toast(text, info) {
    var el = document.querySelector(".st-toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "st-toast";
      el.setAttribute("role", "status");
      el.innerHTML = '<img src="assets/v2/settings/toast-check-18.svg" width="18" height="18" alt=""><span data-toast-text></span>';
      document.body.appendChild(el);
    }
    var icon = el.querySelector("img");
    if (icon) icon.style.display = info ? "none" : ""; /* 완료 체크는 저장했을 때만 */
    (el.querySelector("[data-toast-text]") || el).textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3000);
  }
  function on(v) { return v ? " is-on" : ""; }
  function row(x) {
    var sel = x.id === pick.title;
    return '<button type="button" class="tpick__row' + on(sel) + '" data-tp="title:' + x.id + '" aria-pressed="' + sel + '">' +
      '<span class="tpick__em">' + '<img src="' + x.img + '" alt=""' + ">" + "</span>" +
      '<span class="tpick__txt"><b>' + x.name + "</b>" + (x.id === cur.title && cur.show ? "<em>사용 중</em>" : "") + "<small>" + x.desc + "</small></span>" +
      '<span class="tpick__pill">' + (sel ? "선택됨" : "선택") + "</span></button>";
  }
  function tabs(list, key, val, cls) {
    return '<div class="' + cls + '">' + list.map(function (c) {
      return '<button type="button" class="' + (c[0] === val ? "is-on" : "") + '" aria-pressed="' + (c[0] === val) + '" data-tp="' + key + ":" + c[0] + '">' + c[1] + "</button>";
    }).join("") + "</div>";
  }
  function render(focusKey) {
    var old = panel.querySelector(".tpick__list"), y = old && focusKey && /^(title:|ring:|show)/.test(focusKey) ? old.scrollTop : 0;
    var html = '<span class="tpick__grip"></span><div class="tpick__head"><h2>칭호 · 프로필 테두리 변경</h2>' +
      '<button type="button" class="tpick__x" data-tp="close" aria-label="닫기"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      tabs([["title", "칭호"], ["ring", "프로필 테두리"]], "main", ui.main, "tpick__tabs");
    if (ui.main === "title") {
      var list = TITLES.slice();
      list.sort(ui.sort === "name" ? function (a, b) { return a.name.localeCompare(b.name, "ko", { numeric: true }); } : function (a, b) { return b.got.localeCompare(a.got); });
      html += '<button type="button" class="tpick__show" role="switch" aria-checked="' + pick.show + '" data-tp="show"><span><b>칭호 표시</b><small>' +
        (pick.show ? "닉네임과 함께 칭호를 보여줘요" : "칭호를 숨기고 닉네임만 보여줘요") + '</small></span><i aria-hidden="true"></i></button>' +
        '<div class="tpick__titles"' + (pick.show ? "" : " inert") + '><div class="tpick__sort"><span>획득한 칭호 ' + list.length + "개</span>" + tabs([["date", "획득일순"], ["name", "이름순"]], "sort", ui.sort, "") + "</div>" +
        '<div class="tpick__list">' + list.map(row).join("") + "</div></div>";
    } else {
      html += '<div class="tpick__list tpick__rings">' + RINGS.map(function (r) {
        var sel = r[0] === pick.ring;
        return '<button type="button" class="tpick__ring' + on(sel) + (r[3] ? " is-lock" : "") + '" data-tp="ring:' + r[0] + '" aria-pressed="' + sel + '">' +
          '<span class="profile__pic" data-ring="' + r[0] + '"><img src="' + photo + '" alt=""></span><b>' + r[1] + "</b><small>" + (r[3] ? LOCK + "미획득" : r[2]) + "</small></button>";
      }).join("") + "</div>";
    }
    panel.innerHTML = html + '<div class="tpick__foot"><button type="button" data-tp="close">취소</button><button type="button" class="is-primary" data-tp="apply">적용</button></div>';
    if (y) panel.querySelector(".tpick__list").scrollTop = y;
    var f = focusKey && panel.querySelector('[data-tp="' + focusKey + '"]');
    (f || panel).focus({ preventScroll: true });
  }
  function open() {
    ui = { main: "title", sort: "date" };
    pick = { title: cur.title, ring: cur.ring, show: cur.show };
    pop.hidden = false;
    render();
    if (!mobile.matches) {
      /* LNB 오른쪽 10, 카드 아래쪽 끝에 맞춤 — 화면 위아래 8 안으로 */
      var c = card.getBoundingClientRect(), l = document.getElementById("lnb").getBoundingClientRect(), h = panel.offsetHeight;
      pop.style.left = Math.round(Math.max(8, Math.min(l.right + 10, innerWidth - panel.offsetWidth - 8))) + "px";
      pop.style.top = Math.round(Math.max(8, Math.min(c.bottom - h, innerHeight - h - 8))) + "px";
    }
  }
  function close(keep) {
    if (pop.hidden) return;
    pop.hidden = true;
    if (!keep) paint(cur);
    btn.focus({ preventScroll: true });
  }

  btn.addEventListener("click", function () { if (pop.hidden) open(); else close(); });
  pop.addEventListener("click", function (e) {
    if (e.target === pop) { close(); return; }
    var b = e.target.closest("[data-tp]");
    if (!b) return;
    var key = b.getAttribute("data-tp"), k = key.split(":")[0], v = key.split(":")[1];
    if (k === "close") { close(); return; }
    if (k === "apply") {
      var lock = ringOf(pick.ring)[3];
      if (lock) { toast("아직 열리지 않은 테두리예요 · " + lock, true); return; }
      cur = pick;
      write("funnation-title", cur.title);
      write("funnation-title-show", cur.show ? "on" : "off");
      write("funnation-ring", cur.ring);
      close(true);
      toast("칭호 · 테두리를 저장했어요.");
      return;
    }
    if (k === "show") {
      pick.show = !pick.show;
      paint(pick);
    } else if (k === "title" || k === "ring") {
      pick[k] = v;
      paint(pick);
      if (k === "ring" && ringOf(v)[3]) toast("미리보기예요 · " + ringOf(v)[3], true);
    } else ui[k] = v;
    render(key);
  });
  /* 바깥을 누르면 닫힘 (다시 그리면 눌린 요소가 사라지므로 누르는 순간에 판단) */
  document.addEventListener("pointerdown", function (e) {
    if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) close();
  });
  document.addEventListener("keydown", function (e) {
    if (pop.hidden) return;
    if (e.key === "Escape") { e.stopPropagation(); close(); return; }
    if (e.key !== "Tab") return;
    var f = panel.querySelectorAll("button:not([inert] *)"), a = document.activeElement;
    if (e.shiftKey && (a === f[0] || a === panel)) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }, true);
  window.addEventListener("resize", function () { if (!mobile.matches) close(); });
  mobile.addEventListener("change", function () { pop.style.left = pop.style.top = ""; close(); });
})();
