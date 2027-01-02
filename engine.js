/* ================================================================
   engine.js ― ゲームを動かす仕組み（スマホの index.html と、パソコンの pc.html の両方で使う）
   ----------------------------------------------------------------
   ・会話、謎、答えは text.js、絵は pics.js と stage.js にあります。
   ・答えと記録は、この端末の中（localStorage）だけに残します。どこにも送りません。
   ・第1話の記録（eevee-…）には触りません。
   ================================================================ */
"use strict";
const PC = document.body.classList.contains("pc");
const KEY = PC ? "tayori-02-pc" : "tayori-02", SETKEY = "tayori-02-set";
const $ = (i) => document.getElementById(i);

// 雪の気配（GPS）の判定。第1話の公園で確かめた決まりを使い、広いスキー場に合わせて範囲だけ広げた【仮】
const GPS = { radius: 500, accuracy: 100, streak: 2, minGap: 2000, timeout: 15000, firstWait: 45000, pokeAfter: 3000, staleAfter: 10000, highAccuracy: true, maximumAge: 0 };

// ---------------- 記録 ----------------
const fresh = () => ({ scene: PC ? "letter" : "title", i: 0, seat: {}, pick: null, m: [0, 0], h: [0, 0], mm: 0, mh: 0, fm: 0, fh: 0, g: 0, msg: "", st: [], log: [], t: {}, how: {}, a: {}, done: [], open: ["1"], w: {}, put: {}, off: 70 });
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
let S = fresh();
let SET = load(SETKEY, {});   // 大人用の設定（目的地など）。「記録を消す」では消えない
const save = () => store(KEY, S);
const note = (l) => { S.log.push(l); save(); };

// ---------------- 小さい部品 ----------------
const on = (id, f) => $(id).addEventListener("click", f);
const all = (q, f) => document.querySelectorAll(q).forEach(f);
const val = (x) => (typeof x === "function" ? x() : x);
const bubble = (l) => { const m = l.match(/^(.+?)：(.*)$/s); return m && WHO[m[1]] ? `<div class="say"><i style="--c:${WHO[m[1]][1]};background-color:var(--c)">${face(m[1])}</i><b>${m[1]}</b><p>${m[2]}</p></div>` : `<p class="nar">${l}</p>`; };
const bar = (h, top = "") => `<div class="bar">${top}<div>${h}</div></div>`;
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + "分" + String(s % 60).padStart(2, "0") + "秒"; };
const how = (m, h) => `まちがい${m}回・ヒント${h}回`;
const seen = (n) => TALK[n].lines.map((l) => (typeof l === "function" ? l() : l)).filter(Boolean);
const say = (l) => { S.msg = l; note(l); };
const first = (k, t0, x) => { if (S.how[k]) return; if (t0) S.t[k] = t0; S.t[k + "e"] = Date.now(); S.how[k] = x; };
const still = matchMedia("(prefers-reduced-motion: reduce)");
let gliding = 0;
// 会話を進めたとき：前の会話がするすると上へ動き、新しい会話（最後の n 個）が下から出てくる
const rise = (n) => {
  cancelAnimationFrame(gliding);
  const max = () => document.documentElement.scrollHeight - innerHeight, y0 = scrollY, t0 = performance.now(), ms = 600;
  if (still.matches) return scrollTo(0, max());
  [...$("app").children].filter((e) => !e.matches(".bar,.pic")).slice(-n - !!document.querySelector(".mk")).forEach((e) => e.classList.add("new"));
  const step = () => { const p = Math.min(1, (performance.now() - t0) / ms), e = 1 - (1 - p) ** 3; scrollTo(0, y0 + (max() - y0) * e); if (p < 1) gliding = requestAnimationFrame(step); };
  gliding = requestAnimationFrame(step);
};

