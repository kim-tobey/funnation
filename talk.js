/* ============================================================
   채팅톡 (talk.html · 2026-11-23)
   - 왼쪽 목록: 1:1 메시지 · 알림(대화 요청 수락/거절 · 안내), 이름 검색
   - 오른쪽 대화방: 날짜 구분 · 말풍선 묶음 · 전송 실패(다시 보내기 · 삭제) · 입력 중 표시 · 더보기(방송국 · 알림 끄기 · 차단 · 나가기)
   - 모바일: 목록 → 대화방 전체 화면(#c=<아이디>, 뒤로 가기로 목록)
   - 서버 연동 전: 대화는 이 브라우저(localStorage funnation-talk)에 저장, 상대 답장은 데모로 자동 생성
   - talk.html?to=<아이디> 로 들어오면 그 사람 대화방을 엶 (없으면 새로 만듦)
   ============================================================ */
(function () {
  var root = document.getElementById("talk");
  if (!root) return;

  var KEY = "funnation-talk";
  var html = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var mobile = matchMedia("(max-width: 767px)");
  var MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;

  /* ---------- 아이콘 (선 아이콘, 펀네이션 홈과 같은 두께) ---------- */
  var IC = {
    back: '<path d="M15 6l-6 6 6 6"/>',
    more: '<circle cx="12" cy="5" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="19" r="1.5" fill="currentColor"/>',
    home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
    bellOff: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4M4 4l16 16"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    flag: '<path d="M5 21V4h12l-2 4 2 4H5"/>',
    out: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>',
    talk: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
    user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-1.5-3-5-3.5-5-1.2C7 8 9.5 8 12 8zM12 8c1.5-3 5-3.5 5-1.2C17 8 14.5 8 12 8z"/>',
    live: '<circle cx="12" cy="12" r="2"/><path d="M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };
  /* 알림 종류 — 이름 · 아이콘 (칩 순서) */
  var CATS = [["all", "전체"], ["donate", "후원", "gift"], ["talk", "채팅톡", "talk"], ["live", "방송", "live"], ["system", "시스템", "doc"]];
  function catOf(k) { for (var i = 1; i < CATS.length; i++) if (CATS[i][0] === k) return CATS[i]; return CATS[4]; }
  function ic(n, s) {
    s = s || 20;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + "</svg>";
  }

  /* ---------- 샘플 데이터 ---------- */
  /* ---------- 알림 샘플 (2026-12-14) — 실서비스 /donor/notifications 의 종류(후원 · 채팅톡 · 방송 · 시스템)대로 12개.
     cat: donate · talk · live · system / kind: req(대화 요청) · info / label: 말머리 / go: [주소, 버튼 글자] ---------- */
  function seedNotis(now) {
    var at = function (ms) { return now - ms; };
    var terms = Math.min(new Date(2026, 11, 8, 10, 0).getTime(), now - 6 * DAY);
    function n(id, cat, label, title, x, t, read, go) { return { id: id, cat: cat, kind: "info", label: label, title: title, x: x, t: t, read: read, go: go || null }; }
    return [
      n("l1", "live", "방송 시작", "펀상사님이 방송을 시작했어요", "퇴근전쟁 시즌1 9화 — 직급제 이벤트도 같이 열려요.\n지금 들어가면 처음부터 볼 수 있어요.", at(25 * MIN), false, ["fun-watch.html", "방송 보러 가기"]),
      { id: "r1", cat: "talk", kind: "req", from: { id: "coffee_fairy", n: "커피한잔요정", av: "assets/logout/avatar3.png", role: "user" }, x: "안녕하세요! 방송 같이 보는 사이 맞죠?", t: at(40 * MIN), read: false },
      n("d1", "donate", "영상 후원", "YM상사님이 내 영상 후원을 수락했어요", "보낸 영상이 방송에서 재생됐어요. 후원한 10,000원은 YM상사님에게 전달됐어요.", at(3 * HOUR), false, ["wallet.html", "후원 내역 보기"]),
      { id: "r2", cat: "talk", kind: "req", from: { id: "monday_blues", n: "월요병환자", av: "assets/logout/avatar4.png", role: "user" }, x: "랭킹 이벤트 질문이 있어요", t: at(6 * HOUR), read: false },
      n("d2", "donate", "충전", "펀캐시 50,000원을 충전했어요", "충전한 펀캐시는 바로 후원에 쓸 수 있어요. 결제 수단: 등록 카드(****-1234)", at(DAY + 2 * HOUR), true, ["wallet.html", "충전 내역 보기"]),
      n("l2", "live", "합방 일정", "새벽결재님이 합방 일정을 올렸어요", "금요일 저녁 8시, 펀상사 · 새벽결재 합방이 예정돼 있어요. 방송국 스케줄에서 자세히 볼 수 있어요.", at(DAY + 5 * HOUR), true, ["station.html", "방송국 스케줄 보기"]),
      n("d3", "donate", "미션 후원", "칼퇴희망님의 미션이 성공했어요", "내가 후원한 미션 '30분 안에 보스 잡기'가 성공했어요. 5,000원이 칼퇴희망님에게 전달됐어요.", at(2 * DAY), true, ["wallet.html", "후원 내역 보기"]),
      n("l3", "live", "다시보기", "야근요정하루님의 새 다시보기가 올라왔어요", "새벽 방송 '야근 끝나고 수다' 다시보기를 지금 볼 수 있어요.", at(3 * DAY), true, ["station.html", "다시보기 보러 가기"]),
      n("s1", "system", "약관 변경", "개인정보 제3자 제공 동의 개정 안내 (2026-12-08 시행)", "개인정보 제3자 제공 동의가 2.0 버전으로 바뀌어 2026년 12월 8일부터 시행돼요.\n주요 내용: 정보를 받는 곳을 크리에이터(방송 관리자 포함) · 소속 파트너로 정리했고, 해외 처리 위탁은 개인정보 처리방침으로 옮겼어요.\n시행일 이후 서비스를 계속 이용하면 바뀐 내용에 동의한 것으로 봐요.", terms, false, ["terms.html", "약관 전문 보기"]),
      n("s2", "system", "약관 변경", "서비스 이용약관 개정 안내 (2026-12-08 시행)", "서비스 이용약관이 2.0 버전으로 바뀌어 2026년 12월 8일부터 시행돼요.\n주요 내용: 라이브 방송에 맞춰 전면 개정 — 방송 등급(일반 · 성인), 성인 인증, 미성년자 이용 기준, 이용자 금지 행위, 콘텐츠 권리 · 신고 처리.", terms - MIN, false, ["terms.html", "약관 전문 보기"]),
      n("s3", "system", "약관 변경", "유료서비스 이용약관 개정 안내 (2026-12-08 시행)", "유료서비스 이용약관이 1.1 버전으로 바뀌어 2026년 12월 8일부터 시행돼요.\n주요 내용: 구독 서비스 조항 신설 — 자동 결제 시간, 결제일 전 해지, 결제 실패 시 유예 3일, 해지 · 환불 기준.", terms - 2 * MIN, false, ["terms.html", "약관 전문 보기"]),
      n("s4", "talk", "안내", "채팅톡이 열렸어요", "팔로우한 크리에이터와 1:1 로 이야기해 보세요. 채팅톡 받기 범위는 채팅톡 설정에서 바꿀 수 있어요.", at(8 * DAY), true)
    ];
  }

  function seed() {
    var now = Date.now();
    var ago = function (ms) { return now - ms; };
    function c(id, n, av, role, extra, msgs) {
      var o = { id: id, n: n, av: av, role: role, live: false, mute: false, blocked: false, unread: 0, msgs: msgs };
      for (var k in extra) o[k] = extra[k];
      return o;
    }
    function m(me, t, x, fail) { return { me: me, t: t, x: x, fail: !!fail }; }
    return {
      v: 1,
      convs: [
        c("funsangsa", "펀상사", "assets/v2/station/profile.jpg", "creator", { live: true, unread: 3 }, [
          m(false, ago(DAY + 3 * HOUR), "지난 방송 와주셔서 감사해요!"),
          m(true, ago(DAY + 3 * HOUR - 2 * MIN), "덕분에 퇴근길이 즐거웠어요 ㅎㅎ"),
          m(false, ago(32 * MIN), "오늘 9시에 퇴근전쟁 시즌1 9화 해요"),
          m(false, ago(31 * MIN), "직급제 이벤트도 같이 열어요 🎉"),
          m(false, ago(30 * MIN), "시간 되시면 놀러 오세요!")
        ]),
        c("ymss", "YM상사", "assets/watch/v4/avatar-ymss.jpg", "creator", { unread: 1 }, [
          m(true, ago(3 * HOUR), "어제 팀전 너무 재밌었어요"),
          m(false, ago(2 * HOUR), "다음 주 시즌7 8화도 기대해 주세요 ㅋㅋ")
        ]),
        c("saebyeokgyeoljae", "새벽결재", "assets/home/avatar/vtuber-blue.png", "creator", {}, [
          m(false, ago(5 * HOUR), "합방 일정 확인 부탁드려요"),
          m(true, ago(5 * HOUR - 4 * MIN), "네! 금요일 저녁 맞죠?"),
          m(false, ago(5 * HOUR - 6 * MIN), "맞아요 8시 시작이에요"),
          m(true, ago(5 * HOUR - 7 * MIN), "좋아요 그때 봐요!", true)
        ]),
        c("kaltoe_hope", "칼퇴희망", "assets/home/avatar/vtuber-green.png", "user", {}, [
          m(false, ago(DAY + 5 * HOUR), "아까 그 장면 클립 있으세요?"),
          m(true, ago(DAY + 4 * HOUR), "다시보기 1시간 12분쯤이에요")
        ]),
        c("tangbisil", "탕비실지킴이", "assets/home/avatar/pixel.png", "creator", { mute: true }, [
          m(false, ago(2 * DAY), "간식 후원 감사합니다 🍪")
        ]),
        c("haru_overtime", "야근요정하루", "assets/home/avatar/vtuber-purple.png", "creator", {}, [
          m(true, ago(3 * DAY), "새벽 방송 잘 봤어요"),
          m(false, ago(3 * DAY - HOUR), "늦게까지 함께해 주셔서 고마워요!")
        ]),
        c("copier_down", "복사기고장", "assets/home/avatar/bear.jpg", "user", {}, [
          m(false, ago(4 * DAY), "다음 시그니처 뭐 할지 투표했어요?")
        ]),
        c("suseup_queen", "수습의여왕", "assets/home/avatar/chim.png", "creator", {}, [
          m(false, ago(5 * DAY), "방송국 게시판에 공지 올렸어요")
        ]),
        c("newbie_talk", "신입은말해요", "assets/logout/avatar1.png", "user", {}, [
          m(true, ago(7 * DAY), "처음 왔는데 분위기 좋네요"),
          m(false, ago(7 * DAY - 10 * MIN), "환영해요! 자주 놀러 오세요")
        ])
      ],
      notis: seedNotis(now)
    };
  }

  var S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || S.v !== 1 || !S.convs) S = seed();
  /* 알림 샘플을 종류 · 제목이 있는 새 모양으로 (2026-12-14). 대화 목록은 그대로 둠 */
  /* nv 3 (2026-12-31 사용자 요청): 다 읽어 숫자가 사라진 브라우저에 샘플 안 읽음(대화 4 + 알림 7)을 한 번 되살림 — 주고받은 대화는 그대로 */
  if (S.nv !== 3) {
    S.notis = seedNotis(Date.now());
    S.convs.forEach(function (c) { if (c.id === "funsangsa") c.unread = 3; else if (c.id === "ymss") c.unread = 1; });
    S.nv = 3;
    save();
  } /* save 가 talk:change 를 보내 메뉴 숫자도 바로 맞춤 */
  /* 차단은 방송인 팝오버와 같은 목록(app.js FunBlock)을 따름 */
  if (window.FunBlock) S.convs.forEach(function (c) { c.blocked = FunBlock.has(c.n); });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} document.dispatchEvent(new Event("talk:change")); }

  var ui = { tab: "all", q: "", open: null, menu: false, typing: {}, nf: "all", only: false, sel: null, picking: false, picked: {}, nmenu: false };
  /* 채팅톡 설정 (2026-11-25, dev.funnation.co.kr/donor/messages 와 같은 항목) — 받기: all · follow · none, 정보 비공개 */
  if (!S.set) S.set = { recv: "all", priv: false };

  /* ---------- 시간 표시 ---------- */
  function hm(t) {
    var d = new Date(t), h = d.getHours(), mm = d.getMinutes();
    return (h < 12 ? "오전 " : "오후 ") + ((h % 12) || 12) + ":" + (mm < 10 ? "0" : "") + mm;
  }
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); }
  function dayLabel(t) {
    var d = new Date(t), today = new Date();
    if (dayKey(t) === dayKey(today)) return "오늘";
    if (dayKey(t) === dayKey(today - DAY)) return "어제";
    var w = "일월화수목금토"[d.getDay()];
    return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + w + "요일";
  }
  function ago(t) {
    var g = Date.now() - t;
    if (g < MIN) return "방금";
    if (g < HOUR) return Math.floor(g / MIN) + "분 전";
    if (dayKey(t) === dayKey(Date.now())) return Math.floor(g / HOUR) + "시간 전";
    if (dayKey(t) === dayKey(Date.now() - DAY)) return "어제";
    if (g < 7 * DAY) return Math.max(2, Math.floor(g / DAY)) + "일 전";
    var d = new Date(t);
    return (d.getMonth() + 1) + "월 " + d.getDate() + "일";
  }

  /* ---------- 공통 ---------- */
  function conv(id) { for (var i = 0; i < S.convs.length; i++) if (S.convs[i].id === id) return S.convs[i]; return null; }
  function last(c) { return c.msgs[c.msgs.length - 1]; }
  function sorted() { return S.convs.slice().sort(function (a, b) { return (last(b) ? last(b).t : 0) - (last(a) ? last(a).t : 0); }); }
  function loggedIn() { return html.getAttribute("data-auth") !== "out"; }
  function avHTML(c, cls) {
    return '<span class="talk-av' + (c.live ? " is-live" : "") + (cls ? " " + cls : "") + '"><img src="' + esc(c.av) + '" alt="" loading="lazy" decoding="async"></span>';
  }

  var toastEl, toastTimer;
  function toast(text) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "talk-toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
    toastEl.textContent = text;
    toastEl.classList.toggle("is-room", root.classList.contains("is-room-open"));
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 3000);
  }

  function confirmBox(title, text, okLabel, danger, onOk) {
    var wrap = document.createElement("div");
    wrap.className = "talk-modal";
    wrap.innerHTML = '<div class="talk-modal__box" role="alertdialog" aria-modal="true" aria-labelledby="talk-mt"><h2 id="talk-mt">' + esc(title) + "</h2><p>" + esc(text) + '</p><div class="talk-modal__acts"><button class="talk-btn talk-btn--sec" type="button" data-x>취소</button><button class="talk-btn ' + (danger ? "talk-btn--danger" : "talk-btn--pri") + '" type="button" data-ok>' + esc(okLabel) + "</button></div></div>";
    document.body.appendChild(wrap);
    var close = function () { wrap.remove(); document.removeEventListener("keydown", onKey); };
    var onKey = function (e) { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    wrap.addEventListener("click", function (e) {
      if (e.target === wrap || e.target.closest("[data-x]")) close();
      else if (e.target.closest("[data-ok]")) { close(); onOk(); }
    });
    $("[data-ok]", wrap).focus();
  }

  /* ---------- 목록 ---------- */
  var rowsEl = $("[data-talk-rows]", root), roomEl = $("[data-talk-room]", root), tabsEl = $(".talk-tabs");
  var nheadEl = $("[data-noti-head]", root), pickbarEl = $("[data-pickbar]", root), nmenuEl = $("[data-noti-menu]", root);

  function renderCounts() {
    var n = 0;
    S.convs.forEach(function (c) { if (!c.mute && !c.blocked) n += c.unread; });
    var u = $("[data-talk-unread]"); u.hidden = !n || !loggedIn(); u.textContent = n > 99 ? "99+" : n;
    var r = S.notis.filter(function (x) { return !x.read; }).length;
    var v = $("[data-talk-noti-n]"); v.hidden = !r || !loggedIn(); v.textContent = r;
  }

  function renderList() {
    renderCounts();
    tabsEl.setAttribute("data-tab", ui.tab);
    [].forEach.call(tabsEl.querySelectorAll("[data-talk-tab]"), function (b) {
      var on = b.getAttribute("data-talk-tab") === ui.tab;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.classList.toggle("subnav__tab--active", on);
    });
    $("[data-talk-search]", root).hidden = ui.tab === "noti" || !loggedIn();
    nheadEl.hidden = ui.tab !== "noti" || !loggedIn();
    pickbarEl.hidden = ui.tab !== "noti" || !ui.picking || !loggedIn();
    root.classList.toggle("is-noti", ui.tab === "noti");

    if (!loggedIn()) {
      rowsEl.innerHTML = '<li class="talk-empty">' + ic("talk", 48) + "로그인하고 채팅톡을 시작해 보세요<small>팔로우한 크리에이터와 1:1 로 이야기할 수 있어요</small><a class=\"talk-btn talk-btn--pri\" href=\"#login\">로그인</a></li>";
      return;
    }
    if (ui.tab === "noti") { renderNotis(); return; }
    var q = ui.q.trim().toLowerCase();
    var list = sorted().filter(function (c) { return (!q || c.n.toLowerCase().indexOf(q) >= 0) && (ui.tab !== "unread" || c.unread > 0); });
    if (!list.length) {
      rowsEl.innerHTML = '<li class="talk-empty">' + (ui.tab === "unread" && !q ? ic("talk", 48) + "안 읽은 대화가 없어요" : q ? '<img src="assets/v2/creator/search-empty.svg" width="48" height="48" alt="">검색결과가 없어요' : ic("talk", 48) + "아직 대화가 없어요<small>방송국의 TALK 버튼으로 대화를 시작해 보세요</small>") + "</li>";
      return;
    }
    rowsEl.innerHTML = list.map(function (c) {
      var l = last(c), un = c.unread > 0;
      var prev = l ? (l.me ? "나: " : "") + l.x : "대화를 시작해 보세요";
      if (c.blocked) prev = "차단한 사용자예요";
      return '<li><button class="talk-row' + (un ? " is-unread" : "") + '" type="button" data-open="' + esc(c.id) + '"' + (ui.open === c.id ? ' aria-current="true"' : "") + ">" + avHTML(c) +
        '<span class="talk-row__body"><span class="talk-row__top"><span class="talk-row__name">' + esc(c.n) + "</span>" + (c.live ? '<span class="talk-live">LIVE</span>' : "") + (c.mute ? '<span class="talk-row__mute" title="알림 꺼짐">' + ic("bellOff", 14) + "</span>" : "") +
        '<span class="talk-row__time">' + (l ? ago(l.t) : "") + '</span></span><span class="talk-row__bottom"><span class="talk-row__preview">' + esc(prev) + "</span>" +
        (l && l.fail ? '<span class="talk-row__fail">전송 실패</span>' : un ? '<span class="talk-row__badge" aria-label="안 읽은 메시지 ' + c.unread + '개">' + (c.unread > 99 ? "99+" : c.unread) + "</span>" : "") +
        "</span></span></button></li>";
    }).join("");
  }


  /* ---------- 알림 (2026-12-14 — 실서비스 /donor/notifications 내용을 채팅톡 틀로) ---------- */
  function noti(id) { for (var i = 0; i < S.notis.length; i++) if (S.notis[i].id === id) return S.notis[i]; return null; }
  function nTitle(x) { return x.kind === "req" ? x.from.n + "님이 대화를 요청했어요" : x.title; }
  function nLabel(x) { return x.kind === "req" ? "대화 요청" : x.label; }
  function nDay(t) {
    var d = new Date(t);
    if (dayKey(t) === dayKey(Date.now())) return "오늘";
    if (dayKey(t) === dayKey(Date.now() - DAY)) return "어제";
    return d.getFullYear() + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "." + ("0" + d.getDate()).slice(-2);
  }
  function nIcon(x, s) {
    if (x.kind === "req") return avHTML(x.from, "talk-nicon");
    var c = catOf(x.cat);
    return '<span class="talk-nicon talk-nicon--' + c[0] + '">' + ic(c[2], s || 20) + "</span>";
  }
  function nFiltered() {
    return S.notis.slice().sort(function (a, b) { return b.t - a.t; }).filter(function (x) {
      return (ui.nf === "all" || x.cat === ui.nf) && (!ui.only || !x.read);
    });
  }
  function renderNotis() {
    /* 종류 칩 — 안 읽은 알림이 있는 종류엔 빨간 점 */
    $("[data-noti-chips]", root).innerHTML = CATS.map(function (c) {
      var un = c[0] !== "all" && S.notis.some(function (x) { return x.cat === c[0] && !x.read; });
      return '<button class="talk-chip' + (ui.nf === c[0] ? " is-on" : "") + '" type="button" aria-pressed="' + (ui.nf === c[0]) + '" data-nf="' + c[0] + '">' + c[1] + (un ? '<i class="talk-chip__dot" aria-label="안 읽은 알림 있음"></i>' : "") + "</button>";
    }).join("");
    $("[data-noti-only]", root).checked = ui.only;
    nmenuEl.hidden = !ui.nmenu;
    $("[data-noti-more]", root).setAttribute("aria-expanded", ui.nmenu ? "true" : "false");

    var list = nFiltered();
    if (!list.length) {
      rowsEl.innerHTML = '<li class="talk-empty">' + ic("bell", 48) + (ui.only ? "안 읽은 알림이 없어요" : ui.nf !== "all" ? "이 종류의 알림이 없어요" : "새 알림이 없어요") + "</li>";
    } else {
      var prev = "", out = "";
      list.forEach(function (x) {
        var d = nDay(x.t);
        if (d !== prev) { out += '<li class="talk-ndate">' + d + "</li>"; prev = d; }
        var picked = !!ui.picked[x.id];
        out += '<li class="talk-nrow' + (x.read ? "" : " is-unread") + (picked ? " is-picked" : "") + '">' +
          '<button class="talk-nrow__main" type="button" data-noti="' + esc(x.id) + '"' + (ui.sel === x.id && !ui.picking ? ' aria-current="true"' : "") + (ui.picking ? ' aria-pressed="' + picked + '"' : "") + ">" +
          (ui.picking ? '<span class="talk-check" aria-hidden="true">' + ic("check", 14) + "</span>" : nIcon(x)) +
          '<span class="talk-nrow__body"><span class="talk-nrow__top"><span class="talk-nlabel">' + esc(nLabel(x)) + '</span><span class="talk-nrow__time">' + ago(x.t) + "</span></span>" +
          '<span class="talk-nrow__title">' + esc(nTitle(x)) + '</span><span class="talk-nrow__text">' + esc(x.kind === "req" ? "“" + x.x + "”" : x.x.replace(/\n/g, " ")) + "</span></span>" +
          (x.read ? "" : '<i class="talk-ndot" aria-label="안 읽음"></i>') + "</button>" +
          (ui.picking ? "" : '<button class="talk-nrow__del" type="button" aria-label="알림 삭제" data-noti-del="' + esc(x.id) + '">' + ic("x", 16) + "</button>") +
          (x.kind === "req" && !ui.picking ? '<div class="talk-noti__acts"><button class="talk-btn talk-btn--pri talk-btn--sm" type="button" data-req-ok="' + x.id + '">수락</button><button class="talk-btn talk-btn--sec talk-btn--sm" type="button" data-req-no="' + x.id + '">거절</button></div>' : "") +
          "</li>";
      });
      rowsEl.innerHTML = out;
    }
    if (ui.picking) {
      var n = Object.keys(ui.picked).length, all = list.length && list.every(function (x) { return ui.picked[x.id]; });
      pickbarEl.innerHTML = '<span class="talk-pickbar__n"><b>' + n + "</b>개 선택</span>" +
        '<button type="button" data-pick="all">' + (all ? "선택 해제" : "전체 선택") + "</button>" +
        '<button type="button" data-pick="read"' + (n ? "" : " disabled") + ">읽음</button>" +
        '<button type="button" class="is-danger" data-pick="del"' + (n ? "" : " disabled") + ">삭제</button>" +
        '<button type="button" data-pick="cancel">취소</button>';
    }
  }

  /* 오른쪽 — 알림 상세 (없으면 안내 + 공지사항 바로가기) */
  function renderNotiDetail() {
    var x = ui.sel && noti(ui.sel);
    root.classList.toggle("is-room-open", !!x);
    roomEl.removeAttribute("data-id");
    if (!x || !loggedIn()) {
      roomEl.innerHTML = '<div class="talk-empty">' + ic("bell", 48) + "알림을 선택하면 내용이 여기에 표시돼요" +
        '<a class="talk-nlink" href="https://help.funnation.co.kr/notices/" target="_blank" rel="noopener">공지사항 바로가기' + ic("ext", 14) + "</a></div>";
      return;
    }
    var c = catOf(x.cat), d = new Date(x.t);
    var when = d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + hm(x.t);
    var body = x.kind === "req"
      ? '<div class="talk-nd__who">' + avHTML(x.from) + '<span><b>' + esc(x.from.n) + "</b><small>@" + esc(x.from.id) + '</small></span></div><p class="talk-nd__quote">“' + esc(x.x) + '”</p><p class="talk-nd__text">수락하면 1:1 메시지로 옮겨지고 바로 대화를 시작할 수 있어요. 거절하면 상대에게 알리지 않고 요청만 지워져요.</p>' +
        '<div class="talk-nd__acts"><button class="talk-btn talk-btn--pri" type="button" data-req-ok="' + x.id + '">수락</button><button class="talk-btn talk-btn--sec" type="button" data-req-no="' + x.id + '">거절</button></div>'
      : x.x.split("\n").map(function (p) { return '<p class="talk-nd__text">' + esc(p) + "</p>"; }).join("") +
        (x.go ? '<div class="talk-nd__acts"><a class="talk-btn talk-btn--pri" href="' + esc(x.go[0]) + '">' + esc(x.go[1]) + ic("arrow", 16) + "</a></div>" : "");
    roomEl.innerHTML = '<header class="talk-room__head"><button class="talk-ib talk-room__back" type="button" aria-label="알림 목록으로" data-nback>' + ic("back", 24) + "</button>" +
      '<span class="talk-nd__cat">' + nIcon(x, 18) + "<b>" + (x.kind === "req" ? "채팅톡" : c[1]) + '</b></span><button class="talk-ib" type="button" aria-label="이 알림 삭제" title="삭제" data-nd-del>' + ic("trash", 20) + "</button></header>" +
      '<div class="talk-nd"><div class="talk-nd__in"><p class="talk-nd__meta"><span class="talk-nlabel">' + esc(nLabel(x)) + "</span>" + when + '</p><h2 class="talk-nd__title">' + esc(nTitle(x)) + "</h2>" + body + "</div></div>";
  }

  function openNoti(id) {
    var x = noti(id);
    if (!x) return;
    ui.sel = id;
    if (!x.read) { x.read = true; save(); }
    if (location.hash !== "#n=" + id) {
      var push = mobile.matches && location.hash.indexOf("#n=") !== 0;
      history[push ? "pushState" : "replaceState"](null, "", "#n=" + id);
      if (push) ui.pushed = true;
    }
    renderList(); renderRoom();
  }
  function closeNoti() { ui.sel = null; renderList(); renderRoom(); }
  function delNotis(ids, msg) {
    S.notis = S.notis.filter(function (x) { return ids.indexOf(x.id) < 0; });
    if (ui.sel && ids.indexOf(ui.sel) >= 0) { ui.sel = null; if (location.hash.indexOf("#n=") === 0) history.replaceState(null, "", location.pathname + location.search); }
    ids.forEach(function (id) { delete ui.picked[id]; });
    save(); renderList(); renderRoom();
    toast(msg || "알림을 삭제했어요");
  }
  function endPick() { ui.picking = false; ui.picked = {}; renderList(); }

  /* ---------- 대화방 ---------- */
  function renderRoom(keepScroll) {
    if (ui.tab === "noti") { renderNotiDetail(); return; }
    var c = ui.open && conv(ui.open);
    root.classList.toggle("is-room-open", !!c);
    if (!c || !loggedIn()) {
      roomEl.innerHTML = '<div class="talk-empty">' + ic("talk", 48) + "대화를 선택하면 채팅이 여기에 표시돼요</div>";
      return;
    }
    var msgsEl = $("[data-talk-msgs]", roomEl);
    var prevTop = msgsEl ? msgsEl.scrollTop : 0;
    var atBottom = !msgsEl || msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 40;
    var draft = $("textarea", roomEl) ? $("textarea", roomEl).value : "";
    var sameRoom = roomEl.getAttribute("data-id") === c.id;

    var head = '<header class="talk-room__head"><button class="talk-ib talk-room__back" type="button" aria-label="대화 목록으로" data-back>' + ic("back", 24) + "</button>" +
      (c.role === "creator" ? '<a class="talk-room__who" href="station.html" title="방송국 가기">' : '<div class="talk-room__who">') + avHTML(c) +
      '<span class="talk-room__name"><b><span>' + esc(c.n) + "</span>" + (c.live ? '<span class="talk-live">LIVE</span>' : "") + "</b><small>" + (c.role === "creator" ? (c.live ? "지금 방송 중" : "크리에이터") : "@" + esc(c.id)) + (c.mute ? " · 알림 꺼짐" : "") + "</small></span>" +
      (c.role === "creator" ? "</a>" : "</div>") +
      '<button class="talk-ib" type="button" aria-label="더보기" aria-haspopup="menu" aria-expanded="' + ui.menu + '" data-more>' + ic("more", 22) + "</button>" +
      (ui.menu ? '<div class="talk-menu" role="menu">' +
        (c.role === "creator" ? '<a role="menuitem" href="station.html">' + ic("home", 18) + "방송국 가기</a>" : "") +
        '<button role="menuitem" type="button" data-mute>' + ic(c.mute ? "bell" : "bellOff", 18) + (c.mute ? "알림 켜기" : "알림 끄기") + "</button>" +
        '<button role="menuitem" type="button" data-block>' + ic("ban", 18) + (c.blocked ? "차단 풀기" : "차단하기") + "</button>" +
        '<button role="menuitem" type="button" data-report>' + ic("flag", 18) + "신고하기</button>" +
        '<button role="menuitem" type="button" class="is-danger" data-leave>' + ic("out", 18) + "대화방 나가기</button></div>" : "") +
      "</header>";

    var body = "", prevDay = "", prevSender = null, prevT = 0;
    c.msgs.forEach(function (m, i) {
      var dk = dayKey(m.t);
      if (dk !== prevDay) { body += '<div class="talk-date">' + dayLabel(m.t) + "</div>"; prevDay = dk; prevSender = null; }
      var next = c.msgs[i + 1];
      var newGroup = prevSender !== m.me || m.t - prevT > 3 * MIN;
      var endGroup = !next || next.me !== m.me || next.t - m.t > 3 * MIN || dayKey(next.t) !== dk || m.fail;
      body += '<div class="talk-msg' + (m.me ? " talk-msg--me" : "") + (newGroup ? " is-new-group" : "") + (m.fail ? " is-fail" : "") + '">' +
        (m.me ? "" : '<span class="talk-msg__av' + (newGroup ? "" : " is-blank") + '"><img src="' + esc(c.av) + '" alt=""></span>') +
        '<div class="talk-msg__col"><div class="talk-bubble">' + esc(m.x) + "</div>" +
        (m.fail ? '<div class="talk-msg__meta"><span class="is-fail">전송 실패</span><button type="button" data-retry="' + i + '">다시 보내기</button><button type="button" data-del="' + i + '">삭제</button></div>'
          : endGroup ? '<div class="talk-msg__meta">' + hm(m.t) + "</div>" : "") +
        "</div></div>";
      prevSender = m.me; prevT = m.t;
    });
    if (ui.typing[c.id]) body += '<div class="talk-msg is-new-group"><span class="talk-msg__av"><img src="' + esc(c.av) + '" alt=""></span><div class="talk-msg__col"><div class="talk-bubble talk-typing" aria-label="' + esc(c.n) + '님이 입력 중"><i></i><i></i><i></i></div></div></div>';
    if (c.blocked) body += '<p class="talk-sys">차단한 사용자예요. 차단을 풀면 다시 이야기할 수 있어요.</p>';

    var input = '<form class="talk-input" data-form><textarea rows="1" maxlength="500" placeholder="' + (c.blocked ? "차단한 사용자에게는 보낼 수 없어요" : "메시지를 입력하세요") + '" aria-label="메시지 입력"' + (c.blocked ? " disabled" : "") + "></textarea>" +
      '<button class="talk-send" type="submit" disabled>전송</button></form>';

    roomEl.setAttribute("data-id", c.id);
    roomEl.innerHTML = head + '<div class="talk-msgs" data-talk-msgs role="log" aria-live="polite">' + body + "</div>" + input;
    var ta = $("textarea", roomEl);
    if (sameRoom && draft) { ta.value = draft; fit(ta); }
    $(".talk-send", roomEl).disabled = !ta.value.trim() || c.blocked;
    msgsEl = $("[data-talk-msgs]", roomEl);
    if (keepScroll && sameRoom && !atBottom) msgsEl.scrollTop = prevTop;
    else msgsEl.scrollTop = msgsEl.scrollHeight;
    return ta;
  }

  function fit(ta) { ta.style.height = "auto"; ta.style.height = Math.min(120, ta.scrollHeight + 2) + "px"; }

  function open(id, focus) {
    var c = conv(id);
    if (!c) return;
    ui.open = id; ui.menu = false;
    if (c.unread) { c.unread = 0; save(); }
    if (location.hash !== "#c=" + id) {
      var push = mobile.matches && location.hash.indexOf("#c=") !== 0;
      history[push ? "pushState" : "replaceState"](null, "", "#c=" + id);
      if (push) ui.pushed = true;
    }
    renderList();
    var ta = renderRoom();
    if (focus !== false && ta && !mobile.matches) ta.focus();
  }
  function closeRoom() {
    ui.open = null; ui.menu = false;
    renderList(); renderRoom();
  }

  /* ---------- 보내기 · 데모 답장 ---------- */
  var REPLIES = ["좋아요! 😊", "확인했어요, 고마워요", "방송에서 또 봬요!", "ㅋㅋㅋ 맞아요", "네네 그렇게 할게요", "오 좋은 생각이에요"];
  function send(c, text) {
    var failNow = /실패/.test(text); // 데모: "실패"가 들어가면 전송 실패 상태를 보여 줌
    c.msgs.push({ me: true, t: Date.now(), x: text, fail: failNow });
    save();
    renderList(); renderRoom();
    if (failNow || c.blocked) return;
    reply(c);
  }
  function reply(c) {
    clearTimeout(ui.typing[c.id + "_t"]);
    setTimeout(function () {
      ui.typing[c.id] = true;
      if (ui.open === c.id) renderRoom(true);
      ui.typing[c.id + "_t"] = setTimeout(function () {
        ui.typing[c.id] = false;
        c.msgs.push({ me: false, t: Date.now(), x: REPLIES[Math.floor(Math.random() * REPLIES.length)], fail: false });
        if (ui.open !== c.id) c.unread++;
        save();
        renderList();
        if (ui.open === c.id) renderRoom(true);
      }, 1400);
    }, 600);
  }

  /* ---------- 이벤트 ---------- */
  tabsEl.addEventListener("click", function (e) {
    var b = e.target.closest("[data-talk-tab]");
    if (!b) return;
    var was = ui.tab;
    ui.tab = b.getAttribute("data-talk-tab");
    if (was !== ui.tab) {
      ui.nmenu = false; ui.picking = false; ui.picked = {};
      if (ui.tab !== "noti") ui.sel = null;
      /* 탭이 바뀌면 열린 대화방 / 알림은 닫고 주소도 비움 */
      if (/^#[cn]=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
      if (ui.tab === "noti") ui.open = null;
    }
    renderList(); renderRoom();
  });
  $("[data-talk-q]", root).addEventListener("input", function (e) { ui.q = e.target.value; renderList(); });

  /* 채팅톡 설정 — 채팅톡 받기(모두 · 팔로우 관계만 · 받지 않음) · 정보 비공개. 바꾸면 바로 저장 + 토스트 (서버 연동 전, 이 브라우저) */
  var RECV = [
    ["all", "모두", ""],
    ["follow", "팔로우 관계만", "내가 팔로우한 방송국의 주인과 내 방송국을 팔로우한 사람만"],
    ["none", "받지 않음", "내가 먼저 보낸 대화의 답장은 받아요"]
  ];
  function openSettings() {
    var wrap = document.createElement("div");
    wrap.className = "talk-modal";
    wrap.innerHTML = '<div class="talk-modal__box talk-set" role="dialog" aria-modal="true" aria-labelledby="talk-set-t">' +
      '<div class="talk-set__head"><h2 id="talk-set-t">채팅톡 설정</h2><button class="talk-ib" type="button" aria-label="닫기" data-x><img src="assets/watch/close-sm.svg" width="24" height="24" alt=""></button></div>' +
      '<p class="talk-set__label" id="talk-set-recv">채팅톡 받기</p><div class="talk-set__opts" role="radiogroup" aria-labelledby="talk-set-recv">' +
      RECV.map(function (r) {
        return '<label class="talk-set__opt"><input type="radio" name="talk-recv" value="' + r[0] + '"' + (S.set.recv === r[0] ? " checked" : "") + '><span><b>' + r[1] + "</b>" + (r[2] ? "<small>" + r[2] + "</small>" : "") + "</span></label>";
      }).join("") + "</div>" +
      '<label class="talk-set__row"><span><b>정보 비공개</b><small>채팅톡 상대에게 내 후원·채팅 기록과 칭호를 보이지 않아요</small></span><input class="switch switch--s" type="checkbox" role="switch"' + (S.set.priv ? " checked" : "") + " data-priv></label></div>";
    document.body.appendChild(wrap);
    var close = function () { wrap.remove(); document.removeEventListener("keydown", onKey); $("[data-talk-settings]", root).focus(); };
    var onKey = function (e) { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    wrap.addEventListener("click", function (e) { if (e.target === wrap || e.target.closest("[data-x]")) close(); });
    wrap.addEventListener("change", function (e) {
      if (e.target.name === "talk-recv") { S.set.recv = e.target.value; save(); toast("채팅톡 받기를 '" + RECV.filter(function (r) { return r[0] === S.set.recv; })[0][1] + "'(으)로 바꿨어요"); }
      if (e.target.hasAttribute("data-priv")) { S.set.priv = e.target.checked; save(); toast(S.set.priv ? "정보 비공개를 켰어요" : "정보 비공개를 껐어요"); }
    });
    $("input:checked", wrap).focus();
  }
  $("[data-talk-settings]", root).addEventListener("click", openSettings);

  /* 알림 머리 — 종류 칩 · 안 읽은 것만 · ⋮ 메뉴 */
  nheadEl.addEventListener("click", function (e) {
    var chip = e.target.closest("[data-nf]");
    if (chip) { ui.nf = chip.getAttribute("data-nf"); renderList(); return; }
    if (e.target.closest("[data-noti-more]")) { ui.nmenu = !ui.nmenu; renderList(); if (ui.nmenu) nmenuEl.querySelector("button").focus(); return; }
    var act = e.target.closest("[data-noti-act]");
    if (!act) return;
    ui.nmenu = false;
    var k = act.getAttribute("data-noti-act");
    if (k === "readall") {
      var n = 0; S.notis.forEach(function (x) { if (!x.read) { x.read = true; n++; } });
      save(); renderList(); toast(n ? "알림을 모두 읽음으로 바꿨어요" : "안 읽은 알림이 없어요");
    } else if (k === "pick") {
      ui.picking = true; ui.picked = {}; renderList();
    } else if (k === "clear") {
      var ids = S.notis.filter(function (x) { return x.read; }).map(function (x) { return x.id; });
      renderList();
      if (!ids.length) { toast("읽은 알림이 없어요"); return; }
      confirmBox("읽은 알림을 모두 지울까요?", "읽은 알림 " + ids.length + "개가 지워지고 되돌릴 수 없어요.", "삭제", true, function () { delNotis(ids, "읽은 알림을 모두 지웠어요"); });
    }
  });
  $("[data-noti-only]", root).addEventListener("change", function (e) { ui.only = e.target.checked; renderList(); });
  pickbarEl.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pick]");
    if (!b) return;
    var k = b.getAttribute("data-pick"), ids = Object.keys(ui.picked);
    if (k === "cancel") { endPick(); return; }
    if (k === "all") {
      var list = nFiltered(), all = list.every(function (x) { return ui.picked[x.id]; });
      ui.picked = {}; if (!all) list.forEach(function (x) { ui.picked[x.id] = true; });
      renderList(); return;
    }
    if (!ids.length) return;
    if (k === "read") { S.notis.forEach(function (x) { if (ui.picked[x.id]) x.read = true; }); save(); toast(ids.length + "개를 읽음으로 바꿨어요"); endPick(); return; }
    if (k === "del") confirmBox("선택한 알림을 지울까요?", "알림 " + ids.length + "개가 지워지고 되돌릴 수 없어요.", "삭제", true, function () { ui.picking = false; delNotis(ids, ids.length + "개를 지웠어요"); ui.picked = {}; renderList(); });
  });

  rowsEl.addEventListener("click", function (e) {
    var b = e.target.closest("[data-open]");
    if (b) { open(b.getAttribute("data-open")); return; }
    var nb = e.target.closest("[data-noti]");
    if (nb) {
      var nid = nb.getAttribute("data-noti");
      if (ui.picking) { if (ui.picked[nid]) delete ui.picked[nid]; else ui.picked[nid] = true; renderList(); }
      else openNoti(nid);
      return;
    }
    var nd = e.target.closest("[data-noti-del]");
    if (nd) { delNotis([nd.getAttribute("data-noti-del")]); return; }
    reqAct(e);
  });
  function reqAct(e) {
    var ok = e.target.closest("[data-req-ok]"), no = e.target.closest("[data-req-no]");
    if (ok || no) {
      var id = (ok || no).getAttribute(ok ? "data-req-ok" : "data-req-no");
      var x = S.notis.filter(function (n) { return n.id === id; })[0];
      S.notis = S.notis.filter(function (n) { return n.id !== id; });
      if (ui.sel === id) { ui.sel = null; if (location.hash.indexOf("#n=") === 0) history.replaceState(null, "", location.pathname + location.search); }
      if (ok && x) {
        if (!conv(x.from.id)) S.convs.push({ id: x.from.id, n: x.from.n, av: x.from.av, role: x.from.role, live: false, mute: false, blocked: false, unread: 1, msgs: [{ me: false, t: x.t, x: x.x, fail: false }] });
        save();
        ui.tab = "all";
        if (location.hash.indexOf("#n=") === 0) history.replaceState(null, "", location.pathname + location.search);
        open(x.from.id);
        toast(x.from.n + "님과 대화를 시작했어요");
      } else {
        save(); renderList(); renderRoom();
        toast("대화 요청을 거절했어요");
      }
      return true;
    }
  }

  roomEl.addEventListener("click", function (e) {
    if (ui.tab === "noti") {
      if (reqAct(e)) return;
      if (e.target.closest("[data-nd-del]") && ui.sel) { delNotis([ui.sel]); return; }
      if (e.target.closest("[data-nback]")) {
        if (ui.pushed) { ui.pushed = false; history.back(); }
        else { history.replaceState(null, "", location.pathname + location.search); closeNoti(); }
      }
      return;
    }
    var c = ui.open && conv(ui.open);
    if (!c) return;
    if (e.target.closest("[data-back]")) {
      if (ui.pushed) { ui.pushed = false; history.back(); }
      else { history.replaceState(null, "", location.pathname + location.search); closeRoom(); }
      return;
    }
    if (e.target.closest("[data-more]")) { ui.menu = !ui.menu; renderRoom(true); return; }
    if (e.target.closest("[data-mute]")) { c.mute = !c.mute; ui.menu = false; save(); renderList(); renderRoom(true); toast(c.mute ? "이 대화방 알림을 껐어요" : "이 대화방 알림을 켰어요"); return; }
    if (e.target.closest("[data-block]")) {
      ui.menu = false;
      if (c.blocked) { c.blocked = false; if (window.FunBlock) FunBlock.remove(c.n); save(); renderList(); renderRoom(true); toast("차단을 풀었어요"); return; }
      renderRoom(true);
      confirmBox(c.n + "님을 차단할까요?", "차단하면 서로 메시지를 보낼 수 없어요. 차단은 언제든 풀 수 있어요.", "차단하기", true, function () { c.blocked = true; if (window.FunBlock) FunBlock.add(c.n); save(); renderList(); renderRoom(); toast("차단했어요"); });
      return;
    }
    if (e.target.closest("[data-report]")) { ui.menu = false; renderRoom(true); toast("신고는 준비 중이에요"); return; }
    if (e.target.closest("[data-leave]")) {
      ui.menu = false; renderRoom(true);
      confirmBox("대화방을 나갈까요?", "나가면 대화 내용이 모두 지워지고 되돌릴 수 없어요.", "나가기", true, function () {
        S.convs = S.convs.filter(function (x) { return x.id !== c.id; });
        save();
        history.replaceState(null, "", location.pathname + location.search);
        closeRoom();
        toast("대화방을 나갔어요");
      });
      return;
    }
    var r = e.target.closest("[data-retry]"), d = e.target.closest("[data-del]");
    if (r) { var m = c.msgs.splice(+r.getAttribute("data-retry"), 1)[0]; m.fail = false; m.t = Date.now(); c.msgs.push(m); save(); renderList(); renderRoom(); reply(c); return; }
    if (d) { c.msgs.splice(+d.getAttribute("data-del"), 1); save(); renderList(); renderRoom(true); return; }
    if (ui.menu && !e.target.closest(".talk-menu")) { ui.menu = false; renderRoom(true); }
  });
  roomEl.addEventListener("input", function (e) {
    if (e.target.tagName !== "TEXTAREA") return;
    fit(e.target);
    $(".talk-send", roomEl).disabled = !e.target.value.trim();
  });
  roomEl.addEventListener("keydown", function (e) {
    if (e.target.tagName === "TEXTAREA" && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("[data-form]", roomEl).requestSubmit(); }
  });
  roomEl.addEventListener("submit", function (e) {
    e.preventDefault();
    var c = conv(ui.open), ta = $("textarea", roomEl), v = ta.value.trim();
    if (!c || !v || c.blocked) return;
    ta.value = "";
    send(c, v);
    var nt = $("textarea", roomEl); if (nt) nt.focus();
  });
  document.addEventListener("click", function (e) {
    if (ui.nmenu && !e.target.closest("[data-noti-menu]") && !e.target.closest("[data-noti-more]")) { ui.nmenu = false; renderList(); }
    if (ui.menu && !e.target.closest(".talk-menu") && !e.target.closest("[data-more]")) { ui.menu = false; renderRoom(true); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || document.querySelector(".talk-modal")) return;
    if (ui.nmenu) { ui.nmenu = false; renderList(); $("[data-noti-more]", root).focus(); }
    else if (ui.picking) endPick();
    else if (ui.menu) { ui.menu = false; renderRoom(true); }
    else if (ui.sel && mobile.matches) closeNoti();
    else if (ui.open && mobile.matches) closeRoom();
  });

  /* 해시 — #c=<아이디> 면 그 대화방, 아니면 목록 (모바일 뒤로 가기) */
  function fromHash() {
    var nm = location.hash.match(/^#n=(.+)$/);
    if (nm && noti(decodeURIComponent(nm[1]))) { ui.tab = "noti"; ui.open = null; if (ui.sel !== decodeURIComponent(nm[1])) openNoti(decodeURIComponent(nm[1])); return; }
    if (ui.sel && mobile.matches) { ui.pushed = false; closeNoti(); return; }
    var m = location.hash.match(/^#c=(.+)$/);
    if (m && conv(decodeURIComponent(m[1]))) { if (ui.open !== decodeURIComponent(m[1])) open(decodeURIComponent(m[1]), false); }
    else if (ui.open && mobile.matches) { ui.pushed = false; closeRoom(); }
  }
  window.addEventListener("hashchange", fromHash);
  window.addEventListener("popstate", fromHash);

  /* 다른 탭에서 바뀐 대화 */
  window.addEventListener("storage", function (e) {
    if (e.key !== KEY) return;
    try { var n = JSON.parse(e.newValue); if (n && n.v === 1) { S = n; renderList(); renderRoom(true); } } catch (x) {}
  });
  /* 로그인 상태 바뀜 */
  new MutationObserver(function () { renderList(); renderRoom(); }).observe(html, { attributes: true, attributeFilter: ["data-auth"] });
  /* PC ↔ 모바일 */
  mobile.addEventListener("change", function () { renderRoom(true); });
  /* 목록 시간 표시 1분마다 */
  setInterval(function () { if (!ui.nmenu && !ui.picking) renderList(); }, MIN);

  /* ---------- 시작 ---------- */
  var qs = new URLSearchParams(location.search);
  var to = qs.get("to");
  if (to && !conv(to)) {
    /* 방송인 팝오버 "채팅톡하기" — 이름(n) · 사진(av)으로 옴. 같은 이름 대화가 있으면 그 방, 없으면 새 방 */
    var byName = S.convs.filter(function (c) { return c.n === (qs.get("n") || to); })[0];
    var known = { funsangsa: ["펀상사", "assets/v2/station/profile.jpg", "creator", true] }[to];
    if (byName) to = byName.id;
    else if (known) { S.convs.push({ id: to, n: known[0], av: known[1], role: known[2], live: known[3], mute: false, blocked: false, unread: 0, msgs: [] }); save(); }
    else if (qs.get("n")) { S.convs.push({ id: to, n: qs.get("n"), av: qs.get("av") || "assets/imgAccountCircle.svg", role: "creator", live: false, mute: false, blocked: window.FunBlock ? FunBlock.has(qs.get("n")) : false, unread: 0, msgs: [] }); save(); }
  }
  /* 내 정보 드롭다운 "알림"(talk.html#noti) — 알림 탭을 바로 엶 */
  function notiHash() {
    if (location.hash !== "#noti") return;
    ui.tab = "noti";
    history.replaceState(null, "", location.pathname + location.search);
  }
  window.addEventListener("hashchange", function () { if (location.hash === "#noti") { notiHash(); renderList(); } });
  notiHash();
  renderList();
  var startId = to && conv(to) ? to : (location.hash.match(/^#c=(.+)$/) || [])[1];
  var startN = (location.hash.match(/^#n=(.+)$/) || [])[1];
  if (startN && noti(decodeURIComponent(startN))) { ui.tab = "noti"; openNoti(decodeURIComponent(startN)); }
  else if (startId && conv(decodeURIComponent(startId))) open(decodeURIComponent(startId), false);
  else renderRoom(); /* PC 도 처음엔 빈 대화방(참고 시안처럼 "대화를 선택하면…") — 첫 대화를 자동으로 열면 안 읽음이 바로 사라져서 */
})();
