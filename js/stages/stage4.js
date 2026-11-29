const STAGE_4 = {
  stageNum: 4,
  difficulty: 'Πολύ Δύσκολη',
  name: 'ΠΙΣΤΑ 4 — ΣΚΙΑ ΤΟΥ ΑΡΧΑΙΟΥ ΚΟΣΜΟΥ',
  objective: 'Πλοηγήσου βαθιά στον τομέα πέρα από τον πλανήτη με δακτύλιο ως το Σήμα Β και γύρνα στο Σημείο Α.',
  returnText: 'Βρίσκεσαι στην επιστροφή προς το Σημείο Α.',
  completeText: 'Ολοκλήρωσες και τις 4 πίστες!',
  pointA: { x: 480, y: 1560, label: 'ΣΗΜΕΙΟ Α' },
  pointB: { x: 2220, y: 520, label: 'ΣΗΜΑ Β' },
  dominantPlanet: { x: 1460, y: 1040, radius: 270, color: 0x451a03, ring: true },
  obstacles: [
    { kind: 'breakable', x: 840, y: 1280, scale: 1.3 },
    { kind: 'crystal', x: 1120, y: 1040, scale: 1.2 },
    { kind: 'moving', x: 1360, y: 840, scale: 1.15, rx: 80, ry: 65, speed: 0.002, phase: 0.3 },
    { kind: 'breakable', x: 1660, y: 740, scale: 1.3 },
    { kind: 'moving', x: 1940, y: 860, scale: 1.15, rx: 70, ry: 75, speed: 0.0021, phase: 2.1 }
  ]
};

const STAGES = [STAGE_1, STAGE_2, STAGE_3, STAGE_4];