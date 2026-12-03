const SOLAR_MG_2 = {
  id: 'solar-mg-2',
  systemId: 'solar-system',
  stageNum: 2,
  difficulty: 'Ηλιακό Σύστημα • 2/4',
  name: 'ΑΠΟΣΤΟΛΗ 2 — Η ΗΧΩ ΤΩΝ ΔΑΚΤΥΛΙΩΝ',
  objective: 'Ακολούθησε το σήμα από τον Ποσειδώνα ως τον Κρόνο. Σκάναρε τους δακτυλίους και ενεργοποίησε σύντομα την ασπίδα όταν περνάς μέσα από τα θραύσματα.',
  returnText: 'Το σήμα επιβεβαιώθηκε. Επίστρεψε στον σταθμό του Ποσειδώνα.',
  completeText: 'Η Αργώ έφτασε στον σταθμό του Κρόνου. Η επόμενη αποστολή ξεκινά από εδώ.',
  pointA: { x: 800, y: 1675, label: 'ΣΤΑΘΜΟΣ ΠΟΣΕΙΔΩΝΑ' },
  pointB: { x: 990, y: 750, label: 'ΣΤΑΘΜΟΣ ΚΡΟΝΟΥ' },
  requiredPlanetId: 'saturn',
  routeMode: 'forward',
  useSystemLayout: true,
  systemHazards: ['moving'],
  obstacles: [
    { kind: 'breakable', x: 905, y: 570, scale: 0.9 },
    { kind: 'breakable', x: 955, y: 650, scale: 0.75 }
  ]
};