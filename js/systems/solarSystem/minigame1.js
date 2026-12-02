const SOLAR_MG_1 = {
  id: 'solar-mg-1',
  systemId: 'solar-system',
  stageNum: 1,
  difficulty: 'Ηλιακό Σύστημα • 1/4',
  name: 'ΑΠΟΣΤΟΛΗ 1 — ΤΟ ΗΛΙΑΚΟ ΜΑΣ ΣΥΣΤΗΜΑ',
  objective: 'Αναχώρησε από την ηλιακή ζώνη, σκάναρε τον κοντινό πλανήτη και πέρασε με ασφάλεια από τη ζώνη αστεροειδών.',
  returnText: 'Το Σήμα Β καταγράφηκε. Επίστρεψε στο Σημείο Α.',
  completeText: 'Η Αποστολή 1 του Ηλιακού Συστήματος ολοκληρώθηκε. Πάτα [Start] / [N] ή [2] για την επόμενη.',
  pointA: { x: 1230, y: 1020, label: 'ΑΡΓΩ' },
  pointB: { x: 1740, y: 840, label: 'ΣΗΜΑ Β' },
  requiredPlanetId: 'venus',
  useSystemLayout: true,
  systemHazards: ['breakable'],
  obstacles: []
};