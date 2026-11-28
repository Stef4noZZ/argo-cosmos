const STAGE_1 = {
  stageNum: 1,
  difficulty: 'Ήπια • Χωρίς Δυνάμεις Αρχικά',
  name: 'ΠΙΣΤΑ 1 — ΤΟ ΦΑΡΑΓΓΙ ΤΗΣ ΑΥΓΗΣ',
  objective: 'Πλοηγήσου αργά και σταθερά από το Σημείο Α στο Σημείο Β μέσα από το φυσικό πέρασμα για να αποκτήσεις την Ασπίδα.',
  returnText: 'Απέκτησες την Ασπίδα [B/Circle ή Shift]! Γύρνα τώρα στο Σημείο Α.',
  completeText: 'Η Πίστα 1 ολοκληρώθηκε με την Ασπίδα ενεργή. Πάτα [Start] / [N] ή [2] για την Πίστα 2.',
  pointA: { x: 460, y: 640, label: 'ΣΗΜΕΙΟ Α' },
  pointB: { x: 2040, y: 1260, label: 'ΣΗΜΑ Β' },
  rewardAtB: 'shield',
  initialAbilities: {
    shield: false,
    laser: false,
    boost: false
  },
  dominantPlanet: { x: 1320, y: 960, radius: 230, color: 0x1e3a8a, ring: false },
  // Φυσικά όρια περάσματος (πολύγωνο διαδρόμου μέσα στο τοπίο)
  corridorPolygon: [
    { x: 260, y: 360 },
    { x: 1180, y: 420 },
    { x: 2280, y: 980 },
    { x: 2280, y: 1540 },
    { x: 1380, y: 1460 },
    { x: 260, y: 880 }
  ],
  obstacles: [
    { kind: 'breakable', x: 960, y: 740, scale: 1.2 },
    { kind: 'moving', x: 1480, y: 920, scale: 1.0, rx: 45, ry: 35, speed: 0.0011, phase: 0.2 },
    { kind: 'crystal', x: 1740, y: 1120, scale: 1.05 }
  ]
};