/* ================================================================
   adult.js ― 大人用のメニューと、圏外用の保存
   ----------------------------------------------------------------
   ・ひらき方：画面の下の「ver 1.0」を、続けて5回押す。
   ・目的地の位置と、家の地図のファイルは、この端末の中だけに残す。どこにも送らない。
   ================================================================ */
let taps = [];
function wireVer(b) {
  b.addEventListener("click", () => { const n = Date.now(); taps = [...taps.filter((t) => n - t < 3000), n]; if (taps.length >= 5) { taps = []; openAdult(); } });
}

// ---------------- 圏外用の保存 ----------------
const canSW = "serviceWorker" in navigator && location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname);
let swReg = null;
// 新しい版が届いていたら、最初の画面にいるときだけ切りかえる（遊んでいる途中では切りかえない）
const calm = () => (["title", "setup"].includes(S.scene) || (PC && S.scene === "letter" && !S.log.length)) && !document.querySelector("dialog[open]");
function trySwitch() { if (swReg?.waiting && calm()) swReg.waiting.postMessage("switch"); }
if (canSW) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((r) => {
    swReg = r; trySwitch();
    r.addEventListener("updatefound", () => { const w = r.installing; w?.addEventListener("statechange", () => { if (w.state === "installed") trySwitch(); }); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden && navigator.onLine) r.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (had) location.reload(); });
  navigator.storage?.persist?.().catch(() => {});
}
async function offlineState() {
  if (!canSW || !("caches" in window)) return "このひらき方では、圏外用の保存は使えません。";
  try {
    const c = await caches.open(CACHE), n = (await Promise.all(FILES.map((f) => c.match(f)))).filter(Boolean).length;
    const live = navigator.serviceWorker.controller;
    return n === FILES.length && live ? `できています（${n}/${FILES.length}）。圏外でもひらけます。` : `まだです（${n}/${FILES.length}）。電波のある所で、少し待ってからひらき直してください。`;
  } catch { return "調べられませんでした。"; }
}

// ---------------- 大人用のメニュー ----------------
const JUMPS = PC
  ? [["手紙の言葉", "letter"], ["ひらいた", "snowed"], ["改札", "d1"], ["改札のあと", "voices"], ["とびら2", "d2"], ["とびら3", "d3"], ["ただいま", "finale"], ["最後の封筒", "gift"], ["おしまい", "fin"]]
  : [["ぬいぐるみ", "doll"], ["座席", "q0"], ["うしろの列", "q1"], ["トンネル", "tun"], ["浅間山", "asama"], ["雪の気配", "gps"], ["雪の坂", "arrive"], ["雪の筒", "cup"], ["旅の部屋", "dark"], ["夜の紙", "fold"], ["帰りの列車", "home"], ["宛先", "post"], ["手紙を出す", "mail"], ["次の朝", "morning"], ["パソコンへ", "pcgo"]];
const spotText = () => (SET.spot ? "入っています：" + SET.spot : "入っていません。このままだと、位置を調べずに進みます。");

function openAdult() {
  const d = $("adult");
  d.innerHTML = `<h2 tabindex="-1" autofocus>大人用のメニュー</h2><p class="small">先の場面の名前が出ます。遊ぶ人には見せないでください。</p>
<h3>圏外の準備</h3><p id="aoff">調べています……</p>
${PC ? `<h3>家の地図</h3><p id="amap">${Stage.custom() ? "本当の家の地図を使っています。" : "作り物の家の絵を使っています。"}</p><p class="small">「家の地図」のファイルを選ぶと、このパソコンの中だけに保存します。</p><div class="stack"><input type="file" id="afile" accept=".json,application/json" aria-label="家の地図のファイル"><button class="sub" id="amapno">作り物の絵にもどす</button></div>
<h3>音</h3><div class="stack"><button class="sub" id="asnd">音を鳴らしてみる</button></div>`
    : `<h3>雪の気配の目的地</h3><p id="aspot">${spotText()}</p><p class="small">地図アプリでスキー場を長押しして、出てきた「緯度, 経度」を貼ります。この端末の中だけに保存します。目的地から${GPS.radius}m以内で見つかります。</p>
<div class="stack"><input id="ain" aria-label="緯度, 経度" placeholder="緯度, 経度" autocomplete="off"><button class="sub" id="aset">この位置を入れる</button><button class="sub" id="anow">いまいる場所を入れる（ためす用）</button><button class="sub" id="atest">いまの位置で判定をためす</button><button class="sub" id="adel">目的地を消す</button></div><p id="ares" class="reply" role="status"></p>
<h3>封筒の合言葉</h3><p>2番：${PASS[2]}　3番：${PASS[3]}　4番：${PASS[4]}</p>`}
<h3>場面をえらぶ</h3><p class="small">ためしたあとは、下の「記録を消す」を押してから渡してください。</p><div class="jump">${JUMPS.map(([t, g]) => `<button class="sub" data-jump="${g}">${t}</button>`).join("")}</div>
<h3>きっぷの番号を読む</h3><form id="dec" class="stack"><input id="num" aria-label="記録の番号" placeholder="02-1-……" autocomplete="off" autocapitalize="characters"><button class="sub">答えを見る</button></form><p id="out" class="reply" role="status"></p>
${!PC && navigator.standalone === false ? `<h3>ためす用</h3><div class="stack"><button class="sub" id="abrw">${SET.browser ? "アイコンの案内を出す" : "アイコンなしで、このまま遊ぶ"}</button></div>` : ""}
<h3>キャラクターの絵</h3><div id="aart"></div>
<h3>旅の記録</h3><p class="small">選んだ答えと、かかった時間です。先の場面の名前も出ます。</p><div class="slip" id="recs">${recText().split("\n").map((x) => `<p>${x}</p>`).join("")}</div><div class="stack"><button class="sub" id="copy">記録をコピー</button>${navigator.share ? '<button class="sub" id="share">記録を共有</button>' : ""}</div><p id="recmsg" class="small" role="status"></p>
<h3>記録を消す</h3><p class="small">遊んだ記録だけを消して、最初の画面にもどします。${PC ? "家の地図" : "目的地"}と、保存した絵は残ります。消した記録は、もどせません。</p><div class="stack"><button class="sub danger" id="awipe">記録を消す</button><button id="aclose">とじる</button></div>`;
  d.showModal(); d.scrollTop = 0;
  offlineState().then((t) => { if ($("aoff")) $("aoff").textContent = t; });
  on("aclose", () => { stopTest(); d.close(); trySwitch(); });
  d.querySelectorAll("[data-jump]").forEach((b) => b.addEventListener("click", () => { stopTest(); d.close(); if (!PC) S.kit = 1; go(b.dataset.jump); }));
  $("dec").addEventListener("submit", (e) => { e.preventDefault(); const x = decode($("num").value); $("out").innerHTML = x ? x.map((y) => y[2]).join("<br>") : "番号がちがうようです。もう一度、見くらべてください。"; });
  on("copy", async () => { try { await navigator.clipboard.writeText(recText()); $("recmsg").textContent = "コピーしました。"; } catch { $("recmsg").textContent = "コピーできませんでした。画面の文字を長押ししてください。"; } });
  if ($("share")) on("share", () => navigator.share({ text: recText() }).catch(() => {}));
  on("awipe", (e) => {
    const b = e.currentTarget;
    if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = S.log.length ? `本当に消しますか？　会話${S.log.length}件の記録が消えます` : "本当に消しますか？"; return; }
    stopTest(); localStorage.removeItem(KEY); S = fresh(); d.close(); if (needIcon()) S.scene = "setup"; draw(); scrollTo(0, 0);
  });
  if ($("abrw")) on("abrw", () => { SET.browser = !SET.browser; store(SETKEY, SET); d.close(); boot(); });
  Art.menu($("aart"), "sub", !PC && navigator.standalone === false ? "いまはSafariでひらいています。旅で使うのはアイコンのほうなので、ホーム画面の「たより」からひらいて、絵を入れてください。" : "", "tayori");
  if (PC) wireMap(d); else wireSpot();
}

