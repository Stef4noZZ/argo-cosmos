const STAGE_2 = {
  stageNum: 2,
  difficulty: 'Μέτρια',
  name: 'ΠΙΣΤΑ 2 — Ο ΔΑΚΤΥΛΙΟΣ ΤΟΥ ΚΡΟΝΟΛΙΘΟΥ',
  objective: 'Άνοιξε δρόμο μέσα από τη ζώνη μετεωριτών γύρω από τον πλανήτη με τον δακτύλιο προς το Σήμα Β και γύρνα στο Α.',
  returnText: 'Σήμα Β επιβεβαιωμένο. Επίστρεψε στο Σημείο Α.',
  completeText: 'Η Πίστα 2 ολοκληρώθηκε. Πάτα [Start] / [N] ή [3] για την Πίστα 3.',
  pointA: { x: 500, y: 1420, label: 'ΣΗΜΕΙΟ Α' },
  pointB: { x: 2080, y: 680, label: 'ΣΗΜΑ Β' },
  dominantPlanet: { x: 1360, y: 1060, radius: 240, color: 0x3b1d5e, ring: true },
  obstacles: [
    { kind: 'moving', x: 960, y: 1180, scale: 1.15, rx: 65, ry: 50, speed: 0.0016, phase: 0.4 },
    { kind: 'breakable', x: 1220, y: 940, scale: 1.2 },
    { kind: 'crystal', x: 1520, y: 840, scale: 1.2 },
    { kind: 'moving', x: 1760, y: 760, scale: 1.15, rx: 55, ry: 55, speed: 0.0018, phase: 2.9 }
  ]
};