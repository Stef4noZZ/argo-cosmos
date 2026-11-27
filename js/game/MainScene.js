class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
    this.lasers = [];
    this.asteroids = [];
    this.lastShotTime = 0;
    this.shieldActiveUntil = 0;
    this.activePlanet = null;
    this.modalOpen = false;
  }

  create() {
    const worldW = 2400;
    const worldH = 1800;
    this.physics.world.setBounds(0, 0, worldW, worldH);

    this.createTextures();
    this.createStarfield(worldW, worldH);
    this.createPlanets();
    this.createAsteroids(worldW, worldH, 24);
    this.createShip(worldW / 2, worldH / 2);
    this.setupControls();
    this.setupModal();

    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.startFollow(this.ship, true, 0.08, 0.08);
  }

  createTextures() {
    if (!this.textures.exists('argo-ship')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x38bdf8, 1);
      g.fillTriangle(42, 24, 8, 8, 16, 24);
      g.fillTriangle(42, 24, 8, 40, 16, 24);
      g.fillStyle(0xfbbf24, 1);
      g.fillEllipse(24, 24, 34, 18);
      g.fillStyle(0xe0f2fe, 1);
      g.fillCircle(31, 24, 5);
      g.generateTexture('argo-ship', 48, 48);
      g.destroy();
    }

    if (!this.textures.exists('asteroid-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x475569, 1);
      g.fillCircle(20, 20, 18);
      g.fillStyle(0x334155, 1);
      g.fillCircle(14, 15, 6);
      g.fillCircle(26, 25, 5);
      g.generateTexture('asteroid-tex', 40, 40);
      g.destroy();
    }
  }

  createStarfield(w, h) {
    this.add.rectangle(w / 2, h / 2, w, h, 0x070d1f);
    for (let i = 0; i < 240; i++) {
      const x = Phaser.Math.Between(0, w);
      const y = Phaser.Math.Between(0, h);
      const r = Phaser.Math.FloatBetween(0.8, 2.4);
      const alpha = Phaser.Math.FloatBetween(0.25, 0.9);
      this.add.circle(x, y, r, 0xf8fafc, alpha);
    }
  }

  createPlanets() {
    this.planetZones = [];
    PLANETS.forEach((p) => {
      this.add.circle(p.x, p.y, 76, p.color, 0.14);
      this.add.circle(p.x, p.y, 46, p.color, 0.92);
      this.add.text(p.x, p.y + 62, p.name, {
        fontSize: '14px',
        color: '#f8fafc',
        backgroundColor: 'rgba(15,23,42,0.75)',
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5);

      this.planetZones.push({ data: p, x: p.x, y: p.y, radius: 95 });
    });
  }

  createAsteroids(w, h, count) {
    for (let i = 0; i < count; i++) {
      const x = Phaser.Math.Between(120, w - 120);
      const y = Phaser.Math.Between(120, h - 120);
      if (Phaser.Math.Distance.Between(x, y, w / 2, h / 2) < 220) continue;

      const ast = this.physics.add.image(x, y, 'asteroid-tex');
      ast.setScale(Phaser.Math.FloatBetween(0.7, 1.5));
      ast.setVelocity(Phaser.Math.Between(-35, 35), Phaser.Math.Between(-35, 35));
      ast.setAngularVelocity(Phaser.Math.Between(-30, 30));
      ast.setCollideWorldBounds(true);
      ast.setBounce(0.8);
      this.asteroids.push(ast);
    }
  }

  createShip(x, y) {
    this.ship = this.physics.add.image(x, y, 'argo-ship');
    this.ship.setDamping(true);
    this.ship.setDrag(0.96);
    this.ship.setMaxVelocity(360);
    this.ship.setCollideWorldBounds(true);

    this.shieldGraphic = this.add.circle(x, y, 36, 0x38bdf8, 0.25);
    this.shieldGraphic.setStrokeStyle(2, 0x7dd3fc, 0.9);
    this.shieldGraphic.setVisible(false);

    this.promptText = this.add.text(x, y - 45, '', {
      fontSize: '13px',
      color: '#fde68a',
      backgroundColor: 'rgba(15,23,42,0.85)',
      padding: { x: 8, y: 4 }
    }).setOrigin(0.5).setVisible(false);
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
      e: Phaser.Input.Keyboard.KeyCodes.E
    });

    this.input.gamepad.on('connected', (pad) => {
      const statusEl = document.getElementById('gamepad-status');
      if (statusEl) statusEl.textContent = `Χειριστήριο συνδεδεμένο: ${pad.id}`;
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

    const modal = document.getElementById('mission-modal');
    const titleEl = document.getElementById('planet-title');
    const challengeEl = document.getElementById('planet-challenge');
    const choicesEl = document.getElementById('crew-choices');
    const feedbackEl = document.getElementById('mission-feedback');

    titleEl.textContent = `🪐 ${planet.name}`;
    challengeEl.textContent = planet.challenge;
    feedbackEl.textContent = 'Διάλεξε μέλος του πληρώματος για αυτή την αποστολή.';
    choicesEl.innerHTML = '';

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
    });

    modal.classList.remove('hidden');
  }

  closePlanetModal() {
    this.modalOpen = false;
    this.activePlanet = null;
    document.getElementById('mission-modal').classList.add('hidden');
  }

  fireLaser(time) {
    if (time - this.lastShotTime < 220) return;
    this.lastShotTime = time;

    const angle = this.ship.rotation;
    const muzzleX = this.ship.x + Math.cos(angle) * 26;
    const muzzleY = this.ship.y + Math.sin(angle) * 26;

    const bolt = this.add.circle(muzzleX, muzzleY, 4, 0xfbbf24, 1);
    this.physics.add.existing(bolt);
    bolt.body.setVelocity(Math.cos(angle) * 650, Math.sin(angle) * 650);

    this.time.delayedCall(900, () => {
      if (bolt && bolt.active) bolt.destroy();
    });

    this.lasers.push(bolt);
  }

  activateShield(time) {
    this.shieldActiveUntil = Math.max(this.shieldActiveUntil, time + 1800);
  }

  update(time) {
    if (this.modalOpen) return;

    const pad = this.input.gamepad && this.input.gamepad.pad1;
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
    }

    const len = Math.hypot(moveX, moveY);
    if (len > 0) {
      const nx = moveX / Math.max(1, len);
      const ny = moveY / Math.max(1, len);
      this.ship.setAcceleration(nx * 520, ny * 520);
      this.ship.setRotation(Math.atan2(ny, nx));
    } else {
      this.ship.setAcceleration(0, 0);
    }

    if (this.keys.space.isDown) this.fireLaser(time);
    if (this.keys.shift.isDown) this.activateShield(time);

    const shieldOn = time < this.shieldActiveUntil;
    this.shieldGraphic.setPosition(this.ship.x, this.ship.y);
    this.shieldGraphic.setVisible(shieldOn);

    // Έλεγχος λέιζερ πάνω σε αστεροειδείς
    this.lasers = this.lasers.filter((bolt) => bolt && bolt.active);
    for (const bolt of this.lasers) {
      for (let i = this.asteroids.length - 1; i >= 0; i--) {
        const ast = this.asteroids[i];
        if (!ast || !ast.active) continue;
        if (Phaser.Math.Distance.Between(bolt.x, bolt.y, ast.x, ast.y) < 24 * ast.scaleX) {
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
      this.promptText.setPosition(this.ship.x, this.ship.y - 45);
      this.promptText.setText(`Πάτα [E] ή [Y/Triangle] για ${nearbyPlanet.name}`);
      this.promptText.setVisible(true);

      const interactKey = Phaser.Input.Keyboard.JustDown(this.keys.e);
      const interactPad = Boolean(pad && pad.buttons[3] && pad.buttons[3].pressed);
      if (interactKey || interactPad) {
        this.openPlanetModal(nearbyPlanet);
      }
    } else {
      this.promptText.setVisible(false);
    }
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-container',
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: '#070d1f',
  physics: {
    default: 'arcade',
    arcade: { debug: false }
  },
  input: {
    gamepad: true
  },
  scene: MainScene
});