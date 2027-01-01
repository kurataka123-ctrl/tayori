/* ================================================================
   pics.js ― 絵（SVG）。文は text.js、動かす仕組みは engine.js
   ----------------------------------------------------------------
   絵は、すべてこのゲームのために描いたものと絵文字です。公式の絵は、このリポジトリに入れません。
   端末に保存した絵があるときだけ、キャラクターの絵文字の代わりに出します（art.js）。
   ================================================================ */

// 夜の便り（PAPER）と、重なる窓（OKA）の線。印刷した紙と同じ形なので、変えない
const PAPER = {
  A: '<g transform="translate(30 4) scale(0.58)"><path d="M56 11C63 36 61 70 40 92"/></g><g transform="translate(94 4) scale(0.58)"><path d="M24 29L74 22"/><path d="M20 47L80 39"/><path d="M31 67C26 88 48 91 71 88"/></g><g transform="translate(2 65) scale(0.58)"><path d="M67 40C61 66 38 89 24 82C12 73 30 48 57 47C85 47 92 65 81 78C75 85 67 89 58 91"/></g><g transform="translate(62 65) scale(0.58)"><path d="M42 11C38 42 28 66 14 88"/><path d="M73 28C81 36 87 46 89 57"/></g><g transform="translate(120 65) scale(0.58)"><path d="M31 16C25 34 25 50 31 64C32 57 35 52 39 48"/></g>',
  B: '<g transform="translate(30 4) scale(0.58)"><path d="M20 22C15 40 15 58 20 76C24 50 42 31 62 31C80 31 87 44 84 57C81 71 64 76 47 68"/></g><g transform="translate(94 4) scale(0.58)"><path d="M43 10C50 32 61 50 73 65C66 61 58 60 50 61"/></g><g transform="translate(2 65) scale(0.58)"><path d="M20 28L77 23"/><path d="M46 9C41 36 43 62 53 83"/></g><g transform="translate(62 65) scale(0.58)"><path d="M14 36C33 33 52 28 58 33C66 41 58 72 50 84C46 90 40 87 34 82"/></g><g transform="translate(120 65) scale(0.58)"><path d="M66 13C75 40 72 73 47 92"/></g>',
  F: '<path d="M5.5 58.9L10.6 58.9M6.8 56.7L9.3 61.1M9.3 56.7L6.8 61.1M12.3 39.2L16.4 39.2M13.3 37.4L15.4 40.9M15.4 37.4L13.3 40.9M3.1 8.6L6.0 8.6M3.9 7.3L5.3 9.9M5.3 7.3L3.9 9.9M166.9 26.6L171.5 26.6M168.1 24.6L170.3 28.5M170.3 24.6L168.1 28.5M160.3 43.8L165.2 43.8M161.5 41.6L164.0 46.0M164.0 41.6L161.5 46.0M170.9 57.4L174.7 57.4M171.9 55.8L173.8 59.1M173.8 55.8L171.9 59.1M9.8 21.1L14.9 21.1M11.1 18.9L13.6 23.3M13.6 18.9L11.1 23.3M6.0 30.7L8.6 30.7M6.7 29.5L8.0 31.8M8.0 29.5L6.7 31.8M16.9 11.5L21.8 11.5M18.1 9.4L20.6 13.7M20.6 9.4L18.1 13.7M171.2 6.9L175.2 6.9M172.2 5.2L174.2 8.7M174.2 5.2L172.2 8.7M156.4 31.7L161.5 31.7M157.6 29.5L160.2 33.9M160.2 29.5L157.6 33.9M19.7 58.0L23.3 58.0M20.6 56.4L22.4 59.5M22.4 56.4L20.6 59.5M174.2 18.6L178.7 18.6M175.4 16.7L177.6 20.6M177.6 16.7L175.4 20.6M159.6 12.5L163.0 12.5M160.5 11.1L162.2 14.0M162.2 11.1L160.5 14.0M173.3 41.9L177.7 41.9M174.4 39.9L176.6 43.8M176.6 39.9L174.4 43.8M157.5 62.0L162.0 62.0M158.6 60.0L160.9 64.0M160.9 60.0L158.6 64.0M20.7 29.9L23.6 29.9M21.4 28.6L22.9 31.2M22.9 28.6L21.4 31.2M24.2 40.5L27.3 40.5M25.0 39.1L26.6 41.8M26.6 39.1L25.0 41.8" stroke-width=".7"/>',
};