// 比べる前に、記号を取り、答えに使う漢字をひらがなに直す（長い言葉から順に）
const KANJI = [["冷凍庫", "れいとうこ"], ["冷蔵庫", "れいぞうこ"], ["冷凍", "れいとう"], ["冷", "れい"], ["凍", "とう"], ["蔵", "ぞう"], ["庫", "こ"], ["開け", "あけ"], ["空け", "あけ"], ["開", "ひら"], ["雪", "ゆき"], ["明か", "あか"], ["灯か", "あか"], ["明", "あか"], ["灯", "あか"], ["太陽", "たいよう"], ["帰", "かえ"], ["只今", "ただいま"], ["唯今", "ただいま"], ["只", "ただ"], ["今", "いま"], ["窓", "まど"], ["夢", "ゆめ"], ["白", "しろ"], ["中", "なか"]];
const kana = (x) => KANJI.reduce((t, [a, b]) => t.split(a).join(b), x.normalize("NFKC")).replace(/[\s「」『』。、.,!?~〜～ー・…"'“”‘’()♪♡♥☆★-]/g, "").replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));

// ---------------- 旅の記録と、きっぷの番号 ----------------
// 番号は 話-版-答え-確かめ文字。問いの順番と答えの番号は変えない（変えるときは VER を上げる）
const EP = "02", VER = "1", C31 = "0123456789ABCDEFGHJKLMNPQRSTUVW";
const KEYS = [["shiro", 1], ["slope", 2], ["night", 3], ["cup", 4], ["real", 4], ["asama", 1]];   // [問い, 何通目か]
const NAME = { cup: "雪の高さの予想", real: "本物の高さ" };
const miss = (k) => (S.done.some((n) => +n >= KEYS.find((x) => x[0] === k)[1]) ? "X" : "0");   // X=飛ばした、0=まだ
const ck = (x) => C31[[...x].reduce((t, c, i) => t + (c === "X" ? 17 : C31.indexOf(c)) * (i + 2), 0) % 31];
const code = () => { const d = KEYS.map(([k]) => (S.a[k] == null ? miss(k) : C31[S.a[k] + (ASK[k] ? 1 : 0)])).join(""); return `${EP}-${VER}-${d}-${ck(EP + VER + d)}`; };
const wari = (n) => `${n}割（${n * 5}mL）`;   // 雪の高さ。50mLの線の何割か
const label = (k, c) => (c === "0" ? "まだ" : c === "X" ? (k === "real" ? "見ていない" : "飛ばした") : ASK[k] ? ASK[k].o[C31.indexOf(c) - 1]?.[0] : wari(C31.indexOf(c)));
const line = (k, c) => `${ASK[k] ? ASK[k].name : NAME[k]}：${label(k, c)}`;
const decode = (t) => {
  const x = t.normalize("NFKC").toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/O/g, "0").replace(/I/g, "1").replace(/^.{7}$/, (m) => EP + VER + m), N = KEYS.length, d = x.slice(3, 3 + N);
  if (x.length !== 4 + N || x.slice(0, 3) !== EP + VER || ck(x.slice(0, -1)) !== x.at(-1)) return null;
  return KEYS.map(([k], i) => [k, d[i], line(k, d[i])]);
};
// 紙のきっぷのマス（旅の順）。番号は、選択肢の番号（1〜）か、雪の高さ（1〜10割）。答えなかった問いは×
const CELLS = [["shiro", "🚄"], ["asama", "🚄"], ["slope", "🎿"], ["cup", "🎿"], ["real", "🛏️"], ["night", "🛏️"]];
const qname = (k) => (ASK[k] ? ASK[k].name : NAME[k]);
const cell = (k, t) => {   // マスに書いた字 → 答え（-1＝×、null＝空か、ない番号）
  const x = String(t || "").normalize("NFKC").trim().toUpperCase().replace(/[番割。.]+$/, "");
  if (/^([X×✕✖╳]|バツ|ばつ)$/.test(x)) return -1;
  const n = /^\d+$/.test(x) ? +x : 0;
  return n >= 1 && n <= (ASK[k] ? ASK[k].o.length : 10) ? n - (ASK[k] ? 1 : 0) : null;
};
const pcode = (a) => { const d = KEYS.map(([k]) => (a[k] < 0 ? "X" : C31[a[k] + (ASK[k] ? 1 : 0)])).join(""); return `${EP}-${VER}-${d}-${ck(EP + VER + d)}`; };
const back = (k, o) => { const v = S.pc?.[k]; return v >= 0 ? o[v] : null; };
const spoke = () => { const p = S.pc; return !!p && (["shiro", "slope", "night"].some((k) => p[k] >= 0) || (p.cup >= 0 && p.real >= 0)); };
const ROWS = [["座席・前の列", "q0", 1], ["座席・うしろの列", "q1", 1], ["トンネルの便り", "mirror", 1], ["夜の便り", "fold", 3], ["手紙の宛先", "post", 5]];
const ENDROWS = [["届いた手紙", "letter", 5], ["旅した順のとびら", "d2", 5], ["重なる窓のとびら", "d3", 5]];
const recText = () => {
  const T = S.t, n = PC ? S.num : code(), d = n && n.split("-")[2];
  const row = ([t, k, e]) => `${t}：${S.how[k] ? (T[k + "e"] ? mmss(T[k + "e"] - T[k]) + "・" : "") + S.how[k] : S.done.some((n) => +n >= e) ? "飛ばした" : "まだ"}`;
  return ["グレイシアからの便り" + (PC ? "（パソコン）" : ""), ...(d ? KEYS.map(([k], i) => line(k, d[i])) : []), ...(PC ? ENDROWS : [...ROWS, ...ENDROWS.filter((r) => S.how[r[1]])]).map(row), `きっぷの番号：${n || "入れていない"}`].join("\n");
};

// ---------------- 場面の移動 ----------------
const TUBE = ["cup", "cup2", "guess", "melt"];
const go = (n) => {
  const old = TALK[S.scene];
  if (old && old.stamp) S.st = [...new Set([...S.st, ...old.stamp])].sort();
  if (/^end\d/.test(n) && !S.done.includes(n[3])) S.done.push(n[3]);
  if (n === "fin" && !S.done.includes("5")) S.done.push("5");
  // エーフィの便りを、浅間山のあと（夜など）に最初の画面から読むときだけ、浅間山へ進まない
  if (n === "tun") S.eve = S.scene === "title" && S.a.asama != null && !S.how.mirror ? 1 : 0;
  const from = S.scene;
  S.scene = n; S.i = 0; S.msg = "";
  if (n === "q0" || n === "q1") { const k = +n[1]; S.seat = {}; S.pick = null; S.m[k] = S.h[k] = 0; if (!S.how[n]) S.t[n] = Date.now(); }
  if (n === "gps") S.g = S.gf = 0;
  if (n === "cup" && from === "arrive") { S.tb = 1; if (!S.done.includes("2")) S.done.push("2"); }   // 2番の封筒のつづきで雪を取る
  if (n === "end2") S.tb = 0;
  if (n === "cup" || n === "cup2") S.lv = 5;
  if (n === "dark") { const h = new Date().getHours(); S.tm = h >= 17 || h < 5 ? "n" : h < 10 ? "m" : "d"; S.late = h >= 20 || h < 5; }
  if (n === "title" && !(TUBE.includes(from) && !TUBE.includes(S.back))) S.back = null;   // 筒を見てきたあとは、会話の途中へもどれる
  if (WORD[n] || n === "d1" || n === "d2") { S.w[n] = { m: 0, h: 0, t: Date.now() }; S.pick = null; S.put = {}; S.off = 70; }
  if (n === "mail") S.posted = 1;
  if (n === "sent" && !S.sentAt) { S.sentAt = Date.now(); S.due = due(S.sentAt); }
  if (n === "night2") S.posted = S.sent = 1;
  if (n === "pcgo") { S.read = 1; S.back = null; }
  if (n === "told") S.rh = 4;
  if (n === "fold") S.fm = S.fh = 0;
  if (n === "mirror") { S.mm = S.mh = 0; if (!S.how.mirror) S.t.mirror = Date.now(); }
  if (n === "d1") S.lost = S.tc = 0;
  if (TALK[n]) note(seen(n)[0]);
  draw(); scrollTo(0, 0);
};
// 手紙の続きがひらく時刻。夜は、次に来る朝の4時。朝に「いま入れた」を選んだとき（S.day）は、3時間後【仮】
const due = (t) => { if (S.day) return t + 108e5; const d = new Date(t); if (d.getHours() >= 4) d.setDate(d.getDate() + 1); return d.setHours(4, 0, 0, 0); };
const early = () => { const h = new Date().getHours(); return h >= 4 && h < 12; };
const dawn = () => !S.sentAt || Date.now() >= (S.due ?? due(S.sentAt));

// ---------------- 画面の部品 ----------------
const row = (k, edit) => { const q = Q[k], put = edit ? S.seat : q.ans; return `<div class="row"><em>${k ? "うしろの列" : "前の列"}</em><div class="seats">${[...SEATS].map((c) => `${c === "D" ? '<span class="aisle">通路</span>' : ""}<button ${edit ? `data-seat="${c}"` : "disabled"} class="seat ${put[c] ? "on" : ""}" aria-label="${c}席 ${put[c] || "空き"}"><small>${c}</small><span>${put[c] ? face(put[c]) : ""}</span></button>`).join("")}</div></div>`; };
const book = () => `<div class="mail" role="img" aria-label="真っ白な手紙。切手は${S.st.length}枚"><small>宛先</small><div class="book">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => { const x = S.st.includes(n - 1); return `<div class="${x ? "got" : ""}"><small>${n}${x ? " " + MARK[n - 1] : ""}</small>${x ? STAMP[n - 1] : ""}</div>`; }).join("")}</div></div>`;
const clock = (t) => { const d = new Date(t); return `${d.getHours()}時${String(d.getMinutes()).padStart(2, "0")}分`; };
const wait = (h, p, btn, next, more = "") => `<h2>${h}</h2>${book()}<p>${p}</p><p>それまでは、スマホをしまって、外をながめていよう。</p><div class="stack"><button id="pass" data-n="${next}">${btn}</button>${more}</div>`;
const quiz = (k) => { const q = Q[k]; return `<h2>${k ? "うしろの列は、だれがどこ？" : "だれが、どの席にいる？"}</h2><p class="small">名前、席の順にタップ。${k ? "席は、ひとつ空いている。" : "もう一度押すと、もどせる。"}</p>
<ul class="clue">${q.clue.map((l) => { const [w, x] = l.split("："); return `<li><i>${face(w)}</i><span><b>${w}</b> ${x}</span></li>`; }).join("")}</ul><div class="car"><div class="win"><span>窓</span><span>窓</span></div>${k ? `<div class="mini">${row(0, false)}</div>` + row(1, true) : row(0, true)}</div>
${bar(`<button class="sub" id="hint">ヒント</button>${S.h[k] >= 3 || S.m[k] >= 3 ? '<button class="sub" id="skip">答えを見る</button>' : ""}<button id="check" ${Object.keys(S.seat).length < q.who.length ? "disabled" : ""}>確かめる</button>`, `<div class="reply" id="msg" role="status">${S.msg}</div><div class="who names" style="--n:${q.who.length}">${q.who.map((w) => `<button data-who="${w}" aria-pressed="${S.pick === w}" class="${Object.values(S.seat).includes(w) ? "used" : ""}">${face(w)}<br>${w}</button>`).join("")}</div>`)}`; };
const at = (i) => D2.who.filter((w) => S.put[w] === i);
const input = (ph) => `<input id="ans" aria-label="${ph}" placeholder="${ph}" autocomplete="off" enterkeyhint="done">`;
const word = (ph) => { const W = S.w[S.scene] || (S.w[S.scene] = { m: 0, h: 0, t: Date.now() }); return `<form id="f" class="stack">${input(ph)}<div class="reply" id="msg" role="status">${S.msg}</div><button>答える</button></form><div class="stack"><button class="sub" id="hint">${W.h >= 3 ? "答えを見る" : "ヒント"}</button></div>`; };
const range = () => `<p class="lv" id="lv">${wari(S.lv)}</p><input type="range" id="r" min="1" max="10" value="${S.lv}" aria-label="水の高さ">`;
const fin = (h, p) => `<h2>${h}</h2>${book()}<p>${p}</p><div class="stack"><button data-go="title">最初の画面へ</button></div>`;
const pw = (n) => `合言葉は、最初の画面の「${n}」を押して入れる。`;
const kit = (pic, b, t) => `<li>${pic}<b>${b}</b><span>${t}</span></li>`;
const num = (n, t) => `<li><b class="n">${n}</b><span>${t}</span></li>`;
const ver = () => `<p class="ver"><button id="ver" type="button">ver ${VERSION}</button></p>`;

// 会話の中で出す絵（スマホで最後まで進めるとき。パソコンでは左側の絵が動く）
const road = (n, who, mt = n > 1) => roadPic(n, who, mt, S.pc?.asama);
const wins = () => `<div class="sheet pcwin">${windowsPic(70)}</div>`;

// ---------------- 会話のない画面 ----------------
const V = {
  setup: () => `${heroPic()}<h2>${MORE.setup.title}</h2>${bubble(MORE.setup.lead)}${/ Line\//.test(navigator.userAgent) ? `<p class="reply">${MORE.setup.line}</p>` : ""}<ol class="kit">${MORE.setup.steps.map((t, i) => num(i + 1, t)).join("")}</ol>${ver()}`,
  title() {
    if (!S.kit) return `${heroPic()}<h1>グレイシアからの便り</h1><p>${MORE.first}</p><div class="stack"><button data-go="kit">${MORE.firstGo}</button></div>${ver()}`;
    const D = (n) => S.done.includes(n), b = (g, t, c = "") => `<button ${c && `class="${c}"`} data-go="${g}">${t}</button>`, one = (g, t) => `<div class="stack">${b(g, t)}</div>`;
    // 次にひらく封筒（終えた番号の次まで）は白くして、合言葉でひらけることを示す
    const top = Math.max(0, ...S.done.map(Number)) + 1, open = (n) => S.open.includes(n), next = (n) => !open(n) && +n <= top;
    const env = ENV.map(([n, t]) => `<button data-env="${n}" class="${open(n) || next(n) ? "" : "shut"}"><b>${n}</b><span>${t.replace(/、(.+)$/, "、<wbr><span class=\"nb\">$1</span>")}</span><small>${D(n) ? "読み返す" : open(n) ? "ひらける" : next(n) ? "合言葉で<br>ひらく" : "まだ"}</small></button>`).join("");
    const tick = D("4") || Object.keys(S.a).length ? b("tick", "旅の答えを見る", "sub") : "";
    // 手紙を冷凍庫に入れたあとは、続きのボタンを題のすぐ下に出す
    const post = S.st.length < 8 ? "" : S.read ? b("pcgo", "手紙の続きへ") + b("read", S.rh > 3 ? "手紙の写しを見る" : "手紙を読み直す", "sub") : S.sent ? `<p class="small">手紙は、冷凍庫の中。${dawn() ? "そろそろ、届いているかもしれない。" : S.day ? clock(S.due) + "をすぎたら、続きがひらく。" : "ひと晩待って、朝になったら続きがひらく。"}</p>` + b("night2", dawn() ? "手紙の続きへ" : "手紙のようすを見る") : b(S.posted ? "mail" : "post", S.posted ? "手紙の続きへ" : "宛先を読む");
    const cont = S.back && !(S.back === "night2" && S.sent && !S.read) ? '<div class="stack"><button id="cont">つづきから</button></div>' : "";
    return `${heroPic()}<h1>グレイシアからの便り</h1>${S.sent ? `<div class="stack">${post}${tick}</div>` : ""}${cont}<div class="env">${env}</div>
${!D("1") && S.how.mirror && !["sun", "gap2", "asama"].includes(S.back) ? one("gap2", "1通目の続きへ") : ""}${D("1") && !S.how.mirror && !D("4") ? one("tun", "エーフィの便りを読む") : ""}${S.a.cup != null && S.a.real == null ? one("cup2", "筒を見る") : ""}${D("2") && !D("4") && S.a.cup == null ? one("cup", "雪を筒に入れる") : ""}<h2>真っ白な手紙</h2>${book()}${S.sent ? "" : `<div class="stack">${S.st.length < 8 ? `<p class="small">切手があと${8 - S.st.length}枚そろうと、宛先が分かる。</p>` : post}${tick}</div>`}${ver()}`;
  },
  kit: () => `<h2>持ちものを確かめよう</h2><ul class="kit">${kit(KITPIC.doll, "グレイシアのぬいぐるみ", "この旅の案内役。となりに、つれていこう。")}${kit(KITPIC.env, "封筒　4通", "家の人が預かっている。書いてある時がきたら、1通ずつ受けとる。切手も、この中。")}${kit(KITPIC.white, "真っ白な手紙　1通", "雪のもようの紙が1枚。透明なケースに入れて、家の人が預かっている。")}${kit(KITPIC.tube, "雪の筒　1本", "家の人が預かっている。雪の国で使う。")}${kit(KITPIC.pen, "書くもの　1本", "きっぷに番号を書く。消せるペンではなく、えんぴつかボールペン。")}</ul>${bar('<button id="kitok">そろっている</button>')}`,
  doll: () => `<h2>グレイシアを、となりに</h2><p>かばんから出して、窓の外が見える所に座らせよう。</p><p>便りを書いたのは、この子。旅のあいだ、となりで案内してくれる。</p><p>1番の封筒も、家の人から受けとっておこう。</p>${bar('<button id="pass" data-n="paw">座らせた</button>')}`,
  paw: () => `<h2>前足に、そっとさわろう</h2><p>スマホを、テーブルかひざの上に置こう。片手で、ぬいぐるみの前足にさわる。もう片方の指で、下の結晶を押しつづけよう。</p><button id="hold" aria-label="押しつづける">${pawPic() ? `<img class="art" src="${pawPic()}" alt="" draggable="false">` : ""}<svg viewBox="-50 -50 100 100" aria-hidden="true"><g fill="none" stroke="#fff" stroke-linecap="round">${flake(38, 5)}</g></svg></button><p class="nar" id="holdt" role="status">指をはなさずに、3つ数えて。</p>`,
  q0: () => quiz(0),
  q1: () => quiz(1),
  gap: () => wait("続きは、トンネルで", "エーフィの便りは、外が暗くならないと読めない。高崎のあとは、長いトンネルが続く。窓の外が暗くなったら、続けよう。", "窓の外が暗くなった", "tun", '<button class="sub" data-go="asama">もう、軽井沢を過ぎた</button>'),
  gap2: () => wait("続きは、軽井沢の先で", "軽井沢駅を出たら、すぐに続けよう。外がよく見えるのは、はじめの数分だけ。", "軽井沢を出た", "asama"),
  mirror: () => `<h2>エーフィの便り</h2><div class="glass"><div id="rev" style="${S.mh >= 3 ? "transform:none" : ""}">ながい　よるの<br>さきに<br><b>たいよう</b></div></div><p>窓にうつして、いちばん大きな言葉を読もう。</p><p class="small">窓にうつらないときは、ヒントを使おう。</p><form id="f" class="stack">${input("大きな言葉を入力")}<div class="reply" id="msg" role="status">${S.msg}</div><button>答える</button></form><div class="stack"><button class="sub" id="hint">${S.mh >= 3 ? "答えを見る" : "ヒント"}</button>${S.a.asama == null && !S.how.mirror ? '<button class="sub" data-go="asama">もう、軽井沢を過ぎた</button>' : ""}</div>`,
  end1: () => fin("1通目は、ここまで", "スキー場に着いて、雪にさわったら、家の人から2番の封筒を受けとろう。" + pw(2) + "</p><p>きっぷの「浅間山は」のマスが空いていたら、ホテルに着いてから書こう。" + (S.how.mirror ? "" : "</p><p>エーフィの便りは、夜の暗い窓でも読める。最初の画面から、いつでもひらける。")),
  lock() { const n = S.lock || "2"; return `<h2>${ENV[n - 1][1].replace("ひらいて", '<span class="nb">ひらいて</span>')}</h2><p>その時がきたら、家の人から${n}番の封筒を受けとろう。中に、合言葉が書いてある。</p><form id="f" class="stack">${input("合言葉を入力")}<div class="reply" id="msg" role="status">${S.msg}</div><button>ひらく</button></form><div class="stack"><button class="sub" id="lost">${S.lost ? "さがしても、見つからない" : "封筒が見つからない"}</button></div>`; },
  gps: () => `<h2>雪の気配をさがす</h2><p>滑りはじめる前に、安全な所で立ち止まろう。グレイシアが近くにいたら、かばんから少しだけ顔を出してあげよう。</p><p class="small">寒いときは、ボタンを押したあと、建物の中で続きを読もう。</p><div class="reply" id="msg" role="status">${S.msg}</div><div class="stack"><button id="seek" ${S.g ? "disabled" : ""}>${S.g ? "さがしている……" : "雪の気配をさがす"}</button>${SET.spot && S.gf ? '<button class="sub" id="pass" data-n="arrive">見つかったことにして進む</button>' : ""}</div>`,
  end2: () => fin("2通目は、ここまで", "切手は封筒に入れたまま、スマホは上着の内側にしまおう。きっぷは、ホテルに戻ってから書こう。" + (S.a.cup == null ? "</p><p>雪は、あとからでも筒に入れられる。帰る前に、最初の画面の「雪を筒に入れる」を押そう。" : "") + "</p><p>部屋に戻ったら、家の人から3番の封筒を受けとろう。夜でも、次の朝でも大丈夫。" + pw(3)),
  cup: () => `<h2>雪を、筒に入れよう</h2><p>50mLの線まで、押さえずにふんわり入れる。全部とけたら、水は50mLの線の何割になる？　予想しよう。</p>${cup(S.lv, null)}${range()}${bar('<button class="sub" id="none">あとでやる</button><button id="set">この高さにする</button>')}`,
  cup2: () => `<h2>水は、どこまである？</h2><p>筒をまっすぐ立てて、本物の水の高さに合わせよう。</p>${cup(S.lv, S.a.cup)}${range()}${bar('<button class="sub" id="notyet">まだとけていない</button><button id="set">この高さだった</button>')}`,
  fold: () => `<h2>ブラッキーの便り</h2><p>模様の紙から、5文字の言葉を見つけよう。</p><div class="sheet">${foldPic(S.fh >= 3)}</div><form id="f" class="stack">${input("見つけた言葉を入力")}<div class="reply" id="msg" role="status">${S.msg}</div><button>答える</button></form><div class="stack"><button class="sub" id="hint">${S.fh >= 3 ? "答えを見る" : "ヒント"}</button></div>`,
  end3: () => fin("3通目は、ここまで", "きっぷの空いているマスを、うめておこう。答えを忘れたら、最初の画面の「旅の答えを見る」を押そう。" + (S.a.cup != null && S.a.real == null ? "</p><p>雪の筒は、とけたら最初の画面の「筒を見る」を押そう。帰りの新幹線に乗る前に、見ておこう。" : "") + "</p><p>帰りの新幹線が動きだしたら、家の人から4番の封筒を受けとろう。" + pw(4)),
  end4: () => `<h2>旅の便りは、これで全部</h2>${book()}<p>切手が8枚そろった。手紙の1番と5番の枠に、切手をはろう。まだはっていない切手があれば、それもはろう。8枚ともはったら、宛先を読もう。</p><p>きっぷは、真っ白な手紙と一緒に、ケースにしまおう。</p><div class="stack"><button data-go="post">手紙の宛先を読む</button></div>`,
  tick: () => `<h2>旅の答え</h2><p>番号を、紙のきっぷの同じ名前のマスに書こう。</p><ul class="cells">${CELLS.map(([k, e]) => { const v = S.a[k], x = v == null && miss(k) === "X"; return `<li><small>${e} ${qname(k)}</small><b>${v != null ? v + (ASK[k] ? 1 : 0) : x ? "×" : ""}</b><span>${v != null ? (ASK[k] ? ASK[k].o[v][0] : wari(v)) : x ? "答えなかった" : "まだ"}</span></li>`; }).join("")}</ul>`,
  post: () => `<h2>手紙の宛先は？</h2>${book()}<p>切手の字を、番号の順に読もう。</p>${word("宛先を入力")}`,
  mail: () => `<h2>家に着いたら、手紙を出そう</h2><ul class="kit">${num(1, "真っ白な手紙をケースから出して、4番の封筒に入っていた袋に入れる。切手は、はったままでいい。")}${num(2, "袋を、冷凍庫に平らに入れる。")}</ul><p>それまでは、スマホをしまって大丈夫。</p><div class="stack"><button data-go="${early() && !S.sentAt ? "when" : "sent"}">冷凍庫に入れた</button></div>`,
  when: () => `<h2>手紙は、いつ入れた？</h2><div class="stack"><button id="slept">夜のうちに入れてあった</button><button id="now">いま入れた</button></div>`,
  night2: () => `<h2>${dawn() ? (S.day ? "手紙の続き" : "朝の続き") : S.day ? "続きは、もう少しあとで" : "続きは、朝になってから"}</h2><p>${dawn() ? (S.day ? "手紙は、冷凍庫の中で待っていた。" : "手紙は、冷凍庫の中。ひと晩、待っていた。") : S.day ? "手紙は、冷凍庫の中。スマホをしまって待とう。" : "手紙は、冷凍庫の中。今夜は、ここまで。スマホをしまって大丈夫。"}</p><div class="stack">${dawn() ? `<button id="pass" data-n="morning">${S.day ? "見にいく" : "朝になった"}</button>` : `<p class="nar">${S.day ? clock(S.due) + "をすぎたら、この画面に「見にいく」" : "朝になったら、この画面に「朝になった」"}のボタンが出る。</p><button class="sub" id="unsent">まだ入れていない</button>`}</div>`,
  look: () => `<h2>冷凍庫をあけよう</h2><p>袋から手紙を取り出して、表も裏も見てみよう。</p><p>見おわるまで、この先は押さないでね。</p><div class="stack"><button data-go="how">手紙を見た</button></div>`,
  how: () => `<h2>手紙は、どうなっていた？</h2><div class="stack"><button data-go="came">字が出た</button><button data-go="${S.twice ? "told" : "blank"}">出なかった</button></div>`,
  again: () => `<h2>もう少し、冷やしてみよう</h2><ul class="kit">${num(1, "手紙を、袋にもどす。")}${num(2, "冷凍庫の、いちばん奥に平らに置く。")}${num(3, "30分くらい、ゆっくり待つ。")}</ul><div class="stack"><button id="twice">もう一度、手紙を見た</button></div>`,
  // 読めない所があるときだけ、1段ずつ手伝う（S.rh：0＝手伝いなし、1＝読み方、2〜4＝1〜3行目まで。4は最後の行も出す）
  read() {
    const r = S.rh || 0, L = LINES.slice(0, r > 3 ? 4 : Math.max(0, r - 1));
    return `<h2>${r > 3 ? "手紙の写し" : "手紙を読もう"}</h2>${r > 3 ? "" : "<p>届いた手紙を、声に出して読んでみよう。</p>"}${r === 1 ? bubble("グレイシア：明るい所で、紙を少しかたむけてみて。字は、4行あるわ。") : r > 1 && r < 4 ? bubble("グレイシア：ここまでは、こう書いてあるわ。続きは、読めそう？") : ""}${L.length ? `<div class="slip">${L.map((l) => `<p>${l}</p>`).join("")}</div>` : ""}<div class="stack"><button data-go="pcgo">${r > 3 ? "パソコンへ進む" : "読めた"}</button>${r > 3 ? "" : `<button class="sub" id="help">${["読めない所がある", "まだ読めない", "次の行も教えてもらう", "残りも教えてもらう"][r]}</button>`}</div>`;
  },
  pcgo: () => `<h2>続きは、パソコンで</h2><p>グレイシアを、パソコンのとなりに座らせよう。手紙ときっぷとスマホも、近くに置いておこう。</p><p>パソコンには、「届いた手紙の言葉を入れよう」と出ている。見あたらないときは、家の人に聞こう。</p><div class="stack"><button data-go="tick">旅の答えを見る</button><button class="sub" data-go="read">${S.rh > 3 ? "手紙の写しを見る" : "手紙を読み直す"}</button></div><details><summary>パソコンが使えないとき</summary><div class="stack"><button class="sub" data-go="letter">このスマホで続ける</button></div></details>`,
  letter: () => `<h2>届いた手紙の言葉を入れよう</h2><p>三つの◯◯◯に入る、同じ言葉は？</p>${word("同じ言葉を入力")}`,
  d1() {
    const T = S.tk || (S.tk = {});
    // 6つとも入れたら、言葉で見せて確かめる。ちがう所を押すと、そのマスへもどる
    if (S.tc) return `<h2>1つ目：帰りの改札</h2>${bubble("イーブイ：きっぷには、こう書いてあるよ。これで合ってる？")}<div class="chk">${CELLS.map(([k, e]) => { const v = cell(k, T[k]); return `<button data-fix="${k}"><small>${e} ${qname(k)}</small><b>${v < 0 ? "×" : v + (ASK[k] ? 1 : 0)}</b><span>${v < 0 ? "答えなかった" : ASK[k] ? ASK[k].o[v][0] : wari(v)}</span></button>`; }).join("")}</div><p class="small">ちがう所があれば、そこを押すと直せる。</p><div class="stack"><button id="pass1">合っている。きっぷを通す</button></div>`;
    return `<h2>1つ目：帰りの改札</h2>${gatePic()}<p>帰りのきっぷの6つのマスを、そのまま入れよう。</p><form id="f" class="stack"><div class="tk">${CELLS.map(([k, e]) => `<label><small>${e} ${qname(k)}</small><input data-cell="${k}" value="${String(T[k] || "").replace(/[&"<]/g, "")}" maxlength="4" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next"></label>`).join("")}</div><p class="small">×は、エックス（X）のキーでも入る。</p><div class="reply" id="msg" role="status">${S.msg}</div><button>きっぷを見せる</button></form><div class="stack"><button class="sub" id="nonum">${S.lost ? "さがしても、見つからない" : "きっぷが見つからない"}</button></div>`;
  },
  d2() { const W = S.w.d2 || (S.w.d2 = { m: 0, h: 0, t: Date.now() }); return `<h2>2つ目：旅した順のとびら</h2><p>手紙にはった切手を見よう。右上の消印は、切手を受けとった場所の印。旅で最初に切手をくれた2匹から、順に送ろう。</p><div class="way">${D2.place.map((_, i) => `<button data-place="${i}">${i + 1}番目<span>${at(i).map(face).join(" ")}</span></button>`).join("")}</div><div class="who who4">${D2.who.map((w) => `<button data-who="${w}" aria-pressed="${S.pick === w}" class="${S.put[w] != null ? "used" : ""}">${face(w)}<br>${w}</button>`).join("")}</div>${bar(`<button class="sub" id="hint">ヒント</button>${W.h >= 3 || W.m >= 3 ? '<button class="sub" id="skip">答えを見る</button>' : ""}<button id="check" ${Object.keys(S.put).length < 8 ? "disabled" : ""}>確かめる</button>`, `<div class="reply" id="msg" role="status">${S.msg}</div>`)}`; },
  d3: () => `<h2>3つ目：重なる窓のとびら</h2><div class="sheet pcwin">${windowsPic(S.off)}</div><input type="range" id="off" min="-70" max="70" step="1" value="${S.off}" aria-label="窓を動かす"><p>つまみを動かして、2枚の窓を重ねよう。出てきた言葉を言われたら、なんて答える？</p>${word("答える言葉を入力")}`,
  gift: () => `<h2>最後の封筒</h2><p>旅に持っていかなかった封筒が、もう1通ある。家の人から、受けとろう。</p><div class="stack"><button data-go="last">受けとった</button></div>`,
  fin: () => `<h2>おかえりなさい</h2>${PC ? "" : road(4, CAME)}<p>「グレイシアからの便り」は、ここでおしまい。続きは、春に。</p>`,
};

