const SOLAR_MG_3 = {
  id: 'solar-mg-3',
  systemId: 'solar-system',
  stageNum: 3,
  difficulty: 'Ηλιακό Σύστημα • 3/4',
  name: 'ΑΠΟΣΤΟΛΗ 3 — ΔΙΑΣΧΙΣΗ ΤΗΣ ΖΩΝΗΣ',
  objective: 'Από τον Άρη, διέσχισε τη ζώνη αστεροειδών και συνέλεξε δείγμα από τη Δήμητρα. Η ασπίδα καταστρέφει τα μικρά αστεροειδή· τα μεγάλα σε απωθούν, γι’ αυτό απόφυγέ τα ή άνοιξε δρόμο με λέιζερ.',
  returnText: 'Το δείγμα της Δήμητρας καταγράφηκε. Συνέχισε προς τον Δία.',
  completeText: 'Η Αργώ έφτασε στον Δία. Τα δεδομένα δείχνουν προς τα όρια του Ηλιακού Συστήματος.',
  pointA: { x: 1050, y: 1310, label: 'ΑΡΗΣ' },
  pointB: { x: 1855, y: 705, label: 'ΔΙΑΣ • ΣΤΑΘΜΟΣ ΠΟΡΕΙΑΣ' },
  waypoints: [{ planetId: 'ceres', label: 'ΔΗΜΗΤΡΑ • ΣΥΛΛΟΓΗ ΔΕΙΓΜΑΤΟΣ' }],
  routeMode: 'forward',
  useSystemLayout: true,
  systemHazards: ['moving', 'breakable'],
  obstacles: []
};