function wireMap(d) {
  $("afile").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    let p = null; try { p = JSON.parse(await f.text()); } catch { /* 下で知らせる */ }
    if (!Stage.okPack(p)) { $("amap").textContent = "このファイルは、家の地図として読めませんでした。"; return; }
    const ok = store(MAPKEY, p); Stage.mount($("stage"), p); stage();
    $("amap").textContent = ok ? "本当の家の地図に変えました。" : "地図は変わりましたが、保存できませんでした。ひらき直すと、もとにもどります。";
  });
  on("amapno", () => { localStorage.removeItem(MAPKEY); Stage.mount($("stage"), null); stage(); $("amap").textContent = "作り物の家の絵を使っています。"; });
  on("asnd", () => sound("end"));
}

let testing = null;
const stopTest = () => { testing?.stop(); testing = null; };
function wireSpot() {
  const res = (t) => { if ($("ares")) $("ares").textContent = t; };
  const put = (v) => { SET.spot = v; store(SETKEY, SET); $("aspot").textContent = spotText(); };
  const km = (m) => (m >= 1000 ? (m / 1000).toFixed(1) + "km" : Math.round(m) + "m");
  on("aset", () => { const p = GEO.parsePoint($("ain").value.normalize("NFKC").replace(/[()]/g, "").replace("、", ",")); if (!p) return res("読めませんでした。「35.68, 139.76」のような形で入れてください。"); put(`${p.lat},${p.lon}`); $("ain").value = ""; res("目的地を入れました。"); });
  on("adel", () => { delete SET.spot; store(SETKEY, SET); $("aspot").textContent = spotText(); res("目的地を消しました。"); });
  const bad = (e) => res(e?.code === 1 ? "位置情報が許可されていません。iPhoneの「設定」で、位置情報サービスとSafariの許可を見てください。" : "位置を測れませんでした。空の見える所で、もう一度ためしてください。");
  on("anow", () => { if (!GEO.usable(navigator, window)) return bad(); res("測っています……"); navigator.geolocation.getCurrentPosition((p) => { put(`${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`); res(`いまいる場所を入れました（精度 ±${Math.round(p.coords.accuracy)}m）。旅の前に、スキー場の位置に入れかえてください。`); }, bad, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }); });
  on("atest", () => {
    if (!SET.spot) return res("先に、目的地を入れてください。");
    if (!GEO.usable(navigator, window)) return bad();
    stopTest(); res("測っています……"); const t0 = Date.now(); let last = "";
    testing = GEO.check({ cfg: GPS, geo: navigator.geolocation, found: [], parks: spotPark(),
      onLog: (k, i) => { if (k === "reading") last = `目的地まで約${km(i.obs.distance)}、精度 ±${Math.round(i.obs.accuracy)}m`; },
      onDone: (d) => { const s = ((Date.now() - t0) / 1000).toFixed(0); if (d.result === "error") return bad(d); res(`結果：${{ found: "見つかった", none: "遠い（範囲の外）", unclear: "位置がはっきりしない" }[d.result]}。${last}。${s}秒。`); } });
  });
}

if ($("pcver")) { $("pcver").textContent = "ver " + VERSION; wireVer($("pcver")); }
boot();