// ---------------- 会話 ----------------
// 実物を用意する所（手紙を受けとる、きっぷに書く）。連打で通りすぎないように、ボタンは3秒たってから押せる
const press = (s, l) => (typeof l === "string" && TALK[s].press?.find(([w]) => l.includes(w))) || null;
// きっぷのどのマスに何と書くかを、絵で見せる
const marks = (ks) => `<ul class="mk">${CELLS.filter(([k]) => ks === "all" || ks.includes(k)).map(([k, e]) => { const v = S.a[k]; return `<li><small>${e} ${qname(k)}</small><b>${v != null ? v + (ASK[k] ? 1 : 0) : miss(k) === "X" || S.scene === "home" ? "×" : "<i>あとで</i>"}</b></li>`; }).join("")}</ul>`;
const talk = () => {
  const t = TALK[S.scene], L = seen(S.scene), l = L[S.i] || L.at(-1), end = S.i >= L.length - 1, hold = l.ask && S.a[l.ask] == null, pr = press(S.scene, l);
  return (t.pic && !PC ? `<div class="pic">${t.pic(S.i, end)}</div>` : "") + L.slice(0, S.i + 1).map((x) => {
    if (!x.ask) return bubble(x);
    const k = S.a[x.ask], o = ASK[x.ask].o;
    return k == null ? `<div class="stack">${o.map((c, n) => `<button data-ask="${n}"><b>${n + 1}</b><span>${c[0]}</span></button>`).join("")}</div>` : `<div class="me"><p><b>${k + 1}</b>${o[k][0]}</p></div>` + bubble(o[k][1]);
  }).join("") + (pr?.[2] ? marks(pr[2]) : "") + (hold ? "" : bar(`${end && t.alt ? `<button class="sub" data-go="${t.alt[1]}">${t.alt[0]}</button>` : ""}${pr?.[3] ? `<button class="sub" id="later" disabled>${pr[3]}</button>` : ""}<button id="next" ${pr ? "disabled" : ""}>${pr ? pr[1] : end ? val(t.go) : "つぎへ"}</button>`));
};

