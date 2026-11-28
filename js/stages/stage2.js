const STAGE_2 = {
  stageNum: 2,
  difficulty: 'Μέτρια • Δοκιμή Ασπίδας',
  name: 'ΠΙΣΤΑ 2 — Η ΖΩΝΗ ΤΩΝ ΚΡΟΥΣΕΩΝ',
  objective: 'Πέρασε μέσα από τη ζώνη μετεωριτών (χρησιμοποίησε Ασπίδα ή εξαιρετικούς ελιγμούς) ως το Σημείο Β για να πάρεις το Λέιζερ.',
  returnText: 'Απέκτησες το Λέιζερ [A/X ή Space]! Επίστρεψε στο Σημείο Α.',
  completeText: 'Η Πίστα 2 ολοκληρώθηκε. Πάτα [Start] / [N] ή [3] για την Πίστα 3.',
  pointA: { x: 480, y: 1420, label: 'ΣΗΜΕΙΟ Α' },
  pointB: { x: 2080, y: 680, label: 'ΣΗΜΑ Β' },
  rewardAtB: 'laser',
  initialAbilities: {
    shield: true,
    laser: false,
    boost: false
  },
  dominantPlanet: { x: 1360, y: 1060, radius: 245, color: 0x3b1d5e, ring: true },
  corridorPolygon: [
    { x: 260, y: 1160 },
    { x: 1120, y: 720 },
    { x: 2280, y: 420 },
    { x: 2280, y: 980 },
    { x: 1460, y: 1360 },
    { x: 260, y: 1680 }
  ],
  obstacles: [
    { kind: 'moving', x: 960, y: 1180, scale: 1.15, rx: 65, ry: 50, speed: 0.0016, phase: 0.4 },
    { kind: 'moving', x: 1240, y: 960, scale: 1.1, rx: 60, ry: 60, speed: 0.0017, phase: 1.8 },
    { kind: 'crystal', x: 1520, y: 840, scale: 1.2 },
    { kind: 'moving', x: 1760, y: 760, scale: 1.15, rx: 55, ry: 55, speed: 0.0018, phase: 2.9 }
  ]
};