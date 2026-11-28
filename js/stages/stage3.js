const STAGE_3 = {
  stageNum: 3,
  difficulty: 'Δύσκολη • Ασπίδα & Λέιζερ',
  name: 'ΠΙΣΤΑ 3 — ΤΟ ΦΡΑΓΜΑ ΤΟΥ ΒΑΘΟΥΣ',
  objective: 'Συνδύασε Λέιζερ και Ασπίδα μέσα στο στενό πέρασμα ως το Σημείο Β για να ξεκλειδώσεις την Ταχύτητα (Boost).',
  returnText: 'Ξεκλείδωσες την Ταχύτητα [X/Square ή C]! Γύρνα στο Σημείο Α.',
  completeText: 'Η Πίστα 3 ολοκληρώθηκε. Πάτα [Start] / [N] ή [4] για την Πίστα 4.',
  pointA: { x: 520, y: 540, label: 'ΣΗΜΕΙΟ Α' },
  pointB: { x: 2140, y: 1480, label: 'ΣΗΜΑ Β' },
  rewardAtB: 'boost',
  initialAbilities: {
    shield: true,
    laser: true,
    boost: false
  },
  dominantPlanet: { x: 1420, y: 1020, radius: 260, color: 0x134e4a, ring: false },
  corridorPolygon: [
    { x: 300, y: 300 },
    { x: 1260, y: 520 },
    { x: 2340, y: 1220 },
    { x: 2340, y: 1740 },
    { x: 1380, y: 1540 },
    { x: 300, y: 840 }
  ],
  obstacles: [
    { kind: 'breakable', x: 920, y: 680, scale: 1.35 },
    { kind: 'breakable', x: 1120, y: 780, scale: 1.25 },
    { kind: 'crystal', x: 1380, y: 980, scale: 1.2 },
    { kind: 'moving', x: 1640, y: 1180, scale: 1.15, rx: 75, ry: 60, speed: 0.0019, phase: 0.7 },
    { kind: 'breakable', x: 1880, y: 1340, scale: 1.3 }
  ]
};