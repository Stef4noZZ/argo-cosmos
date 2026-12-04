const SOLAR_MG_1 = {
  id: 'solar-mg-1',
  systemId: 'solar-system',
  stageNum: 1,
  difficulty: 'Ηλιακό Σύστημα • 1/4',
  name: 'ΑΠΟΣΤΟΛΗ 1 — ΤΟ ΣΗΜΑ ΤΗΣ ΕΣΩΤΕΡΙΚΗΣ ΤΡΟΧΙΑΣ',
  objective: 'Ξεκίνα από τη Γη, σκάναρε πρώτα την Αφροδίτη και μετά τον Ερμή για να τριγωνοποιήσεις το επαναλαμβανόμενο σήμα και επέστρεψε στη Γη.',
  returnText: 'Οι σαρώσεις ολοκληρώθηκαν. Επέστρεψε στη Γη.',
  completeText: 'Η Αργώ επέστρεψε στη Γη. Το σήμα δείχνει προς τον Άρη και η επόμενη αποστολή είναι έτοιμη.',
  pointA: { x: 1665, y: 1255, label: 'ΓΗ' },
  pointB: { x: 1665, y: 1255, label: 'ΓΗ' },
  waypoints: [
    { planetId: 'venus', label: 'ΑΦΡΟΔΙΤΗ • ΣΑΡΩΣΗ' },
    { planetId: 'mercury', label: 'ΕΡΜΗΣ • ΣΑΡΩΣΗ' }
  ],
  routeMode: 'forward',
  useSystemLayout: true,
  systemHazards: [],
  obstacles: []
};