class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
    this.worldW = 2800;
    this.worldH = 2100;

    // Ήρεμη default ταχύτητα & ξέσπασμα με Boost
    this.cruiseMaxSpeed = 125;
    this.boostMaxSpeed = 360;
    this.cruiseAccel = 190;
    this.boostAccel = 560;

    this.lasers = [];
    this.asteroids = [];
    this.planetSprites = [];
    this.beaconSprites = [];
    this.routeNodes = [];
    this.lastShotTime = 0;
    this.shieldActiveUntil = 0;
    this.boostActiveUntil = 0;
    this.boostCooldownUntil = 0;
    this.headlightsOn = false;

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
    this.createCelestialRoute();
    this.createPlanets();
    this.createAsteroids(24);
    this.createShip(620, 420);
    this.createMiniRadar();
    this.setupControls();
    this.setupModal();

    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    this.cameras.main.startFollow(this.ship, true, 0.055, 0.055);
  }

  createTextures() {
    // 1. Αργώ
    if (!this.textures.exists('argo-ship')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });

      g.fillStyle(0x38bdf8, 0.55);
      g.fillTriangle(12, 25, 2, 22, 12, 28);
      g.fillTriangle(12, 35, 2, 32, 12, 38);

      g.fillStyle(0x172554, 1);
      g.fillTriangle(28, 28, 8, 5, 17, 24);
      g.fillTriangle(28, 34, 8, 57, 17, 38);

      g.lineStyle(2, 0xfbbf24, 0.95);
      g.lineBetween(17, 24, 9, 7);
      g.lineBetween(17, 38, 9, 55);

      g.fillStyle(0x090d16, 1);
      g.fillEllipse(30, 32, 46, 22);
      g.fillStyle(0x1d4ed8, 1);
      g.fillEllipse(30, 31, 42, 17);
      g.fillStyle(0x3b82f6, 0.7);
      g.fillEllipse(30, 28, 36, 9);

      g.fillStyle(0xf59e0b, 1);
      g.fillTriangle(55, 31, 33, 23, 33, 39);
      g.lineStyle(1.5, 0xfef08a, 0.85);
      g.lineBetween(18, 31, 48, 31);

      g.fillStyle(0xe0f2fe, 1);
      g.fillEllipse(39, 31, 11, 6);

      g.generateTexture('argo-ship', 62, 62);
      g.destroy();
    }

    // 2. Κώνος προβολέα μπροστά από την Αργώ (RB / L)
    if (!this.textures.exists('headlight-cone')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      for (let i = 12; i >= 1; i--) {
        const t = i / 12;
        g.fillStyle(0xfef3c7, (1 - t) * 0.06 + 0.012);
        g.fillTriangle(0, 95, t * 270, 95 - t * 78, t * 270, 95 + t * 78);
      }
      g.generateTexture('headlight-cone', 270, 190);
      g.destroy();
    }

    // 3. Πολυγωνικός αστεροειδής
    if (!this.textures.exists('asteroid-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      const pts = [
        { x: 25, y: 4 },
        { x: 42, y: 12 },
        { x: 46, y: 27 },
        { x: 37, y: 43 },
        { x: 19, y: 45 },
        { x: 6, y: 33 },
        { x: 8, y: 14 }
      ];
      g.fillStyle(0x283548, 1);
      g.fillPoints(pts, true);

      g.lineStyle(1.6, 0x94a3b8, 0.55);
      g.strokePoints(pts, true);

      g.fillStyle(0x0f172a, 0.55);
      g.fillCircle(32, 32, 13);

      g.fillStyle(0x1e293b, 0.9);
      g.fillCircle(17, 17, 5);
      g.lineStyle(1, 0x64748b, 0.45);
      g.strokeCircle(17, 17, 5);

      g.fillStyle(0x1e293b, 0.85);
      g.fillCircle(29, 15, 3.2);
      g.fillCircle(23, 31, 4);

      g.generateTexture('asteroid-tex', 50, 50);
      g.destroy();
    }

    // 4. Πλούσια υφή νεφελώματος
    if (!this.textures.exists('nebula-rich')) {
      const size = 440;
      const center = size / 2;
      const g = this.make.graphics({ x: 0, y: 0, add: false });

      const subClouds = [
        { ox: 0, oy: 0, maxR: 190, alpha: 0.04 },
        { ox: -55, oy: -35, maxR: 135, alpha: 0.035 },
        { ox: 65, oy: 30, maxR: 145, alpha: 0.034 },
        { ox: -25, oy: 60, maxR: 120, alpha: 0.03 }
      ];

      subClouds.forEach((sc) => {
        for (let r = sc.maxR; r > 10; r -= 14) {
          const t = 1 - r / sc.maxR;
          g.fillStyle(0xffffff, t * t * sc.alpha);
          g.fillCircle(center + sc.ox, center + sc.oy, r);
        }
      });

      g.generateTexture('nebula-rich', size, size);
      g.destroy();
    }

    // 5. Αστρικός Φάρος Πλοήγησης (ρόμβος με δύο τρίγωνα)
    if (!this.textures.exists('route-beacon')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xfbbf24, 0.18);
      g.fillCircle(20, 20, 18);
      g.lineStyle(1.5, 0xfde68a, 0.78);
      g.strokeCircle(20, 20, 11);

      g.fillStyle(0xf59e0b, 1);
      g.fillTriangle(20, 8, 28, 20, 12, 20);
      g.fillTriangle(20, 32, 28, 20, 12, 20);

      g.fillStyle(0xffffff, 0.95);
      g.fillCircle(20, 20, 3.5);
      g.generateTexture('route-beacon', 40, 40);
      g.destroy();
    }

    // 6. Λαμπερό αστέρι
    if (!this.textures.exists('star-flare')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xffffff, 0.95);
      g.fillCircle(12, 12, 2.2);
      g.lineStyle(1, 0xfef9c3, 0.55);
      g.lineBetween(4, 12, 20, 12);
      g.lineBetween(12, 4, 12, 20);
      g.generateTexture('star-flare', 24, 24);
      g.destroy();
    }

    // 7. Σωματίδιο
    if (!this.textures.exists('spark-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xffffff, 1);
      g.fillCircle(4, 4, 4);
      g.generateTexture('spark-tex', 8, 8);
      g.destroy();
    }
  }

  createAtmosphere() {
    this.add.rectangle(this.worldW / 2, this.worldH / 2, this.worldW, this.worldH, 0x040711);

    for (let i = 0; i < 320; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, this.worldW),
        Phaser.Math.Between(0, this.worldH),
        Phaser.Math.FloatBetween(0.6, 1.7),
        0xe2e8f0,
        Phaser.Math.FloatBetween(0.18, 0.7)
      );
      star.setScrollFactor(0.25);
    }

    for (let i = 0; i < 24; i++) {
      const flare = this.add.image(
        Phaser.Math.Between(100, this.worldW - 100),
        Phaser.Math.Between(100, this.worldH - 100),
        'star-flare'
      );
      flare.setScale(Phaser.Math.FloatBetween(0.55, 1.1));
      flare.setAlpha(Phaser.Math.FloatBetween(0.35, 0.78));
      flare.setScrollFactor(0.45);
    }

    const clusters = [
      { x: 750, y: 480, tints: [0x1d4ed8, 0x0284c7, 0x312e81], scale: 1.5 },
      { x: 1320, y: 740, tints: [0x6d28d9, 0x9333ea, 0x1e3a8a], scale: 1.75 },
      { x: 1680, y: 980, tints: [0xb45309, 0xd97706, 0x7c2d12], scale: 1.6 },
      { x: 1220, y: 1360, tints: [0x0f766e, 0x047857, 0x1e40af], scale: 1.7 },
      { x: 2150, y: 1450, tints: [0x4f46e5, 0x7e22ce, 0x0369a1], scale: 1.85 }
    ];

    clusters.forEach((cluster) => {
      cluster.tints.forEach((tint, idx) => {
        const cloud = this.add.image(
          cluster.x + (idx - 1) * 140,
          cluster.y + (idx % 2 === 0 ? -50 : 60),
          'nebula-rich'
        );
        cloud.setTint(tint);
        cloud.setScale(cluster.scale + idx * 0.2);
        cloud.setRotation(idx * 1.1);
        cloud.setAlpha(0.85);
        cloud.setScrollFactor(0.52 + idx * 0.12);
      });
    });

    for (let i = 0; i < 210; i++) {
      this.add.circle(
        Phaser.Math.Between(0, this.worldW),
        Phaser.Math.Between(0, this.worldH),
        Phaser.Math.FloatBetween(0.9, 2.2),
        0xfef3c7,
        Phaser.Math.FloatBetween(0.2, 0.78)
      );
    }
  }

  createCelestialRoute() {
    this.routeNodes = [
      { x: 620, y: 420, label: 'Αφετηρία Αργούς' },
      { x: 950, y: 520, label: 'Πλανήτης Ακουαμάρ' },
      { x: 1310, y: 730, label: 'Πέρασμα Νεφελώματος' },
      { x: 1620, y: 920, label: 'Σπηλιά Λούμινα' },
      { x: 1440, y: 1140, label: 'Φάρος Ιασωνίδας' },
      { x: 1250, y: 1320, label: 'Βράχος Κρονόλιθος' }
    ];

    const routeGfx = this.add.graphics();

    for (let i = 0; i < this.routeNodes.length - 1; i++) {
      const a = this.routeNodes[i];
      const b = this.routeNodes[i + 1];

      routeGfx.lineStyle(18, 0x38bdf8, 0.05);
      routeGfx.lineBetween(a.x, a.y, b.x, b.y);

      const dist = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
      const steps = Math.floor(dist / 36);
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const px = Phaser.Math.Linear(a.x, b.x, t);
        const py = Phaser.Math.Linear(a.y, b.y, t);
        routeGfx.fillStyle(0xfde68a, s % 2 === 0 ? 0.38 : 0.18);
        routeGfx.fillCircle(px, py, s % 2 === 0 ? 2.4 : 1.5);
      }
    }

    this.beaconSprites = [];
    [0, 2, 4].forEach((nodeIdx) => {
      const node = this.routeNodes[nodeIdx];
      const beacon = this.add.image(node.x, node.y, 'route-beacon');
      this.beaconSprites.push(beacon);

      this.add.text(node.x, node.y + 28, node.label, {
        fontSize: '11px',
        color: '#fde68a',
        backgroundColor: 'rgba(9,15,30,0.72)',
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5);
    });
  }

  createPlanets() {
    this.planetZones = [];
    this.planetSprites = [];

    PLANETS.forEach((p, idx) => {
      const halo = this.add.image(p.x, p.y, 'nebula-rich');
      halo.setTint(p.color);
      halo.setScale(0.75);
      halo.setAlpha(0.85);

      const texKey = `planet-tex-${p.id}`;
      if (!this.textures.exists(texKey)) {
        const size = 160;
        const c = size / 2;
        const radius = 48;
        const g = this.make.graphics({ x: 0, y: 0, add: false });

        if (idx === 0) {
          g.lineStyle(5, 0xe0f2fe, 0.32);
          g.strokeEllipse(c, c, 134, 34);
          g.lineStyle(2, 0xfde68a, 0.25);
          g.strokeEllipse(c, c, 146, 40);
        }

        g.fillStyle(p.color, 0.96);
        g.fillCircle(c, c, radius);

        g.fillStyle(0xffffff, 0.16);
        g.fillEllipse(c - 10, c - 15, 36, 13);
        g.fillEllipse(c + 12, c + 9, 28, 11);

        g.fillStyle(0x0f172a, 0.22);
        g.fillEllipse(c - 4, c + 18, 32, 9);

        g.fillStyle(0x040812, 0.38);
        g.fillCircle(c + 13, c + 11, radius * 0.92);

        g.lineStyle(2, 0xffffff, 0.25);
        g.strokeCircle(c, c, radius - 1);

        g.generateTexture(texKey, size, size);
        g.destroy();
      }

      const planetImg = this.add.image(p.x, p.y, texKey);
      this.planetSprites.push(planetImg);

      this.add.text(p.x, p.y + 68, p.name, {
        fontSize: '14px',
        color: '#f8fafc',
        backgroundColor: 'rgba(9,15,30,0.85)',
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5);

      this.planetZones.push({ data: p, x: p.x, y: p.y, radius: 102 });
    });
  }

  createAsteroids(count) {
    for (let i = 0; i < count; i++) {
      const x = Phaser.Math.Between(120, this.worldW - 120);
      const y = Phaser.Math.Between(120, this.worldH - 120);
      if (Phaser.Math.Distance.Between(x, y, 620, 420) < 220) continue;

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
      speed: { min: 18, max: 65 },
      scale: { start: 0.65, end: 0 },
      alpha: { start: 0.85, end: 0 },
      lifespan: 450,
      tint: [0x38bdf8, 0xfbbf24, 0xfef08a],
      emitting: false
    });

    this.burstParticles = this.add.particles(0, 0, 'spark-tex', {
      speed: { min: 40, max: 160 },
      scale: { start: 0.75, end: 0 },
      alpha: { start: 0.9, end: 0 },
      lifespan: 520,
      tint: [0x94a3b8, 0xfbbf24, 0xf97316],
      emitting: false
    });

    this.headlight = this.add.image(x, y, 'headlight-cone');
    this.headlight.setOrigin(0, 0.5);
    this.headlight.setVisible(this.headlightsOn);

    this.ship = this.physics.add.image(x, y, 'argo-ship');
    this.ship.setDamping(true);
    this.ship.setDrag(0.95);
    this.ship.setMaxVelocity(this.cruiseMaxSpeed);
    this.ship.setCollideWorldBounds(true);

    this.shieldGraphic = this.add.circle(x, y, 40, 0x38bdf8, 0.22);
    this.shieldGraphic.setStrokeStyle(2, 0x7dd3fc, 0.95);
    this.shieldGraphic.setVisible(false);

    this.promptText = this.add.text(x, y - 52, '', {
      fontSize: '13px',
      color: '#fde68a',
      backgroundColor: 'rgba(9,15,30,0.92)',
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

    g.fillStyle(0x090f1e, 0.86);
    g.lineStyle(1.5, 0xfbbf24, 0.45);
    g.fillRoundedRect(this.radarX, this.radarY, this.radarW, this.radarH, 8);
    g.strokeRoundedRect(this.radarX, this.radarY, this.radarW, this.radarH, 8);

    if (this.routeNodes.length > 1) {
      g.lineStyle(1, 0xfde68a, 0.35);
      for (let i = 0; i < this.routeNodes.length - 1; i++) {
        const a = this.routeNodes[i];
        const b = this.routeNodes[i + 1];
        g.lineBetween(
          this.radarX + (a.x / this.worldW) * this.radarW,
          this.radarY + (a.y / this.worldH) * this.radarH,
          this.radarX + (b.x / this.worldW) * this.radarW,
          this.radarY + (b.y / this.worldH) * this.radarH
        );
      }
    }

    const cam = this.cameras.main;
    const vx = this.radarX + (cam.scrollX / this.worldW) * this.radarW;
    const vy = this.radarY + (cam.scrollY / this.worldH) * this.radarH;
    const vw = (cam.width / this.worldW) * this.radarW;
    const vh = (cam.height / this.worldH) * this.radarH;
    g.lineStyle(1, 0x94a3b8, 0.45);
    g.strokeRect(vx, vy, vw, vh);

    this.planetZones.forEach((zone) => {
      const px = this.radarX + (zone.x / this.worldW) * this.radarW;
      const py = this.radarY + (zone.y / this.worldH) * this.radarH;
      g.fillStyle(zone.data.color, 1);
      g.fillCircle(px, py, 4);
    });

    const sx = this.radarX + (this.ship.x / this.worldW) * this.radarW;
    const sy = this.radarY + (this.ship.y / this.worldH) * this.radarH;
    g.fillStyle(0xffffff, 1);
    g.fillCircle(sx, sy, 3.2);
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
      e: Phaser.Input.Keyboard.KeyCodes.E,
      l: Phaser.Input.Keyboard.KeyCodes.L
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

    const crewCount = total - 1;
    const cols = this.getGridColumns();
    const isOnCloseBtn = this.selectedModalIndex === total - 1;

    if (dx !== 0) {
      this.selectedModalIndex = (this.selectedModalIndex + dx + total) % total;
    } else if (dy !== 0) {
      if (isOnCloseBtn) {
        if (dy < 0) {
          const lastRowStart = Math.floor((crewCount - 1) / cols) * cols;
          this.selectedModalIndex = Math.min(crewCount - 1, lastRowStart);
        }
      } else {
        const nextIdx = this.selectedModalIndex + dy * cols;
        if (nextIdx >= crewCount || nextIdx < 0) {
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
    if (time - this.lastShotTime < 230) return;
    this.lastShotTime = time;

    const angle = this.ship.rotation;
    const muzzleX = this.ship.x + Math.cos(angle) * 29;
    const muzzleY = this.ship.y + Math.sin(angle) * 29;

    const bolt = this.add.circle(muzzleX, muzzleY, 4.5, 0xfbbf24, 1);
    this.physics.add.existing(bolt);
    bolt.body.setVelocity(Math.cos(angle) * 640, Math.sin(angle) * 640);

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

  toggleHeadlights() {
    this.headlightsOn = !this.headlightsOn;
    this.headlight.setVisible(this.headlightsOn);
  }

  update(time) {
    this.planetSprites.forEach((img, idx) => {
      img.rotation += (idx % 2 === 0 ? 0.0008 : -0.0006);
    });

    this.beaconSprites.forEach((b, idx) => {
      const pulse = 1 + Math.sin(time * 0.003 + idx) * 0.08;
      b.setScale(pulse);
    });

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
      if (this.isPadButtonJustPressed(pad, 5)) this.toggleHeadlights();
    }

    if (this.keys.space.isDown) this.fireLaser(time);
    if (this.keys.shift.isDown) this.activateShield(time);
    if (Phaser.Input.Keyboard.JustDown(this.keys.c)) this.activateBoost(time);
    if (Phaser.Input.Keyboard.JustDown(this.keys.l)) this.toggleHeadlights();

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

      const tailX = this.ship.x - Math.cos(this.ship.rotation) * 26;
      const tailY = this.ship.y - Math.sin(this.ship.rotation) * 26;
      this.thrusterParticles.emitParticleAt(tailX, tailY, boostOn ? 4 : 1);
    } else {
      this.ship.setAcceleration(0, 0);
    }

    if (this.headlightsOn) {
      this.headlight.setPosition(
        this.ship.x + Math.cos(this.ship.rotation) * 24,
        this.ship.y + Math.sin(this.ship.rotation) * 24
      );
      this.headlight.setRotation(this.ship.rotation);
      this.headlight.setScale(boostOn ? 1.2 : 1, boostOn ? 1.1 : 1);
    }

    const shieldOn = time < this.shieldActiveUntil;
    this.shieldGraphic.setPosition(this.ship.x, this.ship.y);
    this.shieldGraphic.setVisible(shieldOn);

    this.lasers = this.lasers.filter((bolt) => bolt && bolt.active);
    for (const bolt of this.lasers) {
      for (let i = this.asteroids.length - 1; i >= 0; i--) {
        const ast = this.asteroids[i];
        if (!ast || !ast.active) continue;
        if (Phaser.Math.Distance.Between(bolt.x, bolt.y, ast.x, ast.y) < 25 * ast.scaleX) {
          this.burstParticles.emitParticleAt(ast.x, ast.y, 16);
          bolt.destroy();
          ast.destroy();
          this.asteroids.splice(i, 1);
          break;
        }
      }
    }

    let nearbyPlanet = null;
    for (const zone of this.planetZones) {
      if (Phaser.Math.Distance.Between(this.ship.x, this.ship.y, zone.x, zone.y) <= zone.radius) {
        nearbyPlanet = zone.data;
        break;
      }
    }

    if (nearbyPlanet) {
      this.promptText.setPosition(this.ship.x, this.ship.y - 52);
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
  backgroundColor: '#040711',
  physics: {
    default: 'arcade',
    arcade: { debug: false }
  },
  input: {
    gamepad: true
  },
  scene: MainScene
});