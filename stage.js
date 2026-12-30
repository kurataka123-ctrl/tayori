/* ================================================================
   stage.js ― パソコンの左側に出る、帰り道と家の絵
   ----------------------------------------------------------------
   ・家の中の絵は、ふだんは作り物の家です。大人用メニューで「家の地図のファイル」を読みこむと、
     本当の家の地図に変わります。そのファイルはパソコンの中だけに残し、このリポジトリには入れません。
   ・位置は、絵の左上を 0、右下を 1 とした割合で書きます。
   ================================================================ */
const Stage = (() => {
  const W = 800, H = 640, MAP = { x: 88, y: 270, w: 680, h: 340 };
  const NAMES = ["サンダース", "ニンフィア", "ブースター", "シャワーズ", "エーフィ", "ブラッキー", "リーフィア", "グレイシア", "イーブイ"];

  // 作り物の家（どこの家でもない、2階建ての絵）
  const room = (x, y, w, h, c, items) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="#8a6f4d" stroke-width="5"/>` + items.map(([t, ix, iy, s]) => `<text x="${x + ix}" y="${y + iy}" font-size="${s}">${t}</text>`).join("");
  const GENERIC = {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 340" width="680" height="340" font-family="sans-serif"><path d="M8 84L340 6L672 84Z" fill="#7c4a3a"/>${room(28, 84, 200, 112, "#dfe7f5", [["🛏️", 20, 98, 52], ["🪟", 120, 58, 40]])}${room(228, 84, 220, 112, "#f3e3c4", [["📚", 24, 98, 40], ["🧸", 140, 98, 36]])}${room(448, 84, 204, 112, "#d9ecf2", [["🛁", 110, 98, 52]])}${room(28, 196, 150, 136, "#ead9bd", [["👟", 14, 124, 30]])}${room(178, 196, 270, 136, "#f6e8cc", [["🛋️", 24, 122, 54], ["📺", 190, 118, 44]])}${room(448, 196, 204, 136, "#efe0c6", [["🍳", 24, 118, 40], ["🍽️", 128, 118, 40]])}</svg>`,
    door: [0.045, 0.86],
    marks: { サンダース: [0.14, 0.74], ニンフィア: [0.45, 0.72], ブースター: [0.78, 0.7], シャワーズ: [0.74, 0.42], エーフィ: [0.42, 0.42], ブラッキー: [0.24, 0.42], リーフィア: [0.93, 0.72], グレイシア: [0.55, 0.72], イーブイ: [0.58, 0.42] },
  };
  const okPack = (p) => p && p.kind === "tayori-ie" && typeof p.svg === "string" && p.svg.startsWith("<svg") && Array.isArray(p.door) && NAMES.every((n) => p.marks && Array.isArray(p.marks[n]) && p.marks[n].every(Number.isFinite));

  let el = null, pack = GENERIC, mode = "";
  const at = ([x, y]) => [MAP.x + x * MAP.w, MAP.y + y * MAP.h];

  // とびらの前で待つ場所。g：ひらいたとびらの数
  const wait = (i, g) => { const [cx, cy] = [[690, 176], [462, 196], [238, 218]][Math.min(g, 2)]; return [cx + (i % 5) * 34 - 68, cy + Math.floor(i / 5) * 32 - 14]; };

  const drawMap = () => {
    const [dx, dy] = at(pack.door), road = `M790 190C640 158 520 236 400 214S150 214 74 252Q40 280 44 ${dy - 40}Q46 ${dy} ${dx} ${dy}`;
    const [g1, g2, g3] = [[576, 186], [350, 208], [46, Math.min(dy - 34, 440)]];
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="雪の道の先に、家がある">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0a2536"/><stop offset="1" stop-color="#2d6a86"/></linearGradient>
<linearGradient id="dawnsky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2f7ea2"/><stop offset="1" stop-color="#fbd2b4"/></linearGradient><clipPath id="mapclip"><rect x="${MAP.x}" y="${MAP.y}" width="${MAP.w}" height="${MAP.h}" rx="16"/></clipPath><filter id="soft"><feGaussianBlur stdDeviation="16"/></filter></defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/><rect class="lit" width="${W}" height="${H}" fill="url(#dawnsky)"/>
<rect y="-400" width="${W}" height="401" fill="#0a2536"/><rect class="lit" y="-400" width="${W}" height="401" fill="#2f7ea2"/><rect y="${H - 1}" width="${W}" height="400" fill="#cfe6ec"/>
<g class="mt"><path d="M190 172L342 38Q360 26 378 38L540 172Z" fill="#7d93a3"/><path d="M286 88L342 38Q360 26 378 38L436 88L408 80L384 102L360 78L334 104L314 82Z" fill="#fff"/><path class="smoke" d="M362 26q-10-12 4-20t2-16" stroke="#dbe8ec" stroke-width="6" stroke-linecap="round" fill="none"/><g class="cloud" fill="#e4eef1"><ellipse cx="330" cy="62" rx="96" ry="20"/><ellipse cx="410" cy="82" rx="80" ry="17"/></g></g>
<path d="M0 158Q180 128 400 154T800 136V${H}H0Z" fill="#dff0f4"/><path d="M0 236Q240 208 520 244T800 232V${H}H0Z" fill="#cfe6ec"/>
<path d="${road}" fill="none" stroke="#a9c6cf" stroke-width="20" stroke-linecap="round" stroke-dasharray="2 26"/><path class="path" d="${road}" pathLength="100" fill="none" stroke="#ffd76a" stroke-width="16" stroke-linecap="round"/>
<g class="map"><rect x="${MAP.x - 6}" y="${MAP.y - 6}" width="${MAP.w + 12}" height="${MAP.h + 12}" rx="20" fill="#fffdf6"/><image x="${MAP.x}" y="${MAP.y}" width="${MAP.w}" height="${MAP.h}" clip-path="url(#mapclip)" href="data:image/svg+xml;charset=utf-8,${encodeURIComponent(pack.svg)}"/><rect class="night" x="${MAP.x}" y="${MAP.y}" width="${MAP.w}" height="${MAP.h}" rx="16" fill="#0b2b40"/>
<g class="fog" clip-path="url(#mapclip)"><rect x="${MAP.x}" y="${MAP.y}" width="${MAP.w}" height="${MAP.h}" fill="#eef7f9" opacity=".62"/><g filter="url(#soft)" fill="#fff" opacity=".8">${[[60, 300, 130, 60], [250, 60, 170, 60], [430, 250, 190, 70], [640, 80, 130, 70], [330, 170, 150, 40]].map(([x, y, a, b]) => `<ellipse cx="${MAP.x + x}" cy="${MAP.y + y}" rx="${a}" ry="${b}"/>`).join("")}</g></g></g>
<g class="drift"><path d="M${MAP.x - 30} ${dy + 34}q8-70 46-66q40 6 44 66z" fill="#fff" stroke="#cfe3e9" stroke-width="3"/></g>
${[g1, g2, g3].map(([x, y], i) => `<g class="gt" data-g="${i}" transform="translate(${x} ${y})"><path class="leaf" d="M-24 -62h48v62h-48z" fill="#5d9fb0"/><path d="M-28 4V-66H28V4" fill="none" stroke="#f2fbfc" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/><path d="M-34 -70q34 -14 68 0" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"/><text class="num" y="-20" font-size="30" font-weight="900" text-anchor="middle" fill="#fff">${i + 1}</text></g>`).join("")}
${NAMES.map((n) => `<g class="ch" data-n="${n}"><g class="in"><circle r="19" fill="${WHO[n][1]}" stroke="#fff" stroke-width="3"/>${faceSvg(n, 0, 0, 46, `<text y="8" font-size="22" text-anchor="middle">${WHO[n][0]}</text>`)}</g></g>`).join("")}
<g class="snow" fill="#fff">${[...Array(34).keys()].map((i) => `<circle cx="${(i * 137) % 800}" cy="${(i * 71) % 620}" r="${1.6 + (i % 3)}" style="animation-delay:${-(i * 0.7) % 14}s"/>`).join("")}</g></svg>`;
  };

  return {
    names: NAMES, okPack,
    mount(node, p) { el = node; pack = okPack(p) ? p : GENERIC; mode = ""; },
    redraw() { mode = ""; },
    custom: () => pack !== GENERIC,
    // 左側いっぱいに出す1枚の絵。src が空なら片づける。絵は切り取らず、余白は同じ絵をぼかしてうめる
    cover(src) {
      let c = document.getElementById("cover");
      if (!src) { c?.remove(); return; }
      if (c?.dataset.src === src) return;
      c?.remove(); c = document.createElement("div"); c.id = "cover"; c.dataset.src = src;
      c.innerHTML = `<img src="${src}" alt=""><img src="${src}" alt="8匹とイーブイが、家に帰ってきた絵">`; el.append(c); c.getBoundingClientRect(); c.classList.add("on");
    },
    letter() { this.cover(""); if (mode === "letter") return; mode = "letter"; el.className = "letter"; el.innerHTML = heroPic(); },
    // o：g＝ひらいたとびらの数、home＝帰ってきた人、mt＝山を出すか、asama＝山の見え方、lit＝朝になったか、say＝話している人
    show(o) {
      const first = mode !== "map";
      if (first) { mode = "map"; drawMap(); }
      const s = el.firstElementChild, home = o.home || [];
      el.className = `map g${o.g}${o.lit ? " lit" : ""}${o.mt ? " mt" : ""}${o.asama === 1 ? " cloudy" : ""}`;
      s.setAttribute("aria-label", o.lit ? "明かりのついた家に、8匹とイーブイが帰ってきた" : `雪の道の先に、家がある。ひらいたとびらは${o.g}つ`);
      s.querySelectorAll(".gt").forEach((g, i) => g.classList.toggle("open", i < o.g));
      s.querySelector(".path").style.strokeDashoffset = 100 - [0, 30, 58, 100][Math.min(3, o.g)];
      s.querySelector(".fog").style.opacity = o.lit ? Math.max(0, 0.8 - home.length * 0.1) : 1;
      s.querySelector(".night").style.opacity = o.lit ? Math.max(0, 0.3 - home.length * 0.04) : 0.35;
      NAMES.forEach((n, i) => {
        const g = s.querySelector(`[data-n="${n}"]`), [x, y] = home.includes(n) ? at(pack.marks[n]) : wait(i, o.g);
        if (first) g.style.transition = "none";
        g.style.transform = `translate(${x}px,${y}px)`;
        if (first) { g.getBoundingClientRect(); g.style.transition = ""; }
        g.classList.toggle("say", n === o.say);
      });
    },
  };
})();
