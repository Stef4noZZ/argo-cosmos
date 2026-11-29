const CHARACTERS = {
  jason: { id: 'jason', name: 'Ιάσονας', role: 'Αρχηγός Αποστολής', avatar: '👨‍🚀', color: '#3b82f6' },
  phoebus: { id: 'phoebus', name: 'Φοίβος', role: 'Ανιχνευτής & Γρίφοι', avatar: '🦊', color: '#f97316' },
  mom: { id: 'mom', name: 'Μαμά', role: 'Αστροπλοηγός', avatar: '👩‍🚀', color: '#ec4899' },
  dad: { id: 'dad', name: 'Μπαμπάς', role: 'Αρχιμηχανικός & Ασπίδες', avatar: '🛠️', color: '#10b981', isAdmin: true },
  spitha: { id: 'spitha', name: 'Σπίθα', role: 'Φωτοδότης & Ενέργεια', avatar: '🌟', color: '#eab308' },
  beep: { id: 'beep', name: 'Μπιπ', role: 'Επιστήμονας & Κώδικες', avatar: '🤖', color: '#06b6d4' },
  neri: { id: 'neri', name: 'Νέρι', role: 'Υδρο-Εξερευνητής', avatar: '🐬', color: '#0ea5e9' },
  dino: { id: 'dino', name: 'Ντίνο', role: 'Δύναμη & Προστασία', avatar: '🦖', color: '#84cc16' }
};

const CREW_LIST = Object.values(CHARACTERS);