const OKA = {
  A: '<g transform="translate(0 3) scale(0.6)"><path d="M18 34L62 30"/><path d="M72 18C80 23 86 30 90 38"/></g><g transform="translate(46 3) scale(0.6)"><path d="M42 11C38 42 28 66 14 88"/><path d="M73 28C81 36 87 46 89 57"/></g><g transform="translate(92 3) scale(0.6)"><path d="M40 12C48 14 55 17 61 21"/><path d="M42 64C54 58 58 66 58 76C58 88 72 88 86 84"/></g><g transform="translate(138 3) scale(0.6)"><path d="M31 16C25 34 25 50 31 64C32 57 35 52 39 48"/></g>',
  B: '<g transform="translate(0 3) scale(0.6)"><path d="M40 12C41 40 41 62 40 82C30 90 16 82 20 70C28 54 78 44 82 66C84 82 68 90 56 88"/></g><g transform="translate(46 3) scale(0.6)"><path d="M14 36C33 33 52 28 58 33C66 41 58 72 50 84C46 90 40 87 34 82"/></g><g transform="translate(92 3) scale(0.6)"><path d="M26 40C42 38 56 36 70 34C54 52 36 70 20 86"/></g><g transform="translate(138 3) scale(0.6)"><path d="M66 13C75 40 72 73 47 92"/></g>',
};
// キャラクターの顔。端末に絵があれば絵、なければ絵文字
const face = (n) => (Art.url(n) ? `<img class="art" src="${Art.url(n)}" alt="" draggable="false">` : WHO[n][0]);
const faceSvg = (n, x, y, s, text) => (Art.url(n) ? `<image href="${Art.url(n)}" x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}"/>` : text);

const INK = 'fill="none" stroke="#000" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"';
const INKPC = INK.replace("#000", "#ffe9c9").replace('"11"', '"9"');

const flake = (r, w, n = 6) => [...Array(n).keys()].map((k) => `<path d="M0 0V${-r}M${-r * 0.26} ${-r * 0.79}L0 ${-r * 0.53}L${r * 0.26} ${-r * 0.79}" transform="rotate(${(k * 360) / n})" stroke-width="${w}"/>`).join("");

