# Argo-Cosmos

Διαδραστικό παιχνίδι εξερεύνησης διαστήματος με **Phaser**, σχεδιασμένο γύρω από το σκάφος **Αργώ**, το πλήρωμά του και τη σταδιακή επέκταση σε πολλαπλά αστρικά συστήματα μέσα από τον **Milky Way**.

## Τρέχουσα Δομή Έργου

```text
index.html
css/
  style.css
js/
  data/
    crew.js                     # Μέλη πληρώματος και ιδιότητες
  systems/
    solarSystem/
      systemData.js             # Κεντρικός Ήλιος, 8 πλανήτες, δορυφόροι, ζώνη μετεωριτών
      minigame1.js              # Αποστολή / Minigame 1 Ηλιακού Συστήματος
      minigame2.js              # Αποστολή / Minigame 2 Ηλιακού Συστήματος
      minigame3.js              # Αποστολή / Minigame 3 Ηλιακού Συστήματος
      minigame4.js              # Αποστολή / Minigame 4 Ηλιακού Συστήματος + GAME_SYSTEMS
  game/
    FogAndMap.js                # Ομίχλη εξερεύνησης, mini-radar και χάρτης τομέα
    HudAndModals.js             # HUD, κάρτα αποστολής, modal πληρώματος, ολοκλήρωση
    MainScene.js                # Φυσική, πτήση, χειριστήρια, εμπόδια, κύκλος αποστολής