class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
    this.worldW = 2800;
    this.worldH = 2100;

    // Ακόμα πιο ήρεμη default ταχύτητα & ξέσπασμα με Boost
    this.cruiseMaxSpeed = 125;
    this.boostMaxSpeed = 360;
    this.cruiseAccel = 190;
    this.boostAccel = 560;

    this.lasers = [];
    this.asteroids = [];
    this.lastShotTime = 0;
    this.shieldActiveUntil = 0;
    this.boostActiveUntil = 0;
    this.boostCooldownUntil = 0;

    this.activePlanet = null;
    this.modalOpen = false;
    this.modalButtons = [];
    this.selectedModalIndex = 0;
    this.lastUiNavTime = 0;
    this.prevPadButtons = {};
  }

  create() {
    this.physics.world.setBounds(0, 0, this.worldW, this.worldH);

    this.createTextures();
    this.createAtmosphere();
    this.createPlanets();
    this.createAsteroids(28);
    this.createShip(this.worldW / 2, this.worldH / 2);
    this.createMiniRadar();
    this.setupControls();
    this.setupModal();

    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    this.cameras.main.startFollow(this.ship, true, 0.055, 0.055);
  }

  createTextures() {
    // Αργώ με πιο λεπτομερή σχεδίαση (γάστρα, χρυσές λεπτομέρειες, φτερά, γέφυρα)
    if (!this.textures.exists('argo-ship')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });

      // Πλαϊνά πτερύγια / σταθεροποιητές
      g.fillStyle(0x1e3a8a, 1);
      g.fillTriangle(26, 28, 6, 6, 15, 24);
      g.fillTriangle(26, 28, 6, 50, 15, 32);

      // Χρυσός σκελετός / άκρα φτερών
      g.lineStyle(2, 0xfbbf24, 0.9);
      g.lineBetween(15, 24, 7, 8);
      g.lineBetween(15, 32, 7, 48);

      // Κύρια άτρακτος
      g.fillStyle(0x0f172a, 1);
      g.fillEllipse(28, 28, 42, 20);
      g.fillStyle(0x2563eb, 1);
      g.fillEllipse(28, 28, 36, 15);

      // Χρυσή ράχη & μύτη
      g.fillStyle(0xf59e0b, 1);
      g.fillTriangle(50, 28, 30, 21, 30, 35);

      // Φωτεινή γέφυρα
      g.fillStyle(0xe0f2fe, 1);
      g.fillEllipse(36, 28, 10, 6);

      g.generateTexture('argo-ship', 56, 56);
      g.destroy();
    }

    // Πολυγωνικός αστεροειδής με σκιά και κρατήρες
    if (!this.textures.exists('asteroid-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      const pts = [
        { x: 24, y: 4 },
        { x: 40, y: 11 },
        { x: 44, y: 26 },
        { x: 35, y: 41 },
        { x: 18, y: 43 },
        { x: 6, y: 31 },
        { x: 8, y: 14 }
      ];
      g.fillStyle(0x334155, 1);
      g.fillPoints(pts, true);

      g.lineStyle(1.5, 0x64748b, 0.75);
      g.strokePoints(pts, true);

      // Σκιά στην κάτω-δεξιά πλευρά
      g.fillStyle(0x1e293b, 0.65);
      g.fillCircle(31, 31, 11);

      // Κρατήρες
      g.fillStyle(0x1e293b, 0.8);
      g.fillCircle(17, 17, 4.5);
      g.fillCircle(28, 15, 3);
      g.fillCircle(22, 30, 3.5);

      g.generateTexture('asteroid-tex', 48, 48);
      g.destroy();
    }

    // Μαλακή υφή για νεφελώματα (ομόκεντρα απαλά στρώματα χωρίς σκληρή άκρη)
    if (!this.textures.exists('nebula-soft')) {
      const size = 320;
      const center = size / 2;
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      for (let r = center; r > 10; r -= 14) {
        const t = 1 - r / center;
        g.fillStyle(0xffffff, t * t * 0.045);
        g.fillCircle(center, center, r);
      }
      g.generateTexture('nebula-soft', size, size);
      g.destroy();
    }

    // Σωματίδιο αστρόσκονης / κινητήρων
    if (!this.textures.exists('spark-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xffffff, 1);
      g.fillCircle(4, 4, 4);
      g.generateTexture('spark-tex', 8, 8);
      g.destroy();
    }
  }

  createAtmosphere() {
    this.add.rectangle(this.worldW / 2, this.worldH / 2, this.worldW, this.worldH, 0x050914);

    // Μακρινά αστέρια (parallax 0.3)
    for (let i = 0; i < 280; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, this.worldW),
        Phaser.Math.Between(0, this.worldH),
        Phaser.Math.FloatBetween(0.6, 1.7),
        0xe2e8f0,
        Phaser.Math.FloatBetween(0.2, 0.7)
      );
      star.setScrollFactor(0.3);
    }

    // Απαλά νεφελώματα τύπου Sunless Skies (parallax 0.6)
    const nebulaTints = [0x1e40af, 0x5b21b6, 0x0f766e, 0x92400e];
    for (let i = 0; i < 18; i++) {
      const tint = nebulaTints[i % nebulaTints.length];
      const cloud = this.add.image(
        Phaser.Math.Between(180, this.worldW - 180),
        Phaser.Math.Between(180, this.worldH - 180),
        'nebula-soft'
      );
      cloud.setTint(tint);
      cloud.setScale(Phaser.Math.FloatBetween(1.1, 2.2));
      cloud.setScrollFactor(0.6);
    }

    // Αστρόσκονη (parallax 1.0)
    for (let i = 0; i < 180; i++) {
      this.add.circle(
        Phaser.Math.Between(0, this.worldW),
        Phaser.Math.Between(0, this.worldH),
        Phaser.Math.FloatBetween(0.9, 2.2),
        0xfef3c7,
        Phaser.Math.FloatBetween(0.22, 0.8)
      );
    }
  }

  createPlanets() {
    this.planetZones = [];
    PLANETS.forEach((p, idx) => {
      // Απαλή ατμοσφαιρική άλως χωρίς σκληρό περίγραμμα
      const halo = this.add.image(p.x, p.y, 'nebula-soft');
      halo.setTint(p.color);
      halo.setScale(0.75);

      const g = this.add.graphics({ x: p.x, y: p.y });
      const radius = 48;

      // Βασικός δίσκος πλανήτη
      g.fillStyle(p.color, 0.95);
      g.fillCircle(0, 0, radius);

      // Διακοσμητικές ζώνες / ηπείροι
      g.fillStyle(0xffffff, 0.14);
      g.fillEllipse(-10, -14, 34, 14);
      g.fillEllipse(12, 10, 28, 12);

      // Σκιά στη μία πλευρά για όγκο
      g.fillStyle(0x050914, 0.36);
      g.fillCircle(12, 10, radius * 0.92);

      // Προαιρετικός δακτύλιος σε έναν από τους πλανήτες
      if (idx === 0) {
        g.lineStyle(4, 0xe0f2fe, 0.35);
        g.strokeEllipse(0, 0, 132, 34);
      }

      this.add.text(p.x, p.y + 68, p.name, {
        fontSize: '14px',
        color: '#f8fafc',
        backgroundColor: 'rgba(10,17,34,0.82)',
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5);

      this.planetZones.push({ data: p, x: p.x, y: p.y, radius: 102 });
    });
  }

  createAsteroids(count) {
    for (let i = 0; i < count; i++) {
      const x = Phaser.Math.Between(120, this.worldW - 120);
      const y = Phaser.Math.Between(120, this.worldH - 120);
      if (Phaser.Math.Distance.Between(x, y, this.worldW / 2, this.worldH / 2) < 260) continue;

      const ast = this.physics.add.image(x, y, 'asteroid-tex');
      ast.setScale(Phaser.Math.FloatBetween(0.75, 1.55));
      ast.setVelocity(Phaser.Math.Between(-20, 20), Phaser.Math.Between(-20, 20));
      ast.setAngularVelocity(Phaser.Math.Between(-22, 22));
      ast.setCollideWorldBounds(true);
      ast.setBounce(0.8);
      this.asteroids.push(ast);
    }
  }

  createShip(x, y) {
    this.thrusterParticles = this.add.particles(0, 0, 'spark-tex', {
      speed: { min: 15, max: 55 },
      scale: { start: 0.55, end: 0 },
      alpha: { start: 0.8, end: 0 },
      lifespan: 420,
      tint: [0x38bdf8, 0xfbbf24],
      emitting: false
    });

    this.ship = this.physics.add.image(x, y, 'argo-ship');
    this.ship.setDamping(true);
    this.ship.setDrag(0.95);
    this.ship.setMaxVelocity(this.cruiseMaxSpeed);
    this.ship.setCollideWorldBounds(true);

    // Ασπίδα μόνο όταν ενεργοποιείται
    this.shieldGraphic = this.add.circle(x, y, 38, 0x38bdf8, 0.22);
    this.shieldGraphic.setStrokeStyle(2, 0x7dd3fc, 0.9);
    this.shieldGraphic.setVisible(false);

    this.promptText = this.add.text(x, y - 50, '', {
      fontSize: '13px',
      color: '#fde68a',
      backgroundColor: 'rgba(10,17,34,0.9)',
      padding: { x: 8, y: 4 }
    }).setOrigin(0.5).setVisible(false);
  }

  createMiniRadar() {
    this.radarW = 160;
    this.radarH = 120;
    this.radarX = this.scale.width - this.radarW - 16;
    this.radarY = 14;

    this.radarGraphics = this.add.graphics();
    this.radarGraphics.setScrollFactor(0);
    this.radarGraphics.setDepth(15);

    this.scale.on('resize', (gameSize) => {
      this.radarX = gameSize.width - this.radarW - 16;
    });
  }

  updateMiniRadar() {
    const g = this.radarGraphics;
    g.clear();

    g.fillStyle(0x0a1122, 0.84);
    g.lineStyle(1.5, 0xfbbf24, 0.45);
    g.fillRoundedRect(this.radarX, this.radarY, this.radarW, this.radarH, 8);
    g.strokeRoundedRect(this.radarX, this.radarY, this.radarW, this.radarH, 8);

    this.planetZones.forEach((zone) => {
      const px = this.radarX + (zone.x / this.worldW) * this.radarW;
      const py = this.radarY + (zone.y / this.worldH) * this.radarH;
      g.fillStyle(zone.data.color, 1);
      g.fillCircle(px, py, 4);
    });

    const sx = this.radarX + (this.ship.x / this.worldW) * this.radarW;
    const sy = this.radarY + (this.ship.y / this.worldH) * this.radarH;
    g.fillStyle(0xffffff, 1);
    g.fillCircle(sx, sy, 3);
  }

  setupControls() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      shift: Phaser.Input.Keyboard.KeyCodes.SHIFT,
      c: Phaser.Input.Keyboard.KeyCodes.C,
      e: Phaser.Input.Keyboard.KeyCodes.E
    });

    this.input.gamepad.on('connected', (pad) => {
      const statusEl = document.getElementById('gamepad-status');
      if (statusEl) statusEl.textContent = `Χειριστήριο: ${pad.id}`;
    });
  }

  setupModal() {
    const closeBtn = document.getElementById('close-modal-btn');
    closeBtn.addEventListener('click', () => this.closePlanetModal());
  }

  openPlanetModal(planet) {
    this.modalOpen = true;
    this.activePlanet = planet;
    this.ship.setVelocity(0, 0);
    this.ship.setAcceleration(0, 0);

    const modal = document.getElementById('mission-modal');
    const titleEl = document.getElementById('planet-title');
    const challengeEl = document.getElementById('planet-challenge');
    const choicesEl = document.getElementById('crew-choices');
    const feedbackEl = document.getElementById('mission-feedback');
    const closeBtn = document.getElementById('close-modal-btn');

    titleEl.textContent = `🪐 ${planet.name}`;
    challengeEl.textContent = planet.challenge;
    feedbackEl.textContent = 'Διάλεξε μέλος του πληρώματος (μοχλός/σταυρός + A/X).';
    choicesEl.innerHTML = '';
    this.modalButtons = [];

    Object.values(CHARACTERS).forEach((char) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'crew-btn';
      btn.innerHTML = `<span class="avatar">${char.avatar}</span><span class="name">${char.name}</span><span class="role">${char.role}</span>`;
      btn.addEventListener('click', () => {
        if (planet.bestIds.includes(char.id)) {
          feedbackEl.textContent = `✅ ${char.name}: ${planet.successText}`;
        } else {
          feedbackEl.textContent = `💡 ${char.name} προσπαθεί, αλλά... ${planet.hintText}`;
        }
      });
      choicesEl.appendChild(btn);
      this.modalButtons.push(btn);
    });

    this.modalButtons.push(closeBtn);
    this.selectedModalIndex = 0;
    modal.classList.remove('hidden');
    this.highlightModalButton();
  }

  getGridColumns() {
    const choicesEl = document.getElementById('crew-choices');
    if (!choicesEl) return 4;
    const cols = getComputedStyle(choicesEl).gridTemplateColumns.split(' ').filter(Boolean).length;
    return Math.max(1, cols);
  }

  moveModalSelection(dx, dy) {
    const total = this.modalButtons.length;
    if (total === 0) return;

    const crewCount = total - 1; // το τελευταίο κουμπί είναι το closeBtn
    const cols = this.getGridColumns();
    const isOnCloseBtn = this.selectedModalIndex === total - 1;

    if (dx !== 0) {
      this.selectedModalIndex = (this.selectedModalIndex + dx + total) % total;
    } else if (dy !== 0) {
      if (isOnCloseBtn) {
        if (dy < 0) {
          // Από το κουμπί επιστροφής πήγαινε στην τελευταία γραμμή του πληρώματος
          const lastRowStart = Math.floor((crewCount - 1) / cols) * cols;
          this.selectedModalIndex = Math.min(crewCount - 1, lastRowStart);
        }
      } else {
        const nextIdx = this.selectedModalIndex + dy * cols;
        if (nextIdx >= crewCount) {
          // Αν περάσει την τελευταία γραμμή προς τα κάτω, πήγαινε στο κουμπί επιστροφής
          this.selectedModalIndex = total - 1;
        } else if (nextIdx < 0) {
          this.selectedModalIndex = total - 1;
        } else {
          this.selectedModalIndex = nextIdx;
        }
      }
    }

    this.highlightModalButton();
  }

  highlightModalButton() {
    this.modalButtons.forEach((btn, idx) => {
      const selected = idx === this.selectedModalIndex;
      btn.classList.toggle('gamepad-selected', selected);
      if (selected) {
        btn.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  closePlanetModal() {
    this.modalOpen = false;
    this.activePlanet = null;
    this.modalButtons.forEach((btn) => btn.classList.remove('gamepad-selected'));
    document.getElementById('mission-modal').classList.add('hidden');
  }

  isPadButtonJustPressed(pad, index) {
    if (!pad || !pad.buttons || !pad.buttons[index]) return false;
    const pressed = Boolean(pad.buttons[index].pressed);
    const wasPressed = Boolean(this.prevPadButtons[index]);
    return pressed && !wasPressed;
  }

  syncPadButtons(pad) {
    if (!pad || !pad.buttons) return;
    pad.buttons.forEach((btn, idx) => {
      this.prevPadButtons[idx] = Boolean(btn && btn.pressed);
    });
  }

  handleModalGamepad(time, pad) {
    if (!pad || this.modalButtons.length === 0) return;

    const deadzone = 0.45;
    let dx = 0;
    let dy = 0;

    if (Math.abs(pad.leftStick.x) > deadzone) dx = Math.sign(pad.leftStick.x);
    else if (pad.buttons[14] && pad.buttons[14].pressed) dx = -1;
    else if (pad.buttons[15] && pad.buttons[15].pressed) dx = 1;

    if (Math.abs(pad.leftStick.y) > deadzone) dy = Math.sign(pad.leftStick.y);
    else if (pad.buttons[12] && pad.buttons[12].pressed) dy = -1;
    else if (pad.buttons[13] && pad.buttons[13].pressed) dy = 1;

    if ((dx !== 0 || dy !== 0) && time - this.lastUiNavTime > 190) {
      this.lastUiNavTime = time;
      this.moveModalSelection(dx, dy);
    }

    if (this.isPadButtonJustPressed(pad, 0)) {
      const target = this.modalButtons[this.selectedModalIndex];
      if (target) target.click();
    }

    if (this.isPadButtonJustPressed(pad, 1)) {
      this.closePlanetModal();
    }
  }

  fireLaser(time) {
    if (time - this.lastShotTime < 240) return;
    this.lastShotTime = time;

    const angle = this.ship.rotation;
    const muzzleX = this.ship.x + Math.cos(angle) * 28;
    const muzzleY = this.ship.y + Math.sin(angle) * 28;

    const bolt = this.add.circle(muzzleX, muzzleY, 4, 0xfbbf24, 1);
    this.physics.add.existing(bolt);
    bolt.body.setVelocity(Math.cos(angle) * 620, Math.sin(angle) * 620);

    this.time.delayedCall(950, () => {
      if (bolt && bolt.active) bolt.destroy();
    });

    this.lasers.push(bolt);
  }

  activateShield(time) {
    this.shieldActiveUntil = Math.max(this.shieldActiveUntil, time + 1800);
  }

  activateBoost(time) {
    if (time < this.boostCooldownUntil) return;
    this.boostActiveUntil = time + 1800;
    this.boostCooldownUntil = time + 2600;
  }

  update(time) {
    const pad = this.input.gamepad && this.input.gamepad.pad1;

    if (this.modalOpen) {
      this.handleModalGamepad(time, pad);
      this.syncPadButtons(pad);
      return;
    }

    let moveX = 0;
    let moveY = 0;

    if (this.keys.a.isDown || this.cursors.left.isDown) moveX -= 1;
    if (this.keys.d.isDown || this.cursors.right.isDown) moveX += 1;
    if (this.keys.w.isDown || this.cursors.up.isDown) moveY -= 1;
    if (this.keys.s.isDown || this.cursors.down.isDown) moveY += 1;

    if (pad) {
      const deadzone = 0.2;
      const lx = Math.abs(pad.leftStick.x) > deadzone ? pad.leftStick.x : 0;
      const ly = Math.abs(pad.leftStick.y) > deadzone ? pad.leftStick.y : 0;

      if (lx !== 0 || ly !== 0) {
        moveX = lx;
        moveY = ly;
      } else if (pad.buttons && pad.buttons.length >= 16) {
        if (pad.buttons[14] && pad.buttons[14].pressed) moveX -= 1;
        if (pad.buttons[15] && pad.buttons[15].pressed) moveX += 1;
        if (pad.buttons[12] && pad.buttons[12].pressed) moveY -= 1;
        if (pad.buttons[13] && pad.buttons[13].pressed) moveY += 1;
      }

      if (pad.buttons[0] && pad.buttons[0].pressed) this.fireLaser(time);
      if (pad.buttons[1] && pad.buttons[1].pressed) this.activateShield(time);
      if (this.isPadButtonJustPressed(pad, 2)) this.activateBoost(time);
    }

    if (this.keys.space.isDown) this.fireLaser(time);
    if (this.keys.shift.isDown) this.activateShield(time);
    if (Phaser.Input.Keyboard.JustDown(this.keys.c)) this.activateBoost(time);

    const boostOn = time < this.boostActiveUntil;
    const currentMaxSpeed = boostOn ? this.boostMaxSpeed : this.cruiseMaxSpeed;
    const currentAccel = boostOn ? this.boostAccel : this.cruiseAccel;
    this.ship.setMaxVelocity(currentMaxSpeed);

    const len = Math.hypot(moveX, moveY);
    if (len > 0) {
      const nx = moveX / Math.max(1, len);
      const ny = moveY / Math.max(1, len);
      this.ship.setAcceleration(nx * currentAccel, ny * currentAccel);
      this.ship.setRotation(Math.atan2(ny, nx));

      const tailX = this.ship.x - Math.cos(this.ship.rotation) * 24;
      const tailY = this.ship.y - Math.sin(this.ship.rotation) * 24;
      this.thrusterParticles.emitParticleAt(tailX, tailY, boostOn ? 3 : 1);
    } else {
      this.ship.setAcceleration(0, 0);
    }

    const shieldOn = time < this.shieldActiveUntil;
    this.shieldGraphic.setPosition(this.ship.x, this.ship.y);
    this.shieldGraphic.setVisible(shieldOn);

    // Έλεγχος λέιζερ πάνω σε αστεροειδείς
    this.lasers = this.lasers.filter((bolt) => bolt && bolt.active);
    for (const bolt of this.lasers) {
      for (let i = this.asteroids.length - 1; i >= 0; i--) {
        const ast = this.asteroids[i];
        if (!ast || !ast.active) continue;
        if (Phaser.Math.Distance.Between(bolt.x, bolt.y, ast.x, ast.y) < 25 * ast.scaleX) {
          bolt.destroy();
          ast.destroy();
          this.asteroids.splice(i, 1);
          break;
        }
      }
    }

    // Έλεγχος προσέγγισης σε πλανήτη
    let nearbyPlanet = null;
    for (const zone of this.planetZones) {
      if (Phaser.Math.Distance.Between(this.ship.x, this.ship.y, zone.x, zone.y) <= zone.radius) {
        nearbyPlanet = zone.data;
        break;
      }
    }

    if (nearbyPlanet) {
      this.promptText.setPosition(this.ship.x, this.ship.y - 50);
      this.promptText.setText(`Πάτα [Y/Triangle] ή [E] για ${nearbyPlanet.name}`);
      this.promptText.setVisible(true);

      const interactKey = Phaser.Input.Keyboard.JustDown(this.keys.e);
      const interactPad = this.isPadButtonJustPressed(pad, 3);
      if (interactKey || interactPad) {
        this.openPlanetModal(nearbyPlanet);
      }
    } else {
      this.promptText.setVisible(false);
    }

    this.updateMiniRadar();
    this.syncPadButtons(pad);
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-container',
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: '#050914',
  physics: {
    default: 'arcade',
    arcade: { debug: false }
  },
  input: {
    gamepad: true
  },
  scene: MainScene
});