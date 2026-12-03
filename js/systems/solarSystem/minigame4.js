const SOLAR_MG_4 = {
  id: 'solar-mg-4',
  systemId: 'solar-system',
  stageNum: 4,
  difficulty: 'Ηλιακό Σύστημα • 4/4',
  name: 'ΑΠΟΣΤΟΛΗ 4 — Η ΠΗΓΗ ΤΟΥ ΣΗΜΑΤΟΣ',
  objective: 'Από τον Άρη ακολούθησε τις συντεταγμένες ως την Αφροδίτη. Συντόνισε τον δέκτη και μετέφερε τα δεδομένα στον γήινο σταθμό.',
  returnText: 'Τα δεδομένα μεταδόθηκαν. Επίστρεψε στο φυλάκιο του Άρη.',
  completeText: 'Το σήμα αποκωδικοποιήθηκε και μεταδόθηκε στον γήινο σταθμό. Η Αργώ είναι έτοιμη για το επόμενο ταξίδι.',
  pointA: { x: 1190, y: 1355, label: 'ΦΥΛΑΚΙΟ ΑΡΗ' },
  pointB: { x: 1815, y: 1255, label: 'ΓΗΙΝΟΣ ΣΤΑΘΜΟΣ' },
  requiredPlanetId: 'venus',
  routeMode: 'forward',
  signalCalibrationRequired: true,
  useSystemLayout: true,
  systemHazards: ['moving'],
  obstacles: [
    { kind: 'breakable', x: 1430, y: 950, scale: 1.1 },
    { kind: 'breakable', x: 1550, y: 1100, scale: 0.9 }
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