// 最初の画面の絵：雪の積もった窓辺の封筒
const heroPic = () => `<svg id="hero" viewBox="0 0 400 270" role="img" aria-label="雪の積もった窓辺に置かれた、氷の結晶の封ろうの封筒">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#174f70"/><stop offset="1" stop-color="#f2b7a0"/></linearGradient></defs>
<rect width="400" height="270" fill="#092b3c"/><rect x="50" y="0" width="300" height="196" fill="url(#g)"/><circle cx="262" cy="150" r="27" fill="#ffe9c9"/>
<path d="M50 152Q120 104 196 146T350 134V196H50Z" fill="#7fb4c4"/><path d="M50 172Q140 140 230 172T350 164V196H50Z" fill="#e9f7f9"/>
<g stroke="#3b3a44" stroke-width="5" fill="none" stroke-linecap="round"><path d="M108 178Q112 120 98 66M107 120Q128 100 138 74M103 96Q86 80 80 58"/></g><g fill="#c97b5b"><ellipse cx="98" cy="62" rx="4" ry="8"/><ellipse cx="139" cy="70" rx="4" ry="8"/><ellipse cx="79" cy="54" rx="4" ry="8"/></g>
<g fill="#fff">${[[70, 30], [160, 44], [215, 24], [300, 60], [330, 22], [180, 96], [240, 84], [315, 108], [68, 112]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${2 + (i % 3)}"/>`).join("")}</g>
<path d="M194 0h12v196h-12zM50 82h300v9H50z" fill="#d9c3a4"/><path d="M40 0h12v200H40zM348 0h12v200h-12z" fill="#c4a983"/><path d="M20 196h360v22H20z" fill="#e4cfb1"/><path d="M20 218h360v10H20z" fill="#a98c68"/>
<path d="M130 232l12-6 140 0 10 6z" fill="#051d29"/><g transform="rotate(-4 205 180)"><rect x="130" y="134" width="150" height="94" rx="4" fill="#fffdf6"/><path d="M130 228l58-52M280 228l-58-52" stroke="#d8d2c0" stroke-width="2"/><path d="M130 136l75 58 75-58z" fill="#efe8d6"/><circle cx="205" cy="190" r="17" fill="#d2402d"/><g stroke="#fff" stroke-width="2.4" stroke-linecap="round">${[0, 60, 120].map((a) => `<path d="M205 180v20M201 183l4 3 4-3M201 197l4-3 4 3" fill="none" transform="rotate(${a} 205 190)"/>`).join("")}</g></g></svg>`;

// 持ちものの絵
const KITPIC = {
  pen: `<svg viewBox="0 0 52 38" aria-hidden="true"><path d="M8 30l4-9L36 3l7 8-24 18z" fill="#f0b93c" stroke="#8a6a1e" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 30l4-9 7 8z" fill="#f6e3c5" stroke="#8a6a1e" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 30l2-4 3 3z" fill="#17323d"/></svg>`,
  doll: `<svg viewBox="0 0 52 38" aria-hidden="true"><circle cx="26" cy="19" r="18" fill="#a9e4ee"/><path d="M26 5v28M14 12l24 14M38 12L14 26" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
  env: `<svg viewBox="0 0 52 38" aria-hidden="true"><rect x="1" y="1" width="50" height="36" rx="3" fill="#efe8d6" stroke="#9db4ba" stroke-width="2"/><path d="M2 3l24 18L50 3" fill="none" stroke="#b9ae94" stroke-width="2"/><circle cx="26" cy="21" r="6" fill="#d2402d"/></svg>`,
  white: `<svg viewBox="0 0 52 38" aria-hidden="true"><rect x="1" y="1" width="50" height="36" rx="3" fill="#ffffff" stroke="#9db4ba" stroke-width="2"/><g fill="none" stroke="#9db4ba" stroke-dasharray="3 2">${[6, 16, 26, 36].map((x) => `<rect x="${x}" y="8" width="8" height="9"/><rect x="${x}" y="20" width="8" height="9"/>`).join("")}</g><g fill="none" stroke="#a9cfd9" stroke-width="1">${[[3.5, 6], [48, 5], [47.5, 33], [4, 32], [25, 4.6], [26, 33.4]].map(([x, y]) => `<path d="M${x} ${y - 2.4}v4.8M${x - 2.1} ${y - 1.2}l4.2 2.4M${x + 2.1} ${y - 1.2}l-4.2 2.4"/>`).join("")}</g></svg>`,
  tube: `<svg viewBox="0 0 52 38" aria-hidden="true"><path d="M20 6h12v25q0 5-6 5t-6-5z" fill="none" stroke="#5d9fb0" stroke-width="2"/><rect x="17" y="1" width="18" height="6" rx="2" fill="#d2402d"/><path d="M27 13h5M27 19h5M27 25h5" stroke="#5d9fb0" stroke-width="1.6"/></svg>`,
};

// 雪の筒。n：水の高さ（1=5mL）、g：予想した高さ
const cup = (n, g) => {
  const y = (v) => 196 - v * 17;
  return `<svg class="cup" viewBox="0 0 200 212" aria-hidden="true"><path d="M78 ${y(n)}V190Q78 202 100 202T122 190V${y(n)}Z" fill="#6bb3ee"/><path d="M76 14V190Q76 204 100 204T124 190V14" fill="none" stroke="#f2fbfc" stroke-width="4"/><rect x="70" y="2" width="60" height="14" rx="4" fill="#d2402d"/>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => `<path d="M112 ${y(v)}h12" stroke="#f2fbfc" stroke-width="2"/><text x="132" y="${y(v) + 5}" font-size="13" fill="#c4e2e8">${v * 5}</text>`).join("")}<text x="156" y="${y(10) + 5}" font-size="13" fill="#c4e2e8">mL</text>${g ? `<path d="M66 ${y(g)}H128" stroke="#ffd76a" stroke-width="4" stroke-dasharray="8 6"/><text x="28" y="${y(g) + 5}" font-size="14" fill="#ffd76a">予想</text>` : ""}</svg>`;
};

// 夜の便りの紙。both：重ねた形
const foldPic = (both) => both
  ? `<svg viewBox="-4 -2 188 130" role="img" aria-label="2つの面を重ねた絵" ${INK}>${PAPER.A + PAPER.B + PAPER.F}</svg>`
  : `<svg viewBox="0 0 210 297" role="img" aria-label="上と下に、別々の線が描かれた紙" ${INK}><g transform="translate(15 157)">${PAPER.A + PAPER.F}</g><g transform="translate(15 140) scale(1 -1)">${PAPER.B + PAPER.F}</g><path d="M4 148.5H12M198 148.5H206" stroke-width="1"/></svg>`;

// 重なる窓。x：右の窓のずれ
const windowsPic = (x) => `<svg viewBox="-75 0 330 66" role="img" aria-label="半分ずつの線が描かれた、2枚の窓" ${INKPC}><g>${OKA.A}</g><g id="slide" transform="translate(${x} 0)" opacity=".85">${OKA.B}</g></svg>`;

const gatePic = () => `<svg class="gate" viewBox="0 0 360 130" role="img" aria-label="雪の中で閉じている改札"><rect width="360" height="130" rx="10" fill="#092b3c"/><path d="M0 104Q90 92 180 102T360 96V130H0Z" fill="#dff0f4"/><rect x="82" y="14" width="196" height="28" rx="5" fill="#f2fbfc"/><text x="180" y="34" font-size="17" font-weight="900" text-anchor="middle" fill="#17323d">わが家　方面</text><g fill="#6fa8b8"><rect x="84" y="56" width="42" height="56" rx="6"/><rect x="234" y="56" width="42" height="56" rx="6"/></g><rect x="93" y="64" width="24" height="7" rx="3" fill="#17323d"/><path d="M126 68H178V98H126ZM182 68H234V98H182Z" fill="#d2402d"/><circle cx="255" cy="68" r="6" fill="#ff8d7a"/></svg>`;

// 帰り道の絵（スマホで最後まで進めるとき）。n＝ひらいたとびらの数（4＝みんなが家に着いた）、a＝浅間山の見え方
const roadPic = (n, who, see, a) => `<svg class="road" viewBox="0 0 400 210" role="img" aria-label="${n === 4 ? "明かりのついた家に、8匹とイーブイが帰ってきた" : "雪の道の先に、家がある"}"><rect width="400" height="210" fill="${n === 4 ? "#1d4a63" : "#092b3c"}"/>
${see ? `<path class="mt" d="M10 122L84 48Q92 42 100 48L178 122Z" fill="#7d93a3"/><path d="M58 75L84 48Q92 42 100 48L128 75L112 70L100 80L88 68L74 80Z" fill="#fff"/>${a === 1 ? '<g fill="#d9e8ec"><ellipse cx="80" cy="58" rx="42" ry="10"/><ellipse cx="112" cy="68" rx="34" ry="9"/></g>' : ""}` : ""}
<path d="M0 122Q100 108 200 124T400 116V210H0Z" fill="#dff0f4"/><path d="M30 200Q150 196 170 168T300 150" fill="none" stroke="${n === 4 ? "#ffd76a" : "#a9c6cf"}" stroke-width="14" stroke-linecap="round" ${n === 4 ? "" : 'stroke-dasharray="2 20"'}/>
<path d="M286 88L336 52L386 88V156H286Z" fill="#c4a983"/><path d="M278 92L336 48L394 92" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M336 90V156M286 122H386" stroke="#8a6f4d" stroke-width="3"/>
${[[296, 96], [346, 96], [346, 128]].map(([x, y]) => `<rect x="${x}" y="${y}" width="28" height="18" fill="${n === 4 ? "#ffe08a" : "#3a4a55"}"/>`).join("")}<rect x="300" y="128" width="20" height="28" fill="${n === 4 ? "#ffe08a" : "#6b4a2f"}"/>
${n === 4
    ? `<g class="melt" ${who && who.length ? 'style="display:none"' : ""}><path d="M0 116Q100 96 200 112T400 104V210H0Z" fill="#eef8fa"/><ellipse cx="336" cy="112" rx="74" ry="62" fill="#cfe3e9"/></g>` + (who || []).map((w, i) => faceSvg(w, 35 + i * 28, 178 - (i % 2) * 20, 38, `<text x="${24 + i * 28}" y="${190 - (i % 2) * 18}" font-size="22">${WHO[w][0]}</text>`)).join("")
    : [0, 1, 2].map((i) => `<g transform="translate(${90 + i * 72} ${172 - i * 12})"><rect x="-15" y="-34" width="30" height="40" rx="4" fill="${i < n ? "none" : "#6fa8b8"}" stroke="#4d8797" stroke-width="4"/>${i < n ? "" : `<text x="0" y="-8" font-size="18" text-anchor="middle" fill="#fff" font-weight="900">${i + 1}</text>`}</g>`).join("") + '<ellipse cx="336" cy="112" rx="74" ry="62" fill="#cfe3e9" opacity=".55"/>'}</svg>`;
