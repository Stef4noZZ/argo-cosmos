const SOLAR_SYSTEM_DATA = {
  sun: {
    id: 'sun',
    name: 'Ήλιος',
    x: 1400,
    y: 1050,
    scale: 2.35,
    scrollFactor: 1,
    alpha: 0.42
  },
  planets: [
    {
      id: 'mercury',
      name: 'Ερμής',
      color: 0x9ca3af,
      x: 640,
      y: 780,
      microRadius: 10,
      microSpeed: 0.00025,
      phase: 0.2,
      bestIds: ['phoebus', 'jason'],
      challenge: 'Η εσώτατη τροχιά του Ερμή καίγεται από την έντονη ηλιακή ακτινοβολία. Ποιον στέλνεις για ανίχνευση και πορεία;',
      successText: 'Ακριβής πλοήγηση και ανίχνευση στην εσώτατη τροχιά του Ερμή!',
      hintText: 'Χρειάζεται ανιχνευτής με οξυδέρκεια ή ο αρχηγός της αποστολής.'
    },
    {
      id: 'venus',
      name: 'Αφροδίτη',
      color: 0xeab308,
      x: 860,
      y: 1280,
      microRadius: 11,
      microSpeed: 0.00022,
      phase: 1.1,
      bestIds: ['spitha', 'beep'],
      challenge: 'Πυκνά σύννεφα και ενεργειακά ρεύματα σκεπάζουν την Αφροδίτη. Ποιος θα αναλύσει το περιβάλλον;',
      successText: 'Επιτυχής ανάλυση πυκνής ατμόσφαιρας και ενέργειας πάνω από την Αφροδίτη!',
      hintText: 'Δοκίμασε κάποιον με έμφαση στην ενέργεια/φως ή στους κώδικες/επιστήμη.'
    },
    {
      id: 'earth',
      name: 'Γη',
      color: 0x2563eb,
      x: 1120,
      y: 620,
      microRadius: 12,
      microSpeed: 0.0002,
      phase: 2.0,
      bestIds: ['mom', 'jason'],
      challenge: 'Χρειαζόμαστε ακριβή τροχιακή ευθυγράμμιση και σύνδεση κοντά στη Γη. Ποιος αναλαμβάνει;',
      successText: 'Τέλεια αστροπλοήγηση και συντονισμός στη γειτονιά της Γης!',
      hintText: 'Επίλεξε την αστροπλοηγό ή τον αρχηγό της αποστολής.'
    },
    {
      id: 'mars',
      name: 'Άρης',
      color: 0xdc2626,
      x: 1360,
      y: 1120,
      microRadius: 12,
      microSpeed: 0.0002,
      phase: 2.9,
      bestIds: ['dino', 'dad'],
      challenge: 'Σκληρά πετρώματα και μια κολλημένη θυρίδα σταθμού στον Άρη. Ποιος θα βοηθήσει;',
      successText: 'Επιτυχής επέμβαση στο έδαφος του ερυθρού πλανήτη Άρη!',
      hintText: 'Ταιριάζει μέλος με δύναμη ή ο αρχιμηχανικός.'
    },
    {
      id: 'jupiter',
      name: 'Δίας',
      color: 0xd97706,
      x: 1840,
      y: 720,
      microRadius: 15,
      microSpeed: 0.00016,
      phase: 3.7,
      bestIds: ['dad', 'mom'],
      challenge: 'Ισχυρά βαρυτικά πεδία και μαγνητικές καταιγίδες γύρω από τον Δία. Ποιος σταθεροποιεί το σκάφος;',
      successText: 'Σταθεροποίηση τροχιάς και ασπίδων στα ισχυρά πεδία του Δία!',
      hintText: 'Χρειάζεται ο αρχιμηχανικός για τις ασπίδες ή η αστροπλοηγός.'
    },
    {
      id: 'saturn',
      name: 'Κρόνος',
      color: 0xfacc15,
      x: 2120,
      y: 1360,
      hasRings: true,
      microRadius: 15,
      microSpeed: 0.00015,
      phase: 4.5,
      bestIds: ['phoebus', 'beep'],
      challenge: 'Οι δακτύλιοι του Κρόνου κρύβουν ένα περίπλοκο μοτίβο σωματιδίων. Ποιος θα το αποκωδικοποιήσει;',
      successText: 'Ασφαλής διέλευση και ανάγνωση του μοτίβου στους δακτυλίους του Κρόνου!',
      hintText: 'Απαιτείται ανιχνευτής/γρίφοι ή επιστήμονας/κώδικες.'
    },
    {
      id: 'uranus',
      name: 'Ουρανός',
      color: 0x38bdf8,
      x: 2420,
      y: 660,
      microRadius: 16,
      microSpeed: 0.00014,
      phase: 5.3,
      bestIds: ['beep', 'neri'],
      challenge: 'Παγωμένοι άνεμοι και παράξενα σήματα στον κεκλιμένο άξονα του Ουρανού. Ποιον στέλνεις;',
      successText: 'Καταγραφή δεδομένων από τον παγωμένο γίγαντα Ουρανό!',
      hintText: 'Επίλεξε τον επιστήμονα ή τον υδρο-εξερευνητή για το παγωμένο περιβάλλον.'
    },
    {
      id: 'neptune',
      name: 'Ποσειδώνας',
      color: 0x1d4ed8,
      x: 2620,
      y: 1240,
      microRadius: 16,
      microSpeed: 0.00013,
      phase: 0.8,
      bestIds: ['neri', 'mom'],
      challenge: 'Βαθύ μπλε περιβάλλον και θυελλώδεις άνεμοι στα όρια του Ποσειδώνα. Ποιος αναλαμβάνει;',
      successText: 'Ολοκληρώθηκε η εξωτερική σάρωση στα βαθιά νερά/ρεύματα του Ποσειδώνα!',
      hintText: 'Χρειάζεται ο υδρο-εξερευνητής ή η αστροπλοηγός.'
    }
  ],
  moons: [
    {
      kind: 'moving',
      anchorId: 'earth',
      orbitR: 115,
      speed: 0.00075,
      phase: 0.4,
      scale: 0.72,
      label: 'Σελήνη'
    },
    {
      kind: 'moving',
      anchorId: 'mars',
      orbitR: 105,
      speed: 0.00085,
      phase: 1.5,
      scale: 0.62,
      label: 'Φόβος'
    },
    {
      kind: 'moving',
      anchorId: 'jupiter',
      orbitR: 135,
      speed: 0.00065,
      phase: 0.2,
      scale: 0.8,
      label: 'Ιώ'
    },
    {
      kind: 'moving',
      anchorId: 'jupiter',
      orbitR: 165,
      speed: 0.0005,
      phase: Math.PI + 0.5,
      scale: 0.85,
      label: 'Ευρώπη'
    },
    {
      kind: 'moving',
      anchorId: 'saturn',
      orbitR: 150,
      speed: 0.00055,
      phase: 1.1,
      scale: 0.88,
      label: 'Τιτάνας'
    }
  ],
  asteroidBelt: [
    { x: 1540, y: 740, rx: 26, ry: 34, speed: 0.00055, phase: 0.1, scale: 1.0 },
    { x: 1590, y: 860, rx: 30, ry: 28, speed: 0.0005, phase: 1.0, scale: 1.12 },
    { x: 1640, y: 980, rx: 24, ry: 36, speed: 0.0006, phase: 1.9, scale: 0.95 },
    { x: 1570, y: 1100, rx: 28, ry: 26, speed: 0.00052, phase: 2.7, scale: 1.08 },
    { x: 1660, y: 1210, rx: 25, ry: 32, speed: 0.00048, phase: 3.5, scale: 1.02 }
  ]
};