// 前足にさわる場面の絵：選んだ絵、なければグレイシアの顔の絵、それもなければ出さない
const pawPic = () => Art.own("paw") || Art.url("グレイシア");

// パソコンの左側の絵を、場面に合わせる
const GATES = { snowed: 0, d1: 0, voices: 1, d2: 1, way: 2, d3: 2, finale: 3, gift: 3, last: 3, fin: 3 };
const stage = () => {
  const s = S.scene;
  if (s === "letter") return Stage.letter();
  const g = GATES[s] ?? 3, L = TALK[s] ? seen(s) : [], end = S.i >= L.length - 1, lit = g === 3;
  const home = s === "finale" ? CAME.slice(0, S.i > 8 ? S.i - 1 : S.i) : lit ? CAME : [], l = L[S.i], m = typeof l === "string" && l.match(/^(.+?)：/);
  Stage.show({ g, lit, home, asama: S.pc?.asama, mt: g > 1 || s === "d2" || (s === "voices" && end), say: m ? m[1] : "" });
  // 選んだ絵があれば、イーブイまで帰ってきたところ（ただいまの最後の文）から、左側いっぱいに出す
  Stage.cover(s === "finale" ? (end ? Art.own("door") : "") : lit ? Art.own("door") : "");
};

// ---------------- 音（パソコンだけ。その場で合成する短い音）【仮】 ----------------
let AC = null;
const NOTES = { ok: [[523, 0], [659, 0.1], [784, 0.2]], gate: [[392, 0], [523, 0.14], [659, 0.28], [784, 0.42]], home: [[784, 0], [1047, 0.09]], end: [[523, 0], [659, 0.18], [784, 0.36], [1047, 0.54], [784, 0.8], [1047, 0.98]] };
const sound = (n) => {
  if (!PC || SET.mute) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    AC.resume?.();
    for (const [f, d] of NOTES[n]) { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + 0.02 + d; o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 1); }
  } catch { /* 音が出なくても、ゲームは進む */ }
};

