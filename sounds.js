// Sons de Mission Multiplication.
// Tout est synthétisé par le navigateur : aucun fichier audio à télécharger,
// donc aucun droit d'auteur à gérer et un fonctionnement hors ligne.
const Sounds = (() => {
  const MUSIC_VOLUME = 0.8;
  const MUSIC_VOLUME_IN_GAME = 0.4; // plus discret pendant les calculs
  const STEP = 0.3; // durée d'une croche de la musique, en secondes
  let ctx = null,
    master,
    effects,
    music,
    noise;
  let effectsOn = true,
    musicOn = true,
    inGame = false,
    touched = false; // devient vrai au premier geste
  let scheduler = null,
    nextStep = 0,
    step = 0;

  function init(context) {
    ctx = context;
    // Le limiteur évite la saturation quand plusieurs sons se superposent.
    master = ctx.createDynamicsCompressor();
    master.connect(ctx.destination);
    effects = ctx.createGain();
    effects.gain.value = 0.9;
    effects.connect(master);
    music = ctx.createGain();
    music.gain.value = 0;
    music.connect(master);
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate);
    let data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  // --- Instruments -------------------------------------------------------
  function tone(out, { f, to = f, at = 0, d = 0.2, v = 0.2, type = "sine" }) {
    let t = ctx.currentTime + at,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + d + 0.02);
  }

  function marimba(out, f, at, v, d = 0.45) {
    tone(out, { f, at, d, v });
    tone(out, { f: f * 4, at, d: d * 0.25, v: v * 0.3 });
  }

  function shaker(out, at, v) {
    let t = ctx.currentTime + at,
      s = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      g = ctx.createGain();
    s.buffer = noise;
    filter.type = "highpass";
    filter.frequency.value = 5000;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    s.connect(filter);
    filter.connect(g);
    g.connect(out);
    s.start(t);
    s.stop(t + 0.08);
  }

  function bird(out, at) {
    let base = 1900 + Math.random() * 900;
    for (let i = 0; i < 3; i++)
      tone(out, { f: base, to: base * 1.35, at: at + i * 0.13, d: 0.09, v: 0.05 });
  }

  const melody = (notes, gap, v = 0.22, d = 0.4) =>
    notes.forEach((f, i) => marimba(effects, f, i * gap, v, d));

  // --- Effets ------------------------------------------------------------
  const C5 = 523.25,
    D5 = 587.33,
    E5 = 659.25,
    G5 = 783.99,
    A5 = 880,
    C6 = 1046.5,
    E6 = 1318.5,
    G6 = 1568;
  const library = {
    click: () => tone(effects, { f: 620, to: 880, d: 0.07, v: 0.24 }),
    start: () => melody([C5, E5, G5, C6], 0.09),
    // La note monte avec la série de bonnes réponses.
    correct: (streak = 1) => {
      let scale = [C5, D5, E5, G5, A5, C6],
        f = scale[Math.min(streak, scale.length) - 1];
      melody([f, f * 1.5], 0.1, 0.26);
    },
    streak: () =>
      [C6, E6, G6, C6 * 2].forEach((f, i) =>
        tone(effects, { f, at: 0.24 + i * 0.06, d: 0.25, v: 0.09, type: "triangle" }),
      ),
    // Volontairement doux : une erreur ne doit pas sonner comme une punition.
    wrong: () => {
      tone(effects, { f: 330, to: 294, d: 0.18, v: 0.2, type: "triangle" });
      tone(effects, { f: 262, to: 233, at: 0.17, d: 0.28, v: 0.2, type: "triangle" });
    },
    hint: () => melody([E5, A5], 0.12, 0.14),
    tick: () => marimba(effects, 990, 0, 0.26, 0.09),
    timeout: () => {
      marimba(effects, 440, 0, 0.24, 0.3);
      marimba(effects, 440, 0.16, 0.24, 0.3);
      marimba(effects, 330, 0.32, 0.24, 0.5);
    },
    win: () => {
      melody([C5, C5, C5, E5, G5, E5, G5, C6], 0.13, 0.24, 0.5);
      [C5, E5, G5, C6].forEach((f) => marimba(effects, f, 1.1, 0.16, 1.1));
      bird(effects, 1.5);
    },
    // Joué après la mélodie de fin de mission.
    unlock: () =>
      [G5, C6, E6, G6, E6, G6].forEach((f, i) =>
        tone(effects, { f, at: 1.9 + i * 0.09, d: 0.35, v: 0.12, type: "triangle" }),
      ),
    good: () => melody([C5, E5, G5, E5, C6], 0.13, 0.22, 0.5),
    end: () => melody([G5, E5, C5, E5], 0.17, 0.2, 0.5),
  };

  // --- Musique d'ambiance ------------------------------------------------
  // Gamme pentatonique : toutes les notes s'accordent, même tirées au hasard.
  const PHRASES = [
    [C5, 0, E5, 0, G5, 0, E5, D5],
    [A5, 0, G5, 0, E5, 0, D5, 0],
    [C5, D5, E5, 0, A5, 0, G5, 0],
    [E5, 0, D5, 0, C5, 0, 0, 0],
  ];
  // Pas plus grave : les haut-parleurs d'une tablette ne restituent pas les basses.
  const BASS = [261.63, 220, 196, 261.63];

  function playStep(at) {
    let bar = Math.floor(step / 8) % 4,
      beat = step % 8,
      f = PHRASES[bar][beat];
    if (f && Math.random() > 0.15) marimba(music, f, at, 0.3, 0.7);
    if (beat === 0 || beat === 4)
      tone(music, { f: BASS[bar] * (beat ? 1.5 : 1), at, d: 1, v: 0.16, type: "triangle" });
    if (beat % 2) shaker(music, at, 0.07);
    if (beat === 6 && Math.random() < 0.3) bird(music, at);
    step++;
  }

  // Programme les notes une seconde à l'avance pour garder un rythme régulier.
  function schedule() {
    if (nextStep < ctx.currentTime) nextStep = ctx.currentTime + 0.1;
    while (nextStep < ctx.currentTime + 1) {
      playStep(nextStep - ctx.currentTime);
      nextStep += STEP;
    }
  }

  function updateMusic() {
    if (!ctx) return;
    let volume = !musicOn ? 0 : inGame ? MUSIC_VOLUME_IN_GAME : MUSIC_VOLUME;
    music.gain.cancelScheduledValues(ctx.currentTime);
    music.gain.setTargetAtTime(volume, ctx.currentTime, musicOn ? 0.4 : 0.05);
    if (musicOn && scheduler === null) {
      schedule();
      scheduler = setInterval(schedule, 250);
    } else if (!musicOn && scheduler !== null) {
      clearInterval(scheduler);
      scheduler = null;
    }
  }

  // Les navigateurs n'autorisent le son qu'après un premier geste.
  function unlock() {
    if (!touched || (!effectsOn && !musicOn)) return;
    try {
      if (!ctx) {
        init(new (window.AudioContext || window.webkitAudioContext)());
        updateMusic();
      }
      if (ctx.state !== "running") ctx.resume().catch(() => {});
    } catch (e) {}
  }
  ["pointerdown", "touchend", "click", "keydown"].forEach((type) =>
    document.addEventListener(
      type,
      () => {
        touched = true;
        unlock();
      },
      { capture: true, passive: true },
    ),
  );
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else unlock();
  });

  return {
    play(name, value) {
      if (!effectsOn || !ctx) return;
      try {
        library[name](value);
      } catch (e) {}
    },
    setEffects(on) {
      effectsOn = on;
      unlock();
    },
    setMusic(on) {
      musicOn = on;
      unlock();
      updateMusic();
    },
    setInGame(on) {
      inGame = on;
      updateMusic();
    },
    // Réservé aux tests : calcule le son dans un contexte fourni.
    _render(context, name, value) {
      init(context);
      if (name !== "music") return library[name](value);
      music.gain.value = MUSIC_VOLUME;
      step = 0;
      for (let t = 0; t < 19; t += STEP) playStep(t);
    },
  };
})();
