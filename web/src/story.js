// Five-chapter French arc. Lines are short enough to read while walking.
export const CHAPTERS = [
  null,
  { roman: 'I', title: 'La Dernière Braise' },
  { roman: 'II', title: 'Les Crocs du Blizzard' },
  { roman: 'III', title: 'La Piste du Chariot' },
  { roman: 'IV', title: "L'Acier et la Fureur" },
  { roman: 'V', title: 'Le Cœur du Gel' },
];

export const BEATS = {
  intro: {
    chapter: 1,
    journal: true,
    banner: { kicker: 'CHAPITRE I', title: 'La Dernière Braise', text: '« Avant-poste Nord-7. Le froid est tombé en une nuit. S’il reste une braise… coupe du bois. » — Pavel' },
    bubble: { who: 'lena', text: 'Tu es vivant. Nous, on tremble. Le feu est mort.' },
    entry: { speaker: 'Pavel', role: 'radio', text: 'Le froid est tombé en une nuit, sans nuage et sans vent. S’il reste une braise, elle ne tiendra pas seule.' },
  },
  firstWood: {
    chapter: 1,
    journal: true,
    bubble: { who: 'lena', text: 'Du bois. Je n’y croyais plus. Pose-le sur le comptoir : on en fait des billets, ici. C’est tout ce qui circule encore.' },
    entry: { speaker: 'Léna', role: 'manteau bleu', text: 'Le bois tient encore. Au comptoir, on le change contre les billets verts du vieux convoi.' },
  },
  crate: {
    chapter: 1,
    journal: true,
    banner: { kicker: 'TRANSMISSION', title: 'Convoi météo', text: '« Caisse gelée sur la piste. Un soleil barré. Ne l’ouvre pas. Pas encore. » — Pavel' },
    entry: { speaker: 'Pavel', role: 'radio', text: 'Le convoi météo n’a jamais livré son rapport. Leur marque est un soleil barré. Ils fuyaient quelque chose qui venait d’en bas.' },
  },
  brazier: {
    chapter: 1,
    journal: true,
    banner: { kicker: 'LA BRAISE', title: 'Elle tient', text: 'Le feu ne chasse pas le Gel. Il le fait reculer d’un pas.' },
    bubble: { who: 'lena', text: 'Je sens mes doigts. Garde-le vivant. S’il s’éteint, on s’éteint avec.' },
    entry: { speaker: 'Léna', role: 'manteau bleu', text: 'La braise tient. Le Gel n’a pas aimé ça : quelque chose, dehors, s’est retourné vers la lumière.' },
  },
  chapter2: {
    chapter: 2,
    journal: true,
    banner: { kicker: 'CHAPITRE II', title: 'Les Crocs du Blizzard', text: '« Elles ne chassent plus. Elles veulent le feu. Un loup pleurait du givre. » — Pavel' },
    bubble: { who: 'ivo', text: 'Vise le poitrail. Et ne t’arrête pas de marcher.' },
    entry: { speaker: 'Pavel', role: 'radio', text: 'Les loups et les ours chargent le feu, pas la viande. Le givre leur sort des yeux. Quelque chose les pousse.' },
  },
  firstBlood: {
    chapter: 2,
    journal: true,
    bubble: { who: 'ivo', text: 'La viande est encore chaude. Donne-la aux manteaux bleus avant qu’elle gèle.' },
    entry: { speaker: 'Ivo', role: 'chasseur', text: 'Les bêtes tombent, mais elles n’ont pas l’air de mourir de faim. Elles ont l’air soulagées.' },
  },
  fed: {
    chapter: 2,
    journal: true,
    bubble: { who: 'hanna', text: 'Je me souviens du puits. On n’a pas trouvé que de l’or. La glace, en bas… elle bat.' },
    entry: { speaker: 'Hanna', role: 'du puits', text: 'Un repas chaud, et la mémoire revient. Le froid ne vient pas du ciel. Il vient du puits trois.' },
  },
  chapter3: {
    chapter: 3,
    journal: true,
    banner: { kicker: 'CHAPITRE III', title: 'La Piste du Chariot', text: '« Véra, si tu copies encore : le Cœur est sous le puits. Ne le réveillez pas. » — Pavel' },
    bubble: { who: 'hanna', text: 'Ces rails sont à moi. On descendait chercher de l’or. On a trouvé une glace qui bat.' },
    entry: { speaker: 'Hanna', role: 'du puits', text: 'Le panneau dit PUITS 3 — SCELLÉ. Les rails continuent plus bas que tous les plans.' },
  },
  cart: {
    chapter: 3,
    journal: true,
    bubble: { who: 'hanna', text: 'Le wagonnet tourne. L’or n’était qu’un prétexte. Écoute : les rails chantent encore sous la glace.' },
    entry: { speaker: 'Hanna', role: 'du puits', text: 'Le wagonnet ramène de l’or tout seul. Sous le minerai, le bruit d’un pouls.' },
  },
  ballista: {
    chapter: 3,
    journal: false,
    bubble: { who: 'ivo', text: 'Des traits de feu. Enfin un langage que le blizzard comprend.' },
  },
  chapter4: {
    chapter: 4,
    journal: true,
    banner: { kicker: 'CHAPITRE IV', title: "L'Acier et la Fureur", text: 'S’ils n’ont plus peur de la faim, qu’ils apprennent l’acier.' },
    bubble: { who: 'lena', text: 'Pousse la barre. Tourne. Ne t’arrête pas — les lames font le reste.' },
    entry: { speaker: 'Léna', role: 'manteau bleu', text: 'La scie tournante ne les effraie pas. Elle les arrête. C’est déjà beaucoup.' },
  },
  brick: {
    chapter: 4,
    journal: true,
    bubble: { who: 'pavel', text: 'Le bois cède. La brique tient. Le Gel, lui, s’en moque : il attend qu’on fatigue.' },
    entry: { speaker: 'Pavel', role: 'radio', text: 'Les remparts de brique tiennent mieux que la palissade. Le Gel n’attaque pas la pierre. Il attaque ceux qui la gardent.' },
  },
  chapter5: {
    chapter: 5,
    journal: true,
    banner: { kicker: 'CHAPITRE V', title: 'Le Cœur du Gel', text: '« Dernier relevé de Véra Solenne. Nous avons ouvert la glace pour réchauffer le monde. Elle a répondu. »' },
    bubble: { who: 'hanna', text: 'Le voilà. Pas un hiver : une plaie. Le Cœur bat, et les bêtes sont ses crocs.' },
    entry: { speaker: 'Véra Solenne', role: 'dernier relevé', text: 'Nous avons ouvert la glace pour réchauffer le monde. Elle a répondu. Elle a faim de feu. Si le Cœur s’emballe, noyez-le de lumière, pas seulement de sang.' },
  },
  alpha: {
    chapter: 5,
    journal: true,
    banner: { kicker: 'LE GEL A DES CROCS', title: "L'Alpha", text: 'Il porte l’hiver sur le dos. Tenez les lames.' },
    bubble: { who: 'ivo', text: 'L’alpha. Ne le laisse pas atteindre la braise !' },
    entry: { speaker: 'Ivo', role: 'chasseur', text: 'L’alpha n’est pas un ours. C’est le Cœur qui a trouvé des pattes.' },
  },
  ending: {
    chapter: 5,
    journal: true,
    endless: true,
    banner: { kicker: 'LE CŒUR SE TAIT', title: 'La fureur s’éteint', text: 'Pas le froid. Le Cœur dort — il rêve encore. Tant que le feu brûle, il ne se lèvera pas.' },
    bubble: { who: 'lena', text: 'Alors on reste. On coupe, on nourrit, on tient.' },
    entry: { speaker: 'Léna', role: 'manteau bleu', text: 'La fureur s’éteint. Pas le froid. Le camp reste une braise dans un monde qui ne dégèlera pas cette nuit. Survie sans fin.' },
  },
};

export const SPEAKERS = {
  lena: { name: 'Léna', role: 'manteau bleu', color: '#3c86c8' },
  ivo: { name: 'Ivo', role: 'chasseur', color: '#d24a3c' },
  hanna: { name: 'Hanna', role: 'du puits', color: '#e0a15a' },
  pavel: { name: 'Pavel', role: 'radio', color: '#8eb4d4' },
};