// ---------------- 描いて、ボタンをつなぐ ----------------
function draw() {
  cancelAnimationFrame(gliding);
  const s = S.scene;
  $("app").innerHTML = TALK[s] ? talk() : V[s]();
  $("app").style.paddingBottom = (document.querySelector(".bar")?.offsetHeight || (PC ? -4 : 80)) + 24 + "px";
  $("homeBtn").hidden = PC || s === "title" || s === "setup";
  $("logBtn").hidden = !S.log.length || s === "setup";
  if (PC) { stage(); Song.scene(s); }
  if (s !== "setup") save();
  if (s === "title" && typeof trySwitch === "function") trySwitch();
  all("[data-go]", (b) => b.addEventListener("click", () => go(b.dataset.go)));
  if ($("ver")) wireVer($("ver"));
  if (TALK[s]) return wireTalk(s);
  WIRE[s]?.();
  if ($("pass")) on("pass", (e) => { stopSeek(); go(e.currentTarget.dataset.n); });
  if (WORD[s]) wireWord(s);
  if (S.msg && $("msg") && !$("msg").closest(".bar")) $("msg").scrollIntoView({ block: "nearest" });
}
const keep = (f) => { const v = $("ans").value; f(); draw(); $("ans").value = v; };   // 入力した字を残したまま描き直す
const redraw = (q) => { draw(); document.querySelector(q)?.focus({ preventScroll: true }); };
const submit = (f) => $("f").addEventListener("submit", (e) => { e.preventDefault(); f($("ans").value); });

