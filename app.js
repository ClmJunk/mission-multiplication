const $ = (id) => document.getElementById(id);
const animalFaces = ["🐒", "🦊", "🐼", "🦉", "🐯", "🦒", "🐸", "🐨"];
const storageKey = "missionMultiplicationProgressV1",
  historyKey = "missionMultiplicationHistoryV2",
  settingsKey = "missionMultiplicationSettingsV1";
const MISSION_LENGTH = 10;
let progress = loadProgress(),
  history = loadHistory(),
  settings = loadSettings(),
  selectedTables = [1, 2, 3, 4, 5, 6, 7, 8, 9],
  currentTables = [1, 2, 3, 4, 5, 6, 7, 8, 9],
  reviewQueue = [],
  missionQueue = [],
  easyMission = false,
  correctionsLeft = 0,
  question = 0,
  score = 0,
  streak = 0,
  a = 3,
  b = 4,
  locked = false,
  lessonTable = 2,
  answers = [];

// --- Sauvegarde locale -------------------------------------------------
function readStore(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (e) {
    return null;
  }
}

// Un stockage plein ou bloqué ne doit jamais interrompre la partie.
function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {}
}

function loadProgress() {
  let saved = readStore(storageKey) || {};
  return {
    stars: 0,
    best: 0,
    solved: 0,
    companion: 0,
    albumSeen: 1, // nombre d'animaux déjà découverts dans l'album
    ...saved,
    tableWins: saved.tableWins || {},
    mastered: Array.isArray(saved.mastered) ? saved.mastered : [],
  };
}

function loadHistory() {
  let saved = readStore(historyKey);
  return Array.isArray(saved) ? saved : [];
}

function loadSettings() {
  let saved = readStore(settingsKey) || {};
  return {
    sound: saved.sound !== false,
    // Un son déjà coupé en V2.3 garde aussi la musique coupée.
    music: saved.music === undefined ? saved.sound !== false : saved.music === true,
    timer: [0, 8, 15].includes(saved.timer) ? saved.timer : 0,
  };
}

function saveSettings() {
  writeStore(settingsKey, settings);
}

function saveHistory() {
  writeStore(historyKey, history);
}

function saveProgress() {
  writeStore(storageKey, progress);
  renderStats();
}

function renderStats() {
  $("totalStars").textContent = progress.stars || 0;
  $("bestScore").textContent = progress.best ? `${progress.best}/10` : "—";
  $("solvedCount").textContent = progress.solved || 0;
  let unlocked = unlockedCount(progress.stars),
    left = starsToNext(progress.stars),
    fresh = unlocked - progress.albumSeen,
    friend = companion();
  $("animalCount").textContent = `${unlocked}/${ANIMALS.length}`;
  $("albumBadge").hidden = fresh <= 0;
  $("albumBadge").textContent = fresh;
  $("nextAnimal").textContent = left
    ? `Encore ${left} étoile${left > 1 ? "s" : ""} avant ton prochain animal.`
    : "Ton album est complet. Quel explorateur !";
  $("nextAnimalBar").style.width = `${left ? (1 - left / REWARDS.starsPerAnimal) * 100 : 100}%`;
  $("mascot").textContent = friend.face;
  $("mascotCaption").textContent = `${friend.name} t'accompagne !`;
  $("heroFriend").textContent = `${friend.name} ${friend.kind}`;
  $("setupFriend").textContent = friend.name;
}

