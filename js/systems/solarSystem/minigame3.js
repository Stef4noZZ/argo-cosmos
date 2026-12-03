const SOLAR_MG_3 = {
  id: 'solar-mg-3',
  systemId: 'solar-system',
  stageNum: 3,
  difficulty: 'Ηλιακό Σύστημα • 3/4',
  name: 'ΑΠΟΣΤΟΛΗ 3 — ΔΙΑΣΧΙΣΗ ΤΗΣ ΖΩΝΗΣ',
  objective: 'Από τον σταθμό του Κρόνου, σκάναρε τον Δία και συνέχισε προς τον Άρη. Καθάρισε θραύσματα με λέιζερ και χρησιμοποίησε boost στα ανοιχτά κενά της ζώνης αστεροειδών.',
  returnText: 'Το σήμα του Δία καταγράφηκε. Επίστρεψε στον σταθμό του Κρόνου.',
  completeText: 'Η Αργώ έφτασε στο φυλάκιο του Άρη. Η επόμενη αποστολή ξεκινά από εδώ.',
  pointA: { x: 990, y: 750, label: 'ΣΤΑΘΜΟΣ ΚΡΟΝΟΥ' },
  pointB: { x: 1190, y: 1355, label: 'ΦΥΛΑΚΙΟ ΑΡΗ' },
  requiredPlanetId: 'jupiter',
  routeMode: 'forward',
  useSystemLayout: true,
  systemHazards: ['moving', 'breakable'],
  obstacles: [
    { kind: 'crystal', x: 1530, y: 630, scale: 1.3 },
    { kind: 'crystal', x: 1220, y: 610, scale: 1.05 }
  ]
};