function wireTalk(s) {
  const L = seen(s), wait = ["next", "later"].map($).filter((b) => b && b.disabled);
  if (wait.length) setTimeout(() => wait.forEach((b) => (b.disabled = false)), 3000);
  if ($("later")) on("later", () => step());
  const step = () => {
    if (S.i >= L.length - 1) { if (s === "voices" || s === "way") sound("ok"); if (s === "last") sound("end"); return go(val(TALK[s].next)); }
    S.i++;
    if (!L[S.i].ask) note(L[S.i]);
    if (s === "finale" && S.i <= 10) sound("home");
    draw(); ($("next") || document.querySelector("[data-ask]")).focus({ preventScroll: true }); rise(1);
  };
  if ($("next")) on("next", step);
  all("[data-ask]", (b) => b.addEventListener("click", () => { const k = L[S.i].ask, o = ASK[k].o[+b.dataset.ask]; S.a[k] = +b.dataset.ask; note(`あなた：${S.a[k] + 1}　${o[0]}`); note(o[1]); draw(); $("next").focus({ preventScroll: true }); rise(2); }));
}

function wireWord(s) {
  const q = WORD[s], W = S.w[s];
  const win = (x = "") => { first(s, W.t, how(W.m, W.h) + x); sound("gate"); go(q.next); };
  // パソコンは朝から出しておくので、さわり始めた時刻から数える
  if (s === "letter" && !W.on) { const t = () => { if (!W.on) { W.on = 1; W.t = Date.now(); save(); } }; $("ans").addEventListener("input", t); $("hint").addEventListener("click", t); }
  on("hint", () => { if (W.h >= 3) return win("・答えを見た"); keep(() => { say(q.hint[W.h++]); if (s === "d3" && W.h === 2) S.off = 0; }); });
  submit((raw) => { const a = kana(raw); if (!a) return; if (q.ok.includes(a)) return win(); keep(() => { if (q.near?.includes(a)) say(q.nearSay); else { W.m++; say(q.ng); } }); });
}