function companion() {
  return ANIMALS[progress.companion] || ANIMALS[0];
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    let j = randomInt(0, i);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function distractors(correct, x, y) {
  let pool = [
    correct - 9,
    correct - 6,
    correct - 4,
    correct - 3,
    correct - 2,
    correct - 1,
    correct + 1,
    correct + 2,
    correct + 3,
    correct + 4,
    correct + 6,
    correct + 9,
    x + y,
    x * y + 10,
  ].filter((n) => n > 0 && n !== correct);
  return shuffle([...new Set(pool)]).slice(0, 3);
}

// Prépare 10 calculs différents, de × 1 à × 10.
function buildQueue(tables) {
  let pairs = [];
  tables.forEach((t) => {
    for (let n = 1; n <= 10; n++) pairs.push({ a: t, b: n });
  });
  return shuffle(pairs).slice(0, MISSION_LENGTH);
}

// --- Minuteur ----------------------------------------------------------
// limit : durée choisie en secondes (0 = sans chrono).
const timer = { limit: 0, missionLimit: 0, remaining: 0, last: 0, id: null };
function startTimer() {
  stopTimer();
  $("timerTrack").hidden = !timer.limit;
  if (!timer.limit) return;
  timer.remaining = timer.limit * 1000;
  drawTimer();
  resumeTimer();
}

function resumeTimer() {
  timer.last = performance.now();
  timer.id = setInterval(tickTimer, 100);
}

function stopTimer() {
  clearInterval(timer.id);
  timer.id = null;
}

function tickTimer() {
  let now = performance.now(),
    secondsBefore = Math.ceil(timer.remaining / 1000);
  timer.remaining -= now - timer.last;
  timer.last = now;
  drawTimer();
  let seconds = Math.ceil(timer.remaining / 1000);
  if (timer.remaining <= 0) answer(null, null);
  else if (seconds < secondsBefore && seconds <= 3) Sounds.play("tick");
}

function drawTimer() {
  let ratio = Math.max(0, timer.remaining / (timer.limit * 1000));
  $("timerBar").style.width = `${ratio * 100}%`;
  $("timerBar").classList.toggle("low", ratio <= 1 / 3);
}

// Le temps est suspendu quand l'application passe en arrière-plan.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (timer.id !== null) {
      tickTimer();
      stopTimer();
    }
  } else if (timer.limit && timer.id === null && !locked && !$("gamePanel").hidden) {
    resumeTimer();
  }
});

// --- Écrans ------------------------------------------------------------
function hideSections() {
  stopTimer();
  Sounds.setInGame(false);
  ["homeScreen", "setupPanel", "gamePanel", "learnPanel", "historyPanel", "albumPanel"].forEach(
    (id) => ($(id).hidden = true),
  );
  $("bottomGrid").hidden = true;
}

function renderSetup() {
  let box = $("testTablePicker");
  box.innerHTML = "";
  for (let n = 1; n <= 9; n++) {
    let btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = n;
    btn.className = selectedTables.includes(n) ? "active" : "";
    btn.setAttribute("aria-pressed", selectedTables.includes(n));
    btn.addEventListener("click", () => {
      selectedTables = selectedTables.includes(n)
        ? selectedTables.filter((x) => x !== n)
        : [...selectedTables, n].sort((x, y) => x - y);
      renderSetup();
    });
    box.appendChild(btn);
  }
  $("selectionNote").textContent = selectedTables.length
    ? `${selectedTables.length} table${selectedTables.length > 1 ? "s" : ""} sélectionnée${selectedTables.length > 1 ? "s" : ""} : ${selectedTables.join(", ")}`
    : "Choisis au moins une table pour commencer.";
  $("easyNote").hidden = !isTooEasy(selectedTables, progress.mastered);
  $("launchTest").disabled = selectedTables.length === 0;
  document.querySelectorAll("#timerPicker button").forEach((btn) => {
    let active = Number(btn.dataset.timer) === settings.timer;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", active);
  });
}

function openSetup() {
  hideSections();
  $("setupPanel").hidden = false;
  renderSetup();
}

function startGame(tables, { review = [], limit = 0 } = {}) {
  // Les révisions se font toujours sans chrono.
  timer.limit = review.length ? 0 : limit;
  if (!review.length) {
    timer.missionLimit = limit;
    easyMission = isTooEasy(tables, progress.mastered);
    correctionsLeft = easyMission ? 0 : REWARDS.maxCorrections;
  }
  currentTables = [...tables];
  reviewQueue = [...review];
  missionQueue = review.length ? reviewQueue : buildQueue(tables);
  question = 0;
  score = 0;
  streak = 0;
  answers = [];
  hideSections();
  $("gamePanel").hidden = false;
  Sounds.setInGame(true);
  Sounds.play("start");
  $("gameTitle").textContent = review.length
    ? "La mission des calculs à revoir"
    : tables.length === 9
      ? "Le grand safari des tables"
      : tables.length === 1
        ? `Défi de la table de ${tables[0]}`
        : `Défi des tables ${tables.join(", ")}`;
  newQuestion();
}

