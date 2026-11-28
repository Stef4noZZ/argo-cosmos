const STAGE_1 = {
  stageNum: 1,
  difficulty: 'Ήπια',
  name: 'ΠΙΣΤΑ 1 — Η ΠΥΛΗ ΤΗΣ ΑΥΓΗΣ',
  objective: 'Εξερεύνησε το πέρασμα προς το Σήμα Β περνώντας δίπλα από τον μεγάλο πλανήτη και γύρνα στο Σημείο Α.',
  returnText: 'Το Σήμα Β καταγράφηκε. Επίστρεψε στο Σημείο Α.',
  completeText: 'Η Πίστα 1 ολοκληρώθηκε. Πάτα [Start] / [N] ή [2] για την Πίστα 2.',
  pointA: { x: 520, y: 620, label: 'ΣΗΜΕΙΟ Α' },
  pointB: { x: 2020, y: 1240, label: 'ΣΗΜΑ Β' },
  dominantPlanet: { x: 1320, y: 940, radius: 220, color: 0x1e3a8a, ring: false },
  obstacles: [
    { kind: 'breakable', x: 940, y: 740, scale: 1.2 },
    { kind: 'moving', x: 1520, y: 960, scale: 1.0, rx: 50, ry: 40, speed: 0.0012, phase: 0.2 },
    { kind: 'crystal', x: 1740, y: 1120, scale: 1.05 }
  ]
};