const wireSeats = (k) => {
  const s = "q" + k, q = Q[k], win = (x) => { first(s, 0, how(S.m[k], S.h[k]) + x); go(k ? "back" : "front"); };
  all("[data-who]", (b) => b.addEventListener("click", () => { const w = b.dataset.who; S.pick = S.pick === w ? null : w; S.msg = ""; redraw(`[data-who="${w}"]`); }));
  all("[data-seat]", (b) => b.addEventListener("click", () => {
    const c = b.dataset.seat; S.msg = "";
    if (S.pick) { for (const x in S.seat) if (S.seat[x] === S.pick) delete S.seat[x]; S.seat[c] = S.pick; S.pick = null; }
    else if (S.seat[c]) { S.pick = S.seat[c]; delete S.seat[c]; } else S.msg = "先に、下の名前をえらぼう。";
    redraw(`[data-seat="${c}"]`);
  }));
  on("hint", () => { say(q.hint[Math.min(S.h[k], 2)]); S.h[k] = Math.min(3, S.h[k] + 1); redraw("#hint"); });
  if ($("skip")) on("skip", () => win("・答えを見た"));
  on("check", () => { if ([...SEATS].every((c) => S.seat[c] === q.ans[c])) return win(""); S.m[k]++; say(`${k ? "エーフィ" : "グレイシア"}：どこかがちがうみたい。ひとりずつ、言葉と見くらべて。`); redraw("#check"); });
};
const wireCup = (s) => {
  $("r").addEventListener("input", (e) => { S.lv = +e.target.value; $("lv").textContent = wari(S.lv); document.querySelector(".cup").outerHTML = cup(S.lv, s === "cup2" ? S.a.cup : null); save(); });
  on("set", () => { S.a[s === "cup" ? "cup" : "real"] = S.lv; note(`${s === "cup" ? "予想" : "本物"}の高さ：${wari(S.lv)}`); go(s === "cup" ? "guess" : "melt"); });
  if ($("none")) on("none", () => go(S.tb ? "end2" : "title"));
  if ($("notyet")) on("notyet", () => go("title"));
};

