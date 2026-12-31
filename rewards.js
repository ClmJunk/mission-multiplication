// Récompenses de Mission Multiplication : étoiles, tables maîtrisées, animaux.
// Tous les réglages sont ici, pour pouvoir les ajuster facilement.
const REWARDS = {
  mission: 1, // mission terminée, quel que soit le score
  goodScore: 1, // 8/10 ou plus
  perfect: 2, // 10/10, en plus des deux précédentes
  correction: 1, // par erreur corrigée en révision
  maxCorrections: 3, // par mission, pour qu'échouer exprès ne rapporte jamais plus
  mastery: 5, // table maîtrisée, une seule fois par table
  successesNeeded: 3, // réussites demandées pour chaque calcul d'une table
  starsPerAnimal: 10,
};

// Le premier animal est offert, puis un nouveau toutes les 10 étoiles.
const ANIMALS = [
  { face: "🦁", name: "Léo", kind: "le lion" },
  { face: "🐒", name: "Kiko", kind: "le singe" },
  { face: "🐸", name: "Rana", kind: "la grenouille" },
  { face: "🦜", name: "Pico", kind: "le perroquet" },
  { face: "🐢", name: "Tina", kind: "la tortue" },
  { face: "🦋", name: "Iris", kind: "le papillon" },
  { face: "🦒", name: "Zoé", kind: "la girafe" },
  { face: "🦓", name: "Zébulon", kind: "le zèbre" },
  { face: "🦎", name: "Igor", kind: "le lézard" },
  { face: "🐘", name: "Tembo", kind: "l'éléphant" },
  { face: "🦥", name: "Lulu", kind: "le paresseux" },
  { face: "🐍", name: "Sissi", kind: "le serpent" },
  { face: "🦩", name: "Rosa", kind: "le flamant rose" },
  { face: "🐊", name: "Nino", kind: "le crocodile" },
  { face: "🦛", name: "Hippo", kind: "l'hippopotame" },
  { face: "🐯", name: "Tao", kind: "le tigre" },
  { face: "🦏", name: "Gus", kind: "le rhinocéros" },
  { face: "🦚", name: "Paco", kind: "le paon" },
  { face: "🦍", name: "Bongo", kind: "le gorille" },
  { face: "🐆", name: "Milo", kind: "le léopard" },
  { face: "🐉", name: "Flamme", kind: "le dragon" },
];

function unlockedCount(stars) {
  return Math.min(ANIMALS.length, 1 + Math.floor(stars / REWARDS.starsPerAnimal));
}

// Étoiles manquantes avant le prochain animal (0 si l'album est complet).
function starsToNext(stars) {
  if (unlockedCount(stars) === ANIMALS.length) return 0;
  return REWARDS.starsPerAnimal - (stars % REWARDS.starsPerAnimal);
}

// Avancement de chaque table, de 0 à 1, d'après l'historique des réponses.
function masteryByTable(history) {
  let wins = {};
  history.forEach((x) => {
    if (x.ok) wins[`${x.a}x${x.b}`] = (wins[`${x.a}x${x.b}`] || 0) + 1;
  });
  let result = {};
  for (let t = 1; t <= 9; t++) {
    let done = 0;
    for (let n = 1; n <= 10; n++) done += Math.min(REWARDS.successesNeeded, wins[`${t}x${n}`] || 0);
    result[t] = done / (10 * REWARDS.successesNeeded);
  }
  return result;
}

// Une mission composée uniquement de tables déjà maîtrisées rapporte moins,
// sauf quand toutes les tables le sont.
function isTooEasy(tables, mastered) {
  return mastered.length < 9 && tables.length > 0 && tables.every((t) => mastered.includes(t));
}

// Renvoie la liste des gains : [{ label, stars }].
function missionGains({ review, score, total, easy, correctionsLeft }) {
  if (review) {
    let stars = Math.min(score, correctionsLeft) * REWARDS.correction;
    return stars ? [{ label: "Erreurs corrigées", stars }] : [];
  }
  let gains = [{ label: "Mission terminée", stars: REWARDS.mission }];
  if (easy) return gains;
  if (score / total >= 0.8)
    gains.push({ label: "8 bonnes réponses ou plus", stars: REWARDS.goodScore });
  if (score === total) gains.push({ label: "Sans faute", stars: REWARDS.perfect });
  return gains;
}
