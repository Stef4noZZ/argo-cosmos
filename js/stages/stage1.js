const STAGE_1 = {
  stageNum: 1,
  difficulty: 'Ηλιακό Σύστημα',
  name: 'ΠΙΣΤΑ 1 — ΤΟ ΗΛΙΑΚΟ ΜΑΣ ΣΥΣΤΗΜΑ',
  objective: 'Πλεύσε από τον Ήλιο προς τη Ζώνη Μετεωριτών και το Σήμα Β, επιλέγοντας το κατάλληλο μέλος πληρώματος σε κάθε πλανήτη.',
  returnText: 'Το Σήμα Β καταγράφηκε. Επίστρεψε στο Σημείο Α.',
  completeText: 'Η Πίστα 1 ολοκληρώθηκε. Πάτα [Start] / [N] ή [2] για την επόμενη αποστολή.',
  pointA: { x: 520, y: 620, label: 'ΣΗΜΕΙΟ Α' },
  pointB: { x: 2520, y: 960, label: 'ΣΗΜΑ Β' },
  systemData: typeof SOLAR_SYSTEM_DATA !== 'undefined' ? SOLAR_SYSTEM_DATA : null,
  obstacles: []
};