const WIRE = {
  title() {
    if ($("cont")) on("cont", () => { S.scene = S.back; S.back = null; S.i = TALK[S.scene] ? Math.min(S.bi || 0, seen(S.scene).length - 1) : 0; draw(); });
    all("[data-env]", (b) => b.addEventListener("click", () => { const n = b.dataset.env; if (S.open.includes(n)) return go(ENV[n - 1][2]); S.lock = n; S.lost = 0; go("lock"); }));
  },
  kit() { on("kitok", () => { S.kit = 1; go("title"); }); },
  // 3秒押しつづけると、画面が凍って話が始まる
  // 絵（場面の絵か、グレイシアの顔の絵）があるときは、押しているあいだに霜の中からあらわれ、少し見せてから進む
  paw() {
    const h = $("hold"), f = $("frost"), src = pawPic(); let t0 = 0, id = 0, done = 0;
    f.innerHTML = src ? `<img src="${src}" alt="">` : ""; f.classList.toggle("pic", !!src);
    const stop = () => { cancelAnimationFrame(id); t0 = 0; h.style.setProperty("--p", 0); f.style.opacity = 0; f.style.setProperty("--p", 0); if ($("holdt")) $("holdt").textContent = "指をはなさずに、3つ数えて。"; };
    const step = () => { if (!h.isConnected) return stop(); const p = Math.min(1, (performance.now() - t0) / 3000); h.style.setProperty("--p", p); f.style.opacity = p; f.style.setProperty("--p", p); $("holdt").textContent = ["ひとつ……", "ふたつ……", "みっつ……"][Math.min(2, Math.floor(p * 3))]; if (p >= 1) { if (!src) { stop(); return go("hello"); } done = 1; t0 = 0; setTimeout(() => { if (h.isConnected) { stop(); go("hello"); } else stop(); }, 1800); return; } id = requestAnimationFrame(step); };
    const start = () => { if (t0 || done) return; t0 = performance.now(); id = requestAnimationFrame(step); };
    h.addEventListener("pointerdown", (e) => { h.setPointerCapture?.(e.pointerId); start(); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => h.addEventListener(n, () => { if (t0) stop(); }));
    h.addEventListener("contextmenu", (e) => e.preventDefault());
    h.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") start(); });
    h.addEventListener("keyup", () => { if (t0) stop(); });
  },
  q0: () => wireSeats(0),
  q1: () => wireSeats(1),
  mirror() {
    const win = (x = "") => { first("mirror", 0, how(S.mm, S.mh) + x); go("sun"); };
    on("hint", () => { if (S.mh >= 3) return win("・答えを見た"); keep(() => { say(MIRROR[S.mh]); S.mh++; }); });
    submit((raw) => { const a = kana(raw); if (!a) return; if (a === "たいよう") return win(); keep(() => { S.mm++; say("エーフィ：もう一度、窓の中の文字を見て。"); }); });
  },
  lock() {
    submit((raw) => { const a = kana(raw); if (!a) return; if (a === PASS[S.lock]) { S.open.push(S.lock); return go(ENV[S.lock - 1][2]); } S.msg = "まだ、ひらかないみたい。封筒の中の合言葉を、見くらべてみて。"; draw(); });
    on("lost", () => { if (S.lost) { S.lost = 0; S.open.push(S.lock); return go("found"); } S.lost = 1; S.msg = "かばんの中も、もう一度だけ見てみよう。封筒は、大事な目じるしだから。"; draw(); });
  },
  gps() { on("seek", seek); },
  cup: () => wireCup("cup"),
  cup2: () => wireCup("cup2"),
  fold() {
    const win = (x) => { first("fold", 0, how(S.fm, S.fh) + x); go("glow"); };
    if (!S.t.fold) { S.t.fold = Date.now(); save(); }
    on("hint", () => { if (S.fh >= 3) return win("・答えを見た"); keep(() => { say(FOLD[S.fh]); S.fh++; }); });
    submit((raw) => { const a = kana(raw); if (!a) return; if (a === "ゆきあかり") return win(""); keep(() => { S.fm++; say("ブラッキー：……ちがうな。まだ、半分しか見ていない。"); }); });
  },
  d1() {
    const at = (k) => document.querySelector(`[data-cell="${k}"]`);
    all("[data-fix]", (x) => x.addEventListener("click", () => { S.tc = 0; S.msg = ""; draw(); at(x.dataset.fix).focus(); at(x.dataset.fix).select(); }));
    if (S.tc) return on("pass1", () => { S.pc = Object.fromEntries(CELLS.map(([k]) => [k, cell(k, S.tk[k])])); S.num = pcode(S.pc); S.tc = 0; sound("gate"); go("voices"); });
    all("[data-cell]", (x) => x.addEventListener("input", () => { S.tk[x.dataset.cell] = x.value; save(); }));
    on("nonum", () => { if (S.lost) { S.lost = 0; S.pc = null; S.num = ""; sound("gate"); return go("voices"); } S.lost = 1; S.msg = "家の人に、予備のきっぷをもらおう。スマホの「旅の答えを見る」を見ながら、書きなおせるよ。"; draw(); });
    $("f").addEventListener("submit", (e) => {
      e.preventDefault();
      const bad = CELLS.map(([k]) => k).filter((k) => cell(k, S.tk[k]) == null), hole = bad.find((k) => !String(S.tk[k] || "").trim());
      if (!bad.length) { S.tc = 1; S.msg = ""; draw(); scrollTo(0, 0); return $("pass1").focus({ preventScroll: true }); }
      const k = hole || bad[0];
      S.msg = hole ? "サンダース：空いているマスがあるぞ。答えなかった問いは、×を入れてくれ！" : "サンダース：その番号は、選べる答えの中にないぞ。もう一度、きっぷを見てくれ！";
      draw(); at(k).focus(); at(k).select();
    });
  },
  d2() {
    const W = S.w.d2, win = (x = "") => { first("d2", W.t, how(W.m, W.h) + x); sound("gate"); go("way"); };
    all("[data-who]", (b) => b.addEventListener("click", () => { const w = b.dataset.who; S.msg = ""; S.pick = S.pick === w ? null : w; redraw(`[data-who="${w}"]`); }));
    all("[data-place]", (b) => b.addEventListener("click", () => {
      const i = +b.dataset.place; S.msg = "";
      if (S.pick) { if (S.put[S.pick] !== i && at(i).length > 1) S.msg = "そこは、もう2匹いるよ。"; else { S.put[S.pick] = i; S.pick = null; } }
      else if (at(i).length) at(i).forEach((w) => delete S.put[w]); else S.msg = "先に、下の名前をえらぼう。";
      redraw(`[data-place="${i}"]`);
    }));
    on("hint", () => { say(D2.hint[Math.min(W.h, 2)]); W.h = Math.min(3, W.h + 1); redraw("#hint"); });
    if ($("skip")) on("skip", () => win("・答えを見た"));
    on("check", () => { if (D2.place.every(([, o], i) => o.every((w) => S.put[w] === i))) return win(); W.m++; say("グレイシア：どこかがちがうみたい。消印の絵を、もう一度見て。"); redraw("#check"); });
  },
  d3() { $("off").addEventListener("input", (e) => { let v = +e.target.value; if (Math.abs(v) <= 3) v = 0; S.off = v; $("slide").setAttribute("transform", `translate(${v} 0)`); save(); }); },
  when() {
    on("slept", () => { S.sentAt = S.due = Date.now(); S.posted = S.sent = 1; go("morning"); });
    on("now", () => { S.day = 1; go("sent"); });
  },
  night2() { if ($("unsent")) on("unsent", () => { S.sentAt = S.due = null; S.sent = S.day = 0; go("mail"); }); },
  again() { on("twice", () => { S.twice = 1; go("how"); }); },
  read() { if ($("help")) on("help", () => { S.rh = (S.rh || 0) + 1; draw(); }); },
};

// ---------------- 雪の気配（GPS） ----------------
const spotPark = () => GEO.readParks([{ id: "spot", points: [SET.spot] }]).parks;   // 大人用メニューで入れた目的地
let seeking = null;
const stopSeek = () => { if (seeking) { seeking.stop(); clearTimeout(seeking.slow); seeking = null; } S.g = 0; };
function seek() {
  const here = () => S.scene === "gps", done = (msg) => { stopSeek(); if (!here()) return; if (!msg) return go("arrive"); S.gf = 1; say(msg); draw(); };
  stopSeek(); S.g = 1; S.msg = MORE.gps.wait; draw();
  // 目的地が入っていないときは、位置を調べずに進む（あとの年に遊び直すときも、ここで止まらない）
  if (!SET.spot) { const t = setTimeout(() => done(""), 1600); seeking = { stop: () => clearTimeout(t) }; return; }
  if (!GEO.usable(navigator, window)) return done(MORE.gps.failed);
  const c = GEO.check({
    cfg: GPS, geo: navigator.geolocation, found: [], parks: spotPark(),
    onDone: (d) => done(d.result === "found" ? "" : d.result === "none" ? MORE.gps.none : d.result === "unclear" ? MORE.gps.unclear : MORE.gps.failed),
  });
  seeking = { stop: () => c.stop(), slow: setTimeout(() => { if (here()) { S.gf = 1; S.msg = MORE.gps.slow; draw(); } }, 12000) };
}

// 手紙を待つ画面を出したまま朝になったとき、続きのボタンを出す
const wake = () => { if (!document.hidden && dawn() && ((S.scene === "night2" && !$("pass")) || (S.scene === "title" && S.sent && !S.read)) && !document.querySelector("dialog[open]")) draw(); };
document.addEventListener("visibilitychange", wake); addEventListener("pageshow", wake); setInterval(() => { if (S.scene === "night2") wake(); }, 30000);

// ---------------- 上のボタンと、会話の記録 ----------------
on("homeBtn", () => { stopSeek(); if (/^end/.test(S.scene)) S.back = null; else if (!["lock", "kit", "title", "tick", "pcgo", "cup", "cup2"].includes(S.scene)) { S.back = S.scene; S.bi = S.i; } if (S.scene === "cup") S.tb = 0; S.msg = ""; S.scene = "title"; draw(); scrollTo(0, 0); });
on("logBtn", () => { $("logBody").innerHTML = S.log.map((l) => `<p>${l}</p>`).join(""); $("log").showModal(); $("log").scrollTop = 1e6; });
on("logClose", () => $("log").close());

// 音のON/OFF（パソコンだけ）。場面の音と、エンディングの曲をまとめて切りかえる
if (PC) {
  const show = () => { $("sndBtn").textContent = SET.mute ? "🔇 音：OFF" : "🔊 音：ON"; $("sndBtn").setAttribute("aria-pressed", String(!SET.mute)); };
  on("sndBtn", () => { SET.mute = !SET.mute; store(SETKEY, SET); show(); Song.sync(300); }); show();
}

// ---------------- 始める ----------------
// iPhoneのSafariでひらいたときは、アイコンの置き方だけを出す（記録がSafariとアイコンに分かれるのを防ぐ）
const needIcon = () => !PC && navigator.standalone === false && !SET.browser;
// 端末に保存した絵が読めたとき、変わったときに、描き直す
const artOn = () => Art.change(() => { document.body.classList.toggle("hasart", Art.count() > 0); if (PC) Stage.redraw(); const a = $("ans"), v = a?.value, f = a && document.activeElement === a; draw(); if (a && $("ans")) { $("ans").value = v; if (f) $("ans").focus({ preventScroll: true }); } });
function boot() {
  const x = load(KEY, null), OLD = { faint: "came", copy: "read", rec: PC ? "fin" : "title" };   // ver 1.2 までの場面の名前
  if (x) { x.scene = OLD[x.scene] || x.scene; x.back = OLD[x.back] || (/^end/.test(x.back) ? null : x.back); }
  S = x && (TALK[x.scene] || (V[x.scene] && x.scene !== "setup")) ? { ...fresh(), ...x, g: 0 } : fresh();
  if (S.scene === "gps") S.msg = "";
  if (needIcon()) S = { ...fresh(), scene: "setup" };
  if (PC) Stage.mount($("stage"));
  draw();
  artOn(); Art.load();
}
