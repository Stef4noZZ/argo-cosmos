const STAGE_3 = {
  stageNum: 3,
  difficulty: 'Δύσκολη',
  name: 'ΠΙΣΤΑ 3 — ΡΕΥΜΑΤΑ ΒΑΘΙΑΣ ΟΜΙΧΛΗΣ',
  objective: 'Διάσχισε το πεδίο γύρω από τον μεγάλο πλανήτη ως το Σήμα Β και επέστρεψε στο Σημείο Α.',
  returnText: 'Σήμα Β καταγεγραμμένο. Κράτα προσοχή στην επιστροφή προς το Σημείο Α.',
  completeText: 'Η Πίστα 3 ολοκληρώθηκε. Πάτα [Start] / [N] ή [4] για την Πίστα 4.',
  pointA: { x: 560, y: 520, label: 'ΣΗΜΕΙΟ Α' },
  pointB: { x: 2140, y: 1480, label: 'ΣΗΜΑ Β' },
  dominantPlanet: { x: 1420, y: 1020, radius: 255, color: 0x134e4a, ring: false },
  obstacles: [
    { kind: 'breakable', x: 940, y: 680, scale: 1.3 },
    { kind: 'crystal', x: 1240, y: 880, scale: 1.2 },
    { kind: 'moving', x: 1580, y: 1120, scale: 1.15, rx: 75, ry: 60, speed: 0.0019, phase: 0.7 },
    { kind: 'breakable', x: 1860, y: 1320, scale: 1.25 }
  ]
};