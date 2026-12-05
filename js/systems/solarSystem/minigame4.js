const SOLAR_MG_4 = {
  id: 'solar-mg-4',
  systemId: 'solar-system',
  stageNum: 4,
  difficulty: 'Ηλιακό Σύστημα • 4/4',
  name: 'ΑΠΟΣΤΟΛΗ 4 — ΠΕΡΑ ΑΠΟ ΤΗΝ ΗΛΙΟΣΦΑΙΡΑ',
  objective: 'Από τον Δία, σκάναρε τους δακτυλίους του Κρόνου και ακολούθησε το σήμα ως τον Ποσειδώνα. Συντόνισε τον δέκτη και φτάσε στην έξοδο του Ηλιακού Συστήματος.',
  returnText: 'Ο δέκτης συντονίστηκε. Συνέχισε προς την έξοδο της ηλιόσφαιρας.',
  completeText: 'Η Αργώ πέρασε τα όρια του Ηλιακού Συστήματος. Ο γαλαξιακός χάρτης αποκαλύπτεται για πρώτη φορά.',
  pointA: { x: 1855, y: 705, label: 'ΣΤΑΘΜΟΣ ΔΙΑ' },
  pointB: { x: 100, y: 1675, label: 'ΕΞΟΔΟΣ ΗΛΙΟΣΦΑΙΡΑΣ' },
  waypoints: [
    { planetId: 'saturn', label: 'ΚΡΟΝΟΣ • ΔΑΚΤΥΛΙΟΙ' },
    { planetId: 'neptune', label: 'ΠΟΣΕΙΔΩΝΑΣ • ΣΥΝΤΟΝΙΣΜΟΣ', signalCalibrationRequired: true }
  ],
  routeMode: 'forward',
  useSystemLayout: true,
  systemHazards: ['breakable'],
  obstacles: [
    { kind: 'breakable', x: 905, y: 570, scale: 0.78, damage: 40 },
    { kind: 'breakable', x: 955, y: 650, scale: 0.68, damage: 40 }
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