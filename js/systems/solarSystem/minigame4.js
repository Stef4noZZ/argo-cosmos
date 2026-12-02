const SOLAR_MG_4 = {
  id: 'solar-mg-4',
  systemId: 'solar-system',
  stageNum: 4,
  difficulty: 'Ηλιακό Σύστημα • 4/4',
  name: 'ΑΠΟΣΤΟΛΗ 4 — ΟΡΙΑ ΠΟΣΕΙΔΩΝΑ',
  objective: 'Ακολούθησε το άγνωστο σήμα, σάρωσε τον Ουρανό και επέστρεψε μέσα από το νέφος συντριμμιών.',
  returnText: 'Βρίσκεσαι στην επιστροφή προς το Σημείο Α.',
  completeText: 'Ολοκλήρωσες και τα 4 minigames του Ηλιακού Συστήματος!',
  pointA: { x: 615, y: 1675, label: 'ΠΟΣΕΙΔΩΝΑΣ' },
  pointB: { x: 2150, y: 1475, label: 'ΑΓΝΩΣΤΟ ΣΗΜΑ' },
  requiredPlanetId: 'uranus',
  useSystemLayout: true,
  systemHazards: ['moving', 'breakable'],
  obstacles: [
    { kind: 'crystal', x: 1360, y: 1640, scale: 1.4 },
    { kind: 'crystal', x: 1780, y: 1580, scale: 1.1 }
  ]
};

const SOLAR_SYSTEM_CONFIG = {
  id: 'solar-system',
  name: 'Ηλιακό Σύστημα',
  data: SOLAR_SYSTEM_DATA,
  minigames: [SOLAR_MG_1, SOLAR_MG_2, SOLAR_MG_3, SOLAR_MG_4]
};

const GAME_SYSTEMS = {
  'solar-system': SOLAR_SYSTEM_CONFIG
};