function newQuestion() {
  locked = false;
  $("feedback").textContent = "";
  $("feedback").className = "feedback";
  $("hintText").hidden = true;
  $("hintBtn").hidden = false;
  $("nextBtn").hidden = true;
  $("questionCount").textContent = `Question ${question + 1} / ${missionQueue.length}`;
  $("streak").textContent = `🔥 Série : ${streak}`;
  $("progressBar").style.width = `${(question / missionQueue.length) * 100}%`;
  ({ a, b } = missionQueue[question]);
  $("factorA").textContent = a;
  $("factorB").textContent = b;
  $("questionAnimal").textContent = animalFaces[randomInt(0, animalFaces.length - 1)];
  let correct = a * b,
    choices = shuffle([correct, ...distractors(correct, a, b)]),
    box = $("answers");
  box.innerHTML = "";
  choices.forEach((value) => {
    let btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = value;
    btn.addEventListener("click", () => answer(value, btn));
    box.appendChild(btn);
  });
  startTimer();
}

// value === null : le temps est écoulé.
function answer(value, button) {
  if (locked) return;
  locked = true;
  stopTimer();
  let correct = a * b,
    ok = value === correct,
    timedOut = value === null,
    entry = {
      a,
      b,
      table: a,
      given: value,
      correct,
      ok,
      timedOut,
      at: new Date().toISOString(),
      mode: reviewQueue.length ? "révision" : "évaluation",
    };
  answers.push(entry);
  history.unshift(entry);
  if (history.length > 3000) history = history.slice(0, 3000);
  saveHistory();
  [...$("answers").children].forEach((btn) => {
    btn.disabled = true;
    if (Number(btn.textContent) === correct) btn.classList.add("correct");
  });
  if (ok) {
    score++;
    streak++;
    progress.solved = (progress.solved || 0) + 1;
    $("feedback").textContent =
      streak >= 3
        ? `Génial ! ${streak} bonnes réponses d'affilée ! 🔥`
        : "Bravo ! C'est la bonne réponse ! 🎉";
  } else {
    streak = 0;
    if (button) button.classList.add("wrong");
    $("feedback").textContent = timedOut
      ? `Temps écoulé ! La bonne réponse était ${correct}. ⏰`
      : `Bien essayé ! La bonne réponse était ${correct}. 💪`;
    $("feedback").classList.add("bad");
  }
  if (ok) {
    Sounds.play("correct", streak);
    if (streak % 3 === 0) Sounds.play("streak");
  } else Sounds.play(timedOut ? "timeout" : "wrong");
  $("streak").textContent = `🔥 Série : ${streak}`;
  $("progressBar").style.width = `${((question + 1) / missionQueue.length) * 100}%`;
  $("hintBtn").hidden = true;
  $("nextBtn").hidden = false;
  $("nextBtn").textContent =
    question === missionQueue.length - 1 ? "Voir mon résultat 🏆" : "Question suivante ➜";
  saveProgress();
  $("nextBtn").scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// Ajoute les étoiles de la mission et renvoie ce qu'il faut afficher.
function collectRewards() {
  let review = reviewQueue.length > 0,
    before = unlockedCount(progress.stars),
    gains = missionGains({
      review,
      score,
      total: answers.length,
      easy: easyMission,
      correctionsLeft,
    });
  if (review) correctionsLeft -= Math.min(score, correctionsLeft);
  let mastery = masteryByTable(history);
  for (let t = 1; t <= 9; t++) {
    if (mastery[t] < 1 || progress.mastered.includes(t)) continue;
    progress.mastered.push(t);
    gains.push({ label: `Table de ${t} maîtrisée`, stars: REWARDS.mastery });
  }
  let total = gains.reduce((sum, gain) => sum + gain.stars, 0);
  progress.stars += total;
  saveProgress();
  return { gains, total, animals: ANIMALS.slice(before, unlockedCount(progress.stars)) };
}

function showRewards({ gains, total, animals }) {
  $("resultStars").textContent = total
    ? `+${total} étoile${total > 1 ? "s" : ""} ⭐`
    : "Pas de nouvelle étoile cette fois";
  $("gainList").innerHTML = gains
    .map((gain) => `<li><span>${gain.label}</span><b>+${gain.stars} ⭐</b></li>`)
    .join("");
  let last = animals[animals.length - 1];
  $("unlockCard").hidden = !last;
  if (last) {
    $("unlockFace").textContent = animals.map((x) => x.face).join(" ");
    $("unlockText").textContent =
      animals.length > 1
        ? `${animals.length} nouveaux animaux rejoignent ton album !`
        : `${last.name} ${last.kind} rejoint ton album !`;
  }
  $("resultNext").hidden = Boolean(last);
  $("resultNext").textContent = $("nextAnimal").textContent;
}

function finish() {
  if (!reviewQueue.length) {
    progress.best = Math.max(progress.best || 0, score);
    let key = currentTables.length === 1 ? String(currentTables[0]) : "mix";
    progress.tableWins[key] = (progress.tableWins[key] || 0) + score;
  }
  $("resultScore").textContent = `${score} / ${answers.length}`;
  // Le message dépend du pourcentage : une révision de 1 calcul compte autant.
  let ratio = score / answers.length;
  let rewards = collectRewards();
  showRewards(rewards);
  $("resultTitle").textContent =
    ratio >= 0.9
      ? "Champion de la jungle !"
      : ratio >= 0.7
        ? "Super explorateur !"
        : "Bravo pour tes efforts !";
  $("resultMessage").textContent =
    ratio >= 0.9
      ? `${companion().name} te félicite !`
      : ratio >= 0.7
        ? "Tu progresses à chaque mission. Continue !"
        : "Chaque entraînement te rend plus fort. On recommence ?";
  $("resultAnimal").textContent = companion().face;
  let wrong = answers.filter((x) => !x.ok);
  $("correctionList").innerHTML = answers
    .map(
      (x) =>
        `<div class="correction-row ${x.ok ? "is-ok" : "is-wrong"}"><span>${x.a} × ${x.b} = ${x.correct}</span><strong>${x.ok ? "✓ Réussi" : x.timedOut ? "⏰ Temps écoulé" : `✗ Ta réponse : ${x.given}`}</strong>${x.ok ? "" : `<small>Bonne réponse : ${x.correct}</small>`}</div>`,
    )
    .join("");
  $("reviewBtn").hidden = wrong.length === 0;
  $("reviewBtn").textContent =
    wrong.length > 1 ? `🎯 Réviser mes ${wrong.length} erreurs` : "🎯 Réviser mon erreur";
  Sounds.setInGame(false);
  Sounds.play(ratio >= 0.9 ? "win" : ratio >= 0.7 ? "good" : "end");
  if (rewards.animals.length) Sounds.play("unlock");
  $("resultModal").hidden = false;
}

function next() {
  if (question === missionQueue.length - 1) {
    finish();
    return;
  }
  question++;
  newQuestion();
}

function showHome() {
  $("resultModal").hidden = true;
  hideSections();
  $("homeScreen").hidden = false;
  $("bottomGrid").hidden = false;
}

function showLesson(table = 2) {
  lessonTable = table;
  hideSections();
  $("learnPanel").hidden = false;
  document
    .querySelectorAll("#tablePicker button")
    .forEach((btn) => btn.classList.toggle("active", Number(btn.dataset.table) === table));
  $("lessonTitle").textContent = `La table de ${table}`;
  $("lessonGrid").innerHTML = Array.from(
    { length: 10 },
    (_, i) => `<div>${table} × ${i + 1} = ${table * (i + 1)}</div>`,
  ).join("");
}

function openAlbum() {
  $("resultModal").hidden = true;
  hideSections();
  $("albumPanel").hidden = false;
  renderAlbum();
  // Les nouveautés ne sont signalées qu'à la première ouverture.
  progress.albumSeen = unlockedCount(progress.stars);
  saveProgress();
}

function renderAlbum(seen = progress.albumSeen) {
  let unlocked = unlockedCount(progress.stars),
    grid = $("albumGrid");
  $("albumIntro").textContent =
    `${unlocked} animaux sur ${ANIMALS.length}. Touche un animal pour en faire ton compagnon.`;
  grid.innerHTML = "";
  ANIMALS.forEach((animal, i) => {
    let btn = document.createElement("button"),
      open = i < unlocked,
      active = open && companion() === animal;
    btn.type = "button";
    btn.disabled = !open;
    btn.className = active ? "active" : "";
    btn.innerHTML = open
      ? `<span>${animal.face}</span><strong>${animal.name}</strong><small>${active ? "Ton compagnon" : i >= seen ? "Nouveau !" : animal.kind}</small>`
      : `<span>❔</span><strong>Mystère</strong><small>à ${i * REWARDS.starsPerAnimal} ⭐</small>`;
    if (open) {
      btn.setAttribute("aria-pressed", active);
      btn.addEventListener("click", () => {
        progress.companion = i;
        saveProgress();
        renderAlbum();
        Sounds.play("hint");
      });
    }
    grid.appendChild(btn);
  });
  let mastery = masteryByTable(history);
  $("masteryList").innerHTML = Object.keys(mastery)
    .map((t) => {
      let done = progress.mastered.includes(Number(t)),
        percent = done ? 100 : Math.floor(mastery[t] * 100);
      return `<div class="mastery-row"><strong>Table de ${t}</strong><div class="progress-track"><div style="width:${percent}%"></div></div><b>${done ? "🏆" : `${percent} %`}</b></div>`;
    })
    .join("");
}

function openHistory() {
  hideSections();
  $("historyPanel").hidden = false;
  renderHistory();
}

function renderHistory() {
  let tf = $("historyTableFilter"),
    selected = tf.value;
  tf.innerHTML =
    '<option value="all">Toutes les tables</option>' +
    Array.from({ length: 9 }, (_, i) => `<option value="${i + 1}">Table de ${i + 1}</option>`).join(
      "",
    );
  tf.value = selected;
  let date = $("dateFilter").value,
    res = $("resultFilter").value,
    table = tf.value,
    now = Date.now();
  let filtered = history.filter(
    (x) =>
      (table === "all" || x.table === Number(table)) &&
      (res === "all" ||
        (res === "ok" ? x.ok : res === "timeout" ? Boolean(x.timedOut) : !x.ok && !x.timedOut)) &&
      (date === "all" ||
        (date === "today"
          ? new Date(x.at).toDateString() === new Date().toDateString()
          : now - new Date(x.at).getTime() <= Number(date) * 86400000)),
  );
  let ok = filtered.filter((x) => x.ok).length,
    late = filtered.filter((x) => x.timedOut).length,
    missed = filtered.length - ok - late;
  $("historySummary").textContent =
    `${filtered.length} calcul${filtered.length > 1 ? "s" : ""} • ${ok} réussi${ok > 1 ? "s" : ""} • ${missed} raté${missed > 1 ? "s" : ""}${late ? ` • ${late} hors temps` : ""}`;
  $("historyList").innerHTML = filtered
    .slice(0, 250)
    .map(
      (x) =>
        `<div class="history-row ${x.ok ? "is-ok" : "is-wrong"}"><div><strong>${x.a} × ${x.b} = ${x.correct}</strong><small>${new Date(x.at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })} · Table de ${x.table}</small></div><div class="history-answer"><b>${x.ok ? "✓ Réussi" : x.timedOut ? "⏰ Temps écoulé" : "✗ Raté"}</b>${x.ok || x.timedOut ? "" : `<small>Réponse : ${x.given}</small>`}</div></div>`,
    )
    .join("");
  $("emptyHistory").hidden = filtered.length > 0;
}
$("startBtn").addEventListener("click", openSetup);
$("learnBtn").addEventListener("click", () => showLesson(2));
$("albumBtn").addEventListener("click", openAlbum);
$("unlockBtn").addEventListener("click", openAlbum);
$("closeAlbum").addEventListener("click", showHome);
$("historyBtn").addEventListener("click", openHistory);
$("closeHistory").addEventListener("click", showHome);
$("dateFilter").addEventListener("change", renderHistory);
$("historyTableFilter").addEventListener("change", renderHistory);
$("resultFilter").addEventListener("change", renderHistory);
$("selectAll").addEventListener("click", () => {
  selectedTables = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  renderSetup();
});
$("clearTables").addEventListener("click", () => {
  selectedTables = [];
  renderSetup();
});
$("closeSetup").addEventListener("click", showHome);
$("launchTest").addEventListener("click", () =>
  startGame(selectedTables, { limit: settings.timer }),
);
document.querySelectorAll("#timerPicker button").forEach((btn) =>
  btn.addEventListener("click", () => {
    settings.timer = Number(btn.dataset.timer);
    saveSettings();
    renderSetup();
  }),
);
$("exitGame").addEventListener("click", showHome);
$("nextBtn").addEventListener("click", next);
$("hintBtn").addEventListener("click", () => {
  $("hintText").hidden = !$("hintText").hidden;
  if (!$("hintText").hidden) Sounds.play("hint");
  $("hintText").textContent =
    `Astuce : ${a} × ${b}, c'est ${a} ajouté ${b} fois : ${Array(b).fill(a).join(" + ")}.`;
});
$("closeLearn").addEventListener("click", showHome);
$("practiceFromLesson").addEventListener("click", () => startGame([lessonTable]));
$("againBtn").addEventListener("click", () => {
  $("resultModal").hidden = true;
  startGame(currentTables, { limit: timer.missionLimit });
});
$("reviewBtn").addEventListener("click", () => {
  $("resultModal").hidden = true;
  let unique = [
    ...new Map(
      answers.filter((x) => !x.ok).map((x) => [`${x.a}x${x.b}`, { a: x.a, b: x.b }]),
    ).values(),
  ];
  startGame([...new Set(unique.map((x) => x.a))], { review: unique });
});
$("homeBtn").addEventListener("click", showHome);
function renderSound() {
  $("soundToggle").textContent = settings.sound ? "🔊" : "🔇";
  $("soundToggle").setAttribute("aria-pressed", settings.sound);
  $("musicToggle").classList.toggle("off", !settings.music);
  $("musicToggle").setAttribute("aria-pressed", settings.music);
  Sounds.setEffects(settings.sound);
  Sounds.setMusic(settings.music);
}
$("musicToggle").addEventListener("click", () => {
  settings.music = !settings.music;
  saveSettings();
  renderSound();
});
// Petit son sur les boutons, sauf ceux qui ont déjà leur propre effet.
document.addEventListener("click", (event) => {
  let btn = event.target.closest("button");
  if (!btn || btn.closest("#answers") || btn.closest("#albumGrid")) return;
  if (["launchTest", "practiceFromLesson", "againBtn", "reviewBtn", "hintBtn"].includes(btn.id))
    return;
  if (btn.id === "nextBtn" && !$("resultModal").hidden) return;
  Sounds.play("click");
});
$("soundToggle").addEventListener("click", () => {
  settings.sound = !settings.sound;
  saveSettings();
  renderSound();
});
for (let n = 1; n <= 9; n++) {
  let btn = document.createElement("button");
  btn.type = "button";
  btn.dataset.table = n;
  btn.textContent = n;
  btn.addEventListener("click", () => showLesson(n));
  $("tablePicker").appendChild(btn);
}
renderStats();
renderSound();
renderSetup();
if ("serviceWorker" in navigator && location.protocol.startsWith("http"))
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("./sw.js?v=2.6").catch(() => {}),
  );
