const SOLAR_MG_2 = {
  id: 'solar-mg-2',
  systemId: 'solar-system',
  stageNum: 2,
  difficulty: 'Ηλιακό Σύστημα • 2/4',
  name: 'ΑΠΟΣΤΟΛΗ 2 — ΕΣΩΤΕΡΙΚΕΣ ΤΡΟΧΙΕΣ',
  objective: 'Χάραξε διαδρομή ανάμεσα στους εσωτερικούς πλανήτες, σάρωσε τη Γη και απόφυγε τους ενεργειακούς κρυστάλλους.',
  returnText: 'Σήμα Β επιβεβαιωμένο. Επίστρεψε στο Σημείο Α.',
  completeText: 'Η Αποστολή 2 ολοκληρώθηκε. Πάτα [Start] / [N] ή [3] για την επόμενη.',
  pointA: { x: 1510, y: 980, label: 'ΕΡΜΗΣ' },
  pointB: { x: 1665, y: 1255, label: 'ΣΗΜΑ Β' },
  requiredPlanetId: 'earth',
  useSystemLayout: true,
  systemHazards: ['moving'],
  obstacles: [
    { kind: 'crystal', x: 1550, y: 1100, scale: 1.15 },
    { kind: 'crystal', x: 1610, y: 1180, scale: 0.9 }
  ]
};