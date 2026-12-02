const SOLAR_MG_3 = {
  id: 'solar-mg-3',
  systemId: 'solar-system',
  stageNum: 3,
  difficulty: 'Ηλιακό Σύστημα • 3/4',
  name: 'ΑΠΟΣΤΟΛΗ 3 — ΓΙΓΑΝΤΕΣ ΑΕΡΙΩΝ',
  objective: 'Διέσχισε τις τροχιές του Δία και σάρωσε τον Κρόνο. Χρησιμοποίησε ασπίδα και boost για να περάσεις τα συντρίμμια.',
  returnText: 'Σήμα Β καταγεγραμμένο. Επίστρεψε στο Σημείο Α.',
  completeText: 'Η Αποστολή 3 ολοκληρώθηκε. Πάτα [Start] / [N] ή [4] για την επόμενη.',
  pointA: { x: 1940, y: 680, label: 'ΔΙΑΣ' },
  pointB: { x: 840, y: 600, label: 'ΣΗΜΑ Β' },
  requiredPlanetId: 'saturn',
  useSystemLayout: true,
  systemHazards: ['moving'],
  obstacles: [
    { kind: 'crystal', x: 1530, y: 630, scale: 1.3 },
    { kind: 'crystal', x: 1220, y: 610, scale: 1.05 }
  ]
};