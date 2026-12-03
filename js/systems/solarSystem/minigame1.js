const SOLAR_MG_1 = {
  id: 'solar-mg-1',
  systemId: 'solar-system',
  stageNum: 1,
  difficulty: 'Ηλιακό Σύστημα • 1/4',
  name: 'ΑΠΟΣΤΟΛΗ 1 — ΑΦΙΞΗ ΣΤΟ ΣΥΣΤΗΜΑ',
  objective: 'Μπες από την εξωτερική πύλη, σκάναρε τον Ποσειδώνα για να εντοπίσεις το επαναλαμβανόμενο σήμα και φτάσε στον σταθμό επικοινωνίας.',
  returnText: 'Το σήμα καταγράφηκε. Επίστρεψε στην πύλη του συστήματος.',
  completeText: 'Η Αργώ έφτασε στον σταθμό του Ποσειδώνα. Η επόμενη αποστολή ξεκινά από εδώ.',
  pointA: { x: 100, y: 1675, label: 'ΠΥΛΗ ΣΥΣΤΗΜΑΤΟΣ' },
  pointB: { x: 800, y: 1675, label: 'ΣΤΑΘΜΟΣ ΠΟΣΕΙΔΩΝΑ' },
  requiredPlanetId: 'neptune',
  routeMode: 'forward',
  useSystemLayout: true,
  systemHazards: [],
  obstacles: [
    { kind: 'breakable', x: 365, y: 1620, scale: 0.7 },
    { kind: 'breakable', x: 510, y: 1715, scale: 0.8 }
  ]
};