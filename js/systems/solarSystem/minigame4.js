const SOLAR_MG_4 = {
  id: 'solar-mg-4',
  systemId: 'solar-system',
  stageNum: 4,
  difficulty: 'Ηλιακό Σύστημα • 4/4',
  name: 'ΑΠΟΣΤΟΛΗ 4 — ΟΡΙΑ ΠΟΣΕΙΔΩΝΑ',
  objective: 'Φτάσε στα εξωτερικά όρια του Ηλιακού Συστήματος στο Σήμα Β και επέστρεψε στο Σημείο Α.',
  returnText: 'Βρίσκεσαι στην επιστροφή προς το Σημείο Α.',
  completeText: 'Ολοκλήρωσες και τα 4 minigames του Ηλιακού Συστήματος!',
  pointA: { x: 480, y: 1560, label: 'ΣΗΜΕΙΟ Α' },
  pointB: { x: 2420, y: 540, label: 'ΣΗΜΑ Β' },
  useSystemLayout: true,
  obstacles: []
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