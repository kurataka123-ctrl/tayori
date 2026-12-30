/* ================================================================
   song.js ― エンディングの曲（パソコンだけ。第1話の最終章と同じ「再会の誓い」 音楽：BGMer https://bgmer.net/）
   ----------------------------------------------------------------
   ・「ただいま」で玄関がひらいた所から、おしまいの画面まで、くり返し流します。
   ・スマホでは流しません（iPhoneの Safari は、曲の音量を変えられないため。第1話と同じ）。
   ・曲が読めないときや、ブラウザに止められたときも、ゲームはそのまま進みます。
   ================================================================ */
const Song = (() => {
  const FILE = "bgm/bgm-final.mp3", VOLUME = 0.08, SCENES = ["finale", "gift", "last", "fin"];   // 音量は第1話と同じ
  let au = null, want = false, trial = 0, timer = 0;
  const get = () => { if (!au) { au = new Audio(FILE); au.loop = true; au.preload = "auto"; au.volume = 0; } return au; };
  // 音量を少しずつ変える。0 になったら止める
  const fade = (to, ms) => {
    clearInterval(timer); const a = get(), from = a.volume, t0 = performance.now();
    timer = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / ms); a.volume = Math.max(0, Math.min(1, from + (to - from) * p)); if (p === 1) { clearInterval(timer); if (!to) a.pause(); } }, 40);
  };
  const sync = (ms = 700) => {
    const play = (want || trial) && !SET.mute && !document.hidden;
    if (!play) { if (au && !au.paused) fade(0, ms); return; }
    const a = get(); if (a.paused) a.play().then(() => { if (!((want || trial) && !SET.mute && !document.hidden)) a.pause(); }, () => {});   // 止められたら、次に押したときにもう一度
    fade(VOLUME, ms);
  };
  document.addEventListener("visibilitychange", () => { if (au || want) sync(300); });
  ["pointerup", "keyup"].forEach((n) => document.addEventListener(n, () => { if (want && !SET.mute && get().paused) sync(); }));
  return {
    // 場面が変わるたびに呼ぶ。最後のとびらの謎のあいだに、曲を読みこんでおく
    scene(s) {
      if (s === "d3") get();
      const w = SCENES.includes(s); if (w === want) return;
      if (w && au && au.paused) au.currentTime = 0;
      want = w; sync(w ? 2000 : 700);
    },
    sync,
    test() { clearTimeout(trial); trial = setTimeout(() => { trial = 0; sync(); }, 8000); sync(300); },
    state: () => ({ want, playing: !!au && !au.paused, volume: au ? au.volume : 0, time: au ? au.currentTime : 0 }),
  };
})();
