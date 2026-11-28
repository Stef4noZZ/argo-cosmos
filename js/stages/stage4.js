const STAGE_4 = {
  stageNum: 4,
  difficulty: 'Πολύ Δύσκολη • Πλήρης Οπλοστάσιο',
  name: 'ΠΙΣΤΑ 4 — Η ΚΑΡΔΙΑ ΤΟΥ ΣΥΣΤΗΜΑΤΟΣ',
  objective: 'Χρησιμοποίησε Ασπίδα, Λέιζερ και Ταχύτητα (Boost) ως το Σημείο Β και επέστρεψε στο Σημείο Α.',
  returnText: 'Βρίσκεσαι στην επιστροφή. Συνδύασε δυνάμεις και ελιγμούς μέχρι το Σημείο Α.',
  completeText: 'Ολοκλήρωσες και τις 4 πίστες!',
  pointA: { x: 460, y: 1560, label: 'ΣΗΜΕΙΟ Α' },
  pointB: { x: 2220, y: 520, label: 'ΣΗΜΑ Β' },
  rewardAtB: null,
  initialAbilities: {
    shield: true,
    laser: true,
    boost: true
  },
  dominantPlanet: { x: 1460, y: 1040, radius: 275, color: 0x451a03, ring: true },
  corridorPolygon: [
    { x: 260, y: 1320 },
    { x: 1140, y: 680 },
    { x: 2360, y: 280 },
    { x: 2360, y: 820 },
    { x: 1480, y: 1440 },
    { x: 260, y: 1820 }
  ],
  obstacles: [
    { kind: 'breakable', x: 820, y: 1280, scale: 1.35 },
    { kind: 'crystal', x: 1080, y: 1060, scale: 1.25 },
    { kind: 'moving', x: 1340, y: 860, scale: 1.15, rx: 85, ry: 65, speed: 0.0021, phase: 0.3 },
    { kind: 'breakable', x: 1640, y: 740, scale: 1.3 },
    { kind: 'crystal', x: 1860, y: 640, scale: 1.2 },
    { kind: 'moving', x: 1960, y: 880, scale: 1.15, rx: 70, ry: 80, speed: 0.0021, phase: 2.1 }
  ]
};