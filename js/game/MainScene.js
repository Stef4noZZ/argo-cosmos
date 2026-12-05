class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
    this.worldW = 2800;
    this.worldH = 2100;

    this.revealRadius = 250;

    this.cruiseMaxSpeed = 40;
    this.boostMaxSpeed = 400;
    this.cruiseAccel = 135;
    this.boostAccel = 520;

    this.laserCooldownMs = 800;
    this.boostDurationMs = 1800;
    this.boostCooldownMs = 3600;

    this.lasers = [];
    this.obstacles = [];
    this.planetSprites = [];
    this.planetZones = [];

    this.lastShotTime = 0;
    this.shieldActive = false;
    this.shieldRadius = 40;
    this.boostActiveUntil = 0;
    this.boostCooldownUntil = 0;
    this.invulnUntil = 0;
    this.headlightsOn = false;

    this.hull = 100;
    this.maxHull = 100;

    this.systems = typeof GAME_SYSTEMS !== 'undefined' ? GAME_SYSTEMS : {};
    this.activeSystem = this.systems['solar-system'] || {
      id: 'solar-system',
      name: 'Ηλιακό Σύστημα',
      data: typeof SOLAR_SYSTEM_DATA !== 'undefined' ? SOLAR_SYSTEM_DATA : null,
      minigames: typeof STAGES !== 'undefined' && Array.isArray(STAGES) ? STAGES : []
    };

    this.stages =
      Array.isArray(this.activeSystem.minigames) && this.activeSystem.minigames.length > 0
        ? this.activeSystem.minigames
        : typeof STAGES !== 'undefined' && Array.isArray(STAGES)
          ? STAGES
          : [STAGE_1, STAGE_2, STAGE_3, STAGE_4];
    this.currentStageIndex = 0;
    this.currentWaypointIndex = 0;
    this.missionPhase = 'TO_B';
    this.scanReminderUntil = 0;
    this.activeMissionTarget = null;
    this.checkpointMessage = '';
    this.checkpointMessageUntil = 0;

    this.missionModalOpen = false;
    this.completeModalOpen = false;
    this.restartModalOpen = false;
    this.mapOpen = false;
    this.galaxyMapOpen = false;
    this.activePlanet = null;
    this.modalOpen = false;
    this.prevPadButtons = {};

    this.fogAndMap = new FogAndMap(this);
    this.galaxyMap = new GalaxyMap(this);
    this.hudAndModals = new HudAndModals(this);

    this.missionStartTime = 0;
    this.missionElapsedMs = 0;
    this.missionBonusSavedMs = 0;
    this.missionTimerStarted = false;
    this.lastFrameTime = 0;
    this.lastHudTickTime = 0;
  }

  create() {
    this.physics.world.setBounds(0, 0, this.worldW, this.worldH);

    this.createTextures();
    this.createAtmosphere();
    this.createSystemOrbits();
    this.createPlanets();
    this.createStageVisuals();
    this.fogAndMap.init();
    this.hudAndModals.init();
    this.setupRestartModal();
    this.setupControls();
    this.loadStage(0, true);
    this.galaxyMap.init();

    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    this.cameras.main.startFollow(this.ship, true, 0.055, 0.055);

    this.scale.on('resize', (gameSize) => {
      this.cameras.resize(gameSize.width, gameSize.height);
    });
  }

  setupRestartModal() {
    const confirmBtn = document.getElementById('confirm-restart-btn');
    const cancelBtn = document.getElementById('cancel-restart-btn');

    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        this.restartCurrentStage();
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        this.closeRestartModal();
      });
    }
  }

  openRestartModal() {
    if (this.restartModalOpen) return;
    const overlay = document.getElementById('restart-confirm-overlay');
    const summaryEl = document.getElementById('restart-summary');
    const stage = this.stages[this.currentStageIndex];

    if (summaryEl && stage) {
      summaryEl.textContent = `Η αποστολή "${stage.name}" θα ξεκινήσει από την αρχή με πλήρες κύτος και μηδενισμένο χρόνο.`;
    }

    this.restartModalOpen = true;
    this.shieldActive = false;
    if (this.ship) {
      this.ship.setVelocity(0, 0);
      this.ship.setAcceleration(0, 0);
    }
    if (overlay) {
      overlay.classList.remove('hidden');
    }
  }

  closeRestartModal() {
    if (!this.restartModalOpen) return;
    const overlay = document.getElementById('restart-confirm-overlay');
    this.restartModalOpen = false;
    if (overlay) {
      overlay.classList.add('hidden');
    }
    if (this.time) {
      this.lastFrameTime = this.time.now;
    }
  }

  restartCurrentStage() {
    this.closeRestartModal();
    this.loadStage(this.currentStageIndex, true);
  }

  createTextures() {
    if (!this.textures.exists('sun-core-tex')) {
      const size = 512;
      const c = size / 2;
      const texture = this.textures.createCanvas('sun-core-tex', size, size);
      const ctx = texture.getContext();
      const corona = ctx.createRadialGradient(c, c, 25, c, c, 238);
      corona.addColorStop(0, 'rgba(255, 202, 93, 0.32)');
      corona.addColorStop(0.35, 'rgba(255, 130, 32, 0.17)');
      corona.addColorStop(0.72, 'rgba(242, 98, 21, 0.06)');
      corona.addColorStop(1, 'rgba(242, 98, 21, 0)');
      ctx.fillStyle = corona;
      ctx.fillRect(0, 0, size, size);

      const core = ctx.createRadialGradient(c - 10, c - 12, 4, c, c, 52);
      core.addColorStop(0, '#fff8d8');
      core.addColorStop(0.36, '#ffe08a');
      core.addColorStop(0.76, '#ffad38');
      core.addColorStop(1, '#f97316');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(c, c, 48, 0, Math.PI * 2);
      ctx.fill();
      texture.refresh();
    }

    if (!this.textures.exists('argo-ship')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });

      g.fillStyle(0x38bdf8, 0.5);
      g.fillTriangle(12, 25, 2, 22, 12, 28);
      g.fillTriangle(12, 35, 2, 32, 12, 38);

      g.fillStyle(0x172554, 1);
      g.fillTriangle(28, 28, 8, 5, 17, 24);
      g.fillTriangle(28, 34, 8, 57, 17, 38);

      g.lineStyle(2, 0xd97706, 0.92);
      g.lineBetween(17, 24, 9, 7);
      g.lineBetween(17, 38, 9, 55);

      g.fillStyle(0x090d16, 1);
      g.fillEllipse(30, 32, 46, 22);
      g.fillStyle(0x1e3a8a, 1);
      g.fillEllipse(30, 31, 42, 17);
      g.fillStyle(0x2563eb, 0.65);
      g.fillEllipse(30, 28, 36, 9);

      g.fillStyle(0xd97706, 1);
      g.fillTriangle(55, 31, 33, 23, 33, 39);
      g.lineStyle(1.4, 0xfcd34d, 0.8);
      g.lineBetween(18, 31, 48, 31);

      g.fillStyle(0xe0f2fe, 1);
      g.fillEllipse(39, 31, 11, 6);

      g.generateTexture('argo-ship', 62, 62);
      g.destroy();
    }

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
      g.fillStyle(0x243042, 1);
      g.fillPoints(pts, true);
      g.lineStyle(1.5, 0x94a3b8, 0.45);
      g.strokePoints(pts, true);
      g.fillStyle(0x0b111e, 0.6);
      g.fillCircle(32, 32, 13);
      g.fillStyle(0x172030, 0.9);
      g.fillCircle(17, 17, 5);
      g.fillCircle(29, 15, 3.2);
      g.fillCircle(23, 31, 4);
      g.generateTexture('asteroid-tex', 50, 50);
      g.destroy();
    }

    if (!this.textures.exists('moving-rock-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x475569, 0.95);
      g.fillCircle(24, 24, 17);
      g.lineStyle(1.5, 0xe2e8f0, 0.55);
      g.strokeCircle(24, 24, 17);
      g.fillStyle(0x1e293b, 0.7);
      g.fillCircle(18, 18, 5);
      g.fillCircle(29, 28, 7);
      g.generateTexture('moving-rock-tex', 48, 48);
      g.destroy();
    }

    if (!this.textures.exists('moon-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xb8c4d2, 1);
      g.fillCircle(24, 24, 18);
      g.fillStyle(0x778497, 0.7);
      g.fillCircle(18, 19, 4);
      g.fillCircle(30, 28, 5);
      g.fillCircle(21, 32, 2.5);
      g.lineStyle(1.5, 0xe2e8f0, 0.8);
      g.strokeCircle(24, 24, 18);
      g.generateTexture('moon-tex', 48, 48);
      g.destroy();
    }

    if (!this.textures.exists('crystal-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x4c1d95, 0.22);
      g.fillCircle(26, 26, 23);
      g.fillStyle(0x7e22ce, 0.92);
      g.fillTriangle(26, 5, 43, 26, 9, 26);
      g.fillTriangle(26, 47, 43, 26, 9, 26);
      g.lineStyle(1.6, 0xd8b4fe, 0.75);
      g.strokeTriangle(26, 5, 43, 26, 9, 26);
      g.strokeTriangle(26, 47, 43, 26, 9, 26);
      g.generateTexture('crystal-tex', 52, 52);
      g.destroy();
    }

    if (!this.textures.exists('nebula-rich')) {
      const size = 440;
      const center = size / 2;
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      const subClouds = [
        { ox: 0, oy: 0, maxR: 190, alpha: 0.038 },
        { ox: -55, oy: -35, maxR: 135, alpha: 0.034 },
        { ox: 65, oy: 30, maxR: 145, alpha: 0.032 },
        { ox: -25, oy: 60, maxR: 120, alpha: 0.028 }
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

    if (!this.textures.exists('route-beacon')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xd97706, 0.18);
      g.fillCircle(24, 24, 20);
      g.lineStyle(1.6, 0xfcd34d, 0.8);
      g.strokeCircle(24, 24, 12);
      g.fillStyle(0xd97706, 1);
      g.fillTriangle(24, 9, 34, 24, 14, 24);
      g.fillTriangle(24, 39, 34, 24, 14, 24);
      g.fillStyle(0xfef3c7, 0.95);
      g.fillCircle(24, 24, 3.5);
      g.generateTexture('route-beacon', 48, 48);
      g.destroy();
    }

    if (!this.textures.exists('target-b-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x059669, 0.2);
      g.fillCircle(28, 28, 24);
      g.lineStyle(1.8, 0x34d399, 0.85);
      g.strokeCircle(28, 28, 15);
      g.fillStyle(0x047857, 1);
      g.fillCircle(28, 28, 9);
      g.fillStyle(0xd1fae5, 0.95);
      g.fillCircle(28, 28, 4);
      g.generateTexture('target-b-tex', 56, 56);
      g.destroy();
    }

    if (!this.textures.exists('star-flare')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(12, 12, 2);
      g.lineStyle(1, 0xfef9c3, 0.45);
      g.lineBetween(5, 12, 19, 12);
      g.lineBetween(12, 5, 12, 19);
      g.generateTexture('star-flare', 24, 24);
      g.destroy();
    }

    if (!this.textures.exists('spark-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xffffff, 1);
      g.fillCircle(4, 4, 4);
      g.generateTexture('spark-tex', 8, 8);
      g.destroy();
    }
  }

  createAtmosphere() {
    this.add.rectangle(this.worldW / 2, this.worldH / 2, this.worldW, this.worldH, 0x03060d);

    const sysData = this.activeSystem && this.activeSystem.data ? this.activeSystem.data : null;
    const sunCfg =
      sysData && sysData.sun
        ? sysData.sun
        : { x: this.worldW / 2, y: this.worldH / 2, scale: 2.35, scrollFactor: 1, alpha: 0.42 };

    this.sunBg = this.add
      .image(sunCfg.x ?? this.worldW / 2, sunCfg.y ?? this.worldH / 2, 'sun-core-tex')
      .setDepth(1)
      .setScale(sunCfg.scale ?? 2.35)
      .setAlpha(sunCfg.alpha ?? 0.42)
      .setScrollFactor(sunCfg.scrollFactor ?? 1);

    for (let i = 0; i < 320; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, this.worldW),
        Phaser.Math.Between(0, this.worldH),
        Phaser.Math.FloatBetween(0.6, 1.6),
        0xcbd5e1,
        Phaser.Math.FloatBetween(0.16, 0.62)
      );
      star.setScrollFactor(0.25);
    }

    for (let i = 0; i < 20; i++) {
      const flare = this.add.image(
        Phaser.Math.Between(120, this.worldW - 120),
        Phaser.Math.Between(120, this.worldH - 120),
        'star-flare'
      );
      flare.setScale(Phaser.Math.FloatBetween(0.5, 0.95));
      flare.setAlpha(Phaser.Math.FloatBetween(0.28, 0.65));
      flare.setScrollFactor(0.45);
    }

    const clusters = [
      { x: 780, y: 560, tints: [0x172554, 0x1e3a8a, 0x0f172a], scale: 1.7 },
      { x: 1360, y: 860, tints: [0x3b0764, 0x1e3a8a, 0x134e4a], scale: 1.9 },
      { x: 1840, y: 1100, tints: [0x451a03, 0x312e81, 0x0f172a], scale: 1.75 },
      { x: 1450, y: 1420, tints: [0x115e59, 0x1e1b4b, 0x090d16], scale: 1.85 },
      { x: 2100, y: 740, tints: [0x312e81, 0x4c1d95, 0x0f172a], scale: 1.9 }
    ];

    clusters.forEach((cluster) => {
      cluster.tints.forEach((tint, idx) => {
        const cloud = this.add.image(
          cluster.x + (idx - 1) * 150,
          cluster.y + (idx % 2 === 0 ? -55 : 65),
          'nebula-rich'
        );
        cloud.setTint(tint);
        cloud.setScale(cluster.scale + idx * 0.22);
        cloud.setRotation(idx * 1.15);
        cloud.setAlpha(0.58);
        cloud.setScrollFactor(0.5 + idx * 0.12);
      });
    });

    for (let i = 0; i < 200; i++) {
      this.add.circle(
        Phaser.Math.Between(0, this.worldW),
        Phaser.Math.Between(0, this.worldH),
        Phaser.Math.FloatBetween(0.8, 2.0),
        0xfef3c7,
        Phaser.Math.FloatBetween(0.16, 0.65)
      );
    }
  }

  createSystemOrbits() {
    const data = this.activeSystem && this.activeSystem.data;
    if (!data || !data.sun || !Array.isArray(data.planets)) return;

    const orbitGraphics = this.add.graphics().setDepth(2);
    data.planets.forEach((planet, idx) => {
      const radius = Phaser.Math.Distance.Between(data.sun.x, data.sun.y, planet.x, planet.y);
      orbitGraphics.lineStyle(idx < 4 ? 1.2 : 1.5, idx < 4 ? 0x67e8f9 : 0x93c5fd, idx < 4 ? 0.18 : 0.12);
      orbitGraphics.strokeCircle(data.sun.x, data.sun.y, radius);
    });

    const sunLabel = this.add
      .text(data.sun.x, data.sun.y + Math.max(84, (data.sun.scale || 1.55) * 58), 'ΗΛΙΟΣ', {
        fontSize: '11px',
        color: '#fde68a',
        backgroundColor: 'rgba(7,12,24,0.72)',
        padding: { x: 7, y: 3 },
        letterSpacing: 2
      })
      .setOrigin(0.5)
      .setDepth(3);
    this.sunLabel = sunLabel;
  }

  createPlanetTexture(planet) {
    const textureKey = `planet-tex-${planet.id}`;
    if (this.textures.exists(textureKey)) return;

    const size = 256;
    const center = size / 2;
    const radius =
      planet.visualRadius ?? (planet.id === 'jupiter' ? 76 : planet.id === 'saturn' ? 70 : 66);
    const texture = this.textures.createCanvas(textureKey, size, size);
    const ctx = texture.getContext();
    let seed = planet.id.split('').reduce((value, char) => value + char.charCodeAt(0), 0);
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    ctx.clearRect(0, 0, size, size);

    if (planet.hasRings) {
      ctx.save();
      ctx.translate(center, center);
      ctx.scale(1, 0.3);
      ctx.strokeStyle = 'rgba(250, 204, 120, 0.54)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.68, radius * 1.68, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 232, 175, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.48, radius * 1.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(center, center, radius, 0, Math.PI * 2);
    ctx.clip();

    const baseColor = `#${planet.color.toString(16).padStart(6, '0')}`;
    const surface = ctx.createRadialGradient(center - radius * 0.42, center - radius * 0.48, radius * 0.08, center, center, radius * 1.18);
    surface.addColorStop(0, '#ffffff');
    surface.addColorStop(0.16, baseColor);
    surface.addColorStop(0.68, baseColor);
    surface.addColorStop(1, '#07101e');
    ctx.fillStyle = surface;
    ctx.fillRect(center - radius, center - radius, radius * 2, radius * 2);

    if (['jupiter', 'saturn', 'uranus', 'neptune'].includes(planet.id)) {
      const bandColors =
        planet.id === 'jupiter' || planet.id === 'saturn'
          ? ['rgba(255,235,195,0.26)', 'rgba(71,35,25,0.25)', 'rgba(255,213,147,0.18)']
          : ['rgba(210,250,255,0.28)', 'rgba(10,48,93,0.18)', 'rgba(220,250,255,0.2)'];
      bandColors.forEach((color, bandIndex) => {
        const y = center - radius * 0.7 + bandIndex * radius * 0.48;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(center - radius, y);
        ctx.bezierCurveTo(center - radius * 0.25, y - 10, center + radius * 0.25, y + 10, center + radius, y - 3);
        ctx.lineTo(center + radius, y + 12);
        ctx.bezierCurveTo(center + radius * 0.25, y + 22, center - radius * 0.25, y + 2, center - radius, y + 15);
        ctx.closePath();
        ctx.fill();
      });

      if (planet.id === 'jupiter') {
        ctx.fillStyle = 'rgba(190, 75, 43, 0.75)';
        ctx.beginPath();
        ctx.ellipse(center + 26, center + 25, 15, 8, -0.15, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (planet.id === 'earth') {
      for (let i = 0; i < 13; i++) {
        const x = center + (random() - 0.5) * radius * 1.5;
        const y = center + (random() - 0.5) * radius * 1.5;
        const rx = 5 + random() * 12;
        const ry = 4 + random() * 9;
        if (Phaser.Math.Distance.Between(x, y, center, center) > radius * 0.78) continue;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(194, 183, 118, 0.85)' : 'rgba(64, 148, 105, 0.9)';
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(230, 250, 255, 0.35)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const y = center - radius * 0.55 + i * radius * 0.34;
        ctx.beginPath();
        ctx.ellipse(center, y, radius * 0.7, 5 + random() * 4, -0.18, 0.1, Math.PI - 0.1);
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < 12; i++) {
        const x = center + (random() - 0.5) * radius * 1.45;
        const y = center + (random() - 0.5) * radius * 1.45;
        const craterRadius = 2 + random() * 5;
        if (Phaser.Math.Distance.Between(x, y, center, center) > radius * 0.82) continue;
        ctx.fillStyle = 'rgba(5, 10, 20, 0.2)';
        ctx.beginPath();
        ctx.arc(x, y, craterRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    const shadow = ctx.createRadialGradient(center - radius * 0.4, center - radius * 0.4, radius * 0.35, center + radius * 0.12, center + radius * 0.1, radius * 1.15);
    shadow.addColorStop(0, 'rgba(1, 6, 18, 0)');
    shadow.addColorStop(0.6, 'rgba(1, 6, 18, 0.12)');
    shadow.addColorStop(1, 'rgba(1, 6, 18, 0.82)');
    ctx.fillStyle = shadow;
    ctx.fillRect(center - radius, center - radius, radius * 2, radius * 2);
    ctx.restore();

    ctx.strokeStyle = 'rgba(232, 248, 255, 0.56)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(center, center, radius - 1, 0, Math.PI * 2);
    ctx.stroke();
    texture.refresh();
  }

  createPlanets() {
    this.planetZones = [];
    this.planetSprites = [];

    const sysData = this.activeSystem && this.activeSystem.data ? this.activeSystem.data : null;
    const sourceList =
      sysData && Array.isArray(sysData.planets)
        ? sysData.planets
        : typeof PLANETS !== 'undefined'
          ? PLANETS
          : [];

    sourceList.forEach((p, idx) => {
      const px = Phaser.Math.Clamp(p.x, 340, this.worldW - 260);
      const py = Phaser.Math.Clamp(p.y, 260, this.worldH - 260);

      const halo = this.add.image(px, py, 'nebula-rich');
      halo.setTint(p.color);
      halo.setScale(0.72);
      halo.setAlpha(0.36);
      halo.setDepth(3);

      this.createPlanetTexture(p);
      const planetImg = this.add.image(px, py, `planet-tex-${p.id}`).setDepth(4);
      const visualRadius = p.visualRadius ?? (p.id === 'jupiter' ? 76 : p.id === 'saturn' ? 70 : 66);
      const label = this.add
        .text(px, py + visualRadius + 18, p.name, {
          fontSize: '13px',
          color: '#f1f5f9',
          backgroundColor: 'rgba(7,12,24,0.82)',
          padding: { x: 7, y: 3 }
        })
        .setOrigin(0.5)
        .setDepth(6);

      this.planetSprites.push(planetImg);
      const zone = {
        data: p,
        x: px,
        y: py,
        baseX: px,
        baseY: py,
        microRadius: p.microRadius ?? 12,
        microSpeed: p.microSpeed ?? 0.00018,
        phase: p.phase ?? idx * 0.7,
        radius: 132,
        visualRadius,
        sprite: planetImg,
        halo,
        label,
        revealed: false,
        rewardUsed: false
      };
      this.planetZones.push(zone);

      planetImg.setInteractive({ useHandCursor: true });
      planetImg.on('pointerdown', () => {
        if (zone.revealed && !this.mapOpen && !this.missionModalOpen && !this.modalOpen && !this.completeModalOpen) {
          this.hudAndModals.openPlanetModal(p);
        }
      });
    });
  }

  createStageVisuals() {
    this.pointASprite = this.add.image(0, 0, 'route-beacon').setDepth(5);
    this.pointALabel = this.add
      .text(0, 0, '', {
        fontSize: '11px',
        color: '#fcd34d',
        backgroundColor: 'rgba(7,12,24,0.84)',
        padding: { x: 6, y: 2 }
      })
      .setOrigin(0.5)
      .setDepth(6);

    this.pointBSprite = this.add.image(0, 0, 'target-b-tex').setDepth(5);
    this.pointBLabel = this.add
      .text(0, 0, '', {
        fontSize: '11px',
        color: '#6ee7b7',
        backgroundColor: 'rgba(7,12,24,0.84)',
        padding: { x: 6, y: 2 }
      })
      .setOrigin(0.5)
      .setDepth(6);

    this.thrusterParticles = this.add
      .particles(0, 0, 'spark-tex', {
        speed: { min: 18, max: 65 },
        scale: { start: 0.65, end: 0 },
        alpha: { start: 0.85, end: 0 },
        lifespan: 450,
        tint: [0x38bdf8, 0xfbbf24, 0xfef08a],
        emitting: false
      })
      .setDepth(7);

    this.burstParticles = this.add
      .particles(0, 0, 'spark-tex', {
        speed: { min: 40, max: 160 },
        scale: { start: 0.75, end: 0 },
        alpha: { start: 0.9, end: 0 },
        lifespan: 520,
        tint: [0x94a3b8, 0xfbbf24, 0x34d399],
        emitting: false
      })
      .setDepth(7);

    this.headlight = this.add.image(0, 0, 'headlight-cone').setOrigin(0, 0.5).setDepth(6);
    this.headlight.setVisible(this.headlightsOn);

    this.ship = this.physics.add.image(520, 620, 'argo-ship').setDepth(8);
    this.ship.setDamping(true);
    this.ship.setDrag(0.95);
    this.ship.setMaxVelocity(this.cruiseMaxSpeed);
    this.ship.setCollideWorldBounds(true);

    this.boostReadyRing = this.add.circle(0, 0, 34).setDepth(7);
    this.boostReadyRing.setStrokeStyle(1.5, 0x38bdf8, 0.45);
    this.boostReadyRing.setFillStyle(0x38bdf8, 0);

    this.shieldGraphic = this.add.circle(0, 0, this.shieldRadius, 0x38bdf8, 0.22).setDepth(9);
    this.shieldGraphic.setStrokeStyle(2, 0x7dd3fc, 0.92);
    this.shieldGraphic.setVisible(false);

    this.promptText = this.add
      .text(0, 0, '', {
        fontSize: '12px',
        color: '#fcd34d',
        backgroundColor: 'rgba(7,12,24,0.92)',
        padding: { x: 8, y: 4 }
      })
      .setOrigin(0.5)
      .setVisible(false)
      .setDepth(13);
  }

  clearObstacles() {
    this.obstacles.forEach((ob) => {
      if (ob.sprite && ob.sprite.active) ob.sprite.destroy();
    });
    this.obstacles = [];
  }

  getSystemObstacles(stage) {
    const sysData = this.activeSystem && this.activeSystem.data ? this.activeSystem.data : null;
    if (!sysData) return [];

    const findPlanet = (id, fallbackX, fallbackY) =>
      this.planetZones.find((z) => z.data && z.data.id === id) || { x: fallbackX, y: fallbackY };

    const moonsCfg = Array.isArray(sysData.moons) ? sysData.moons : [];
    const beltCfg = Array.isArray(sysData.asteroidBelt) ? sysData.asteroidBelt : [];
    const sun = sysData.sun || { x: this.worldW / 2, y: this.worldH / 2 };
    const list = [];

    const hazardKinds = Array.isArray(stage.systemHazards) ? stage.systemHazards : null;
    moonsCfg.forEach((m) => {
      const host = findPlanet(m.anchorId, 1120, 920);
      list.push({
        kind: 'moon',
        id: m.id,
        anchorId: m.anchorId,
        centerX: host.x,
        centerY: host.y,
        x: host.x + Math.cos(m.phase || 0) * (m.orbitR || 110),
        y: host.y + Math.sin(m.phase || 0) * (m.orbitR || 110),
        orbitR: m.orbitR || 110,
        speed: m.speed || 0.00015,
        phase: m.phase || 0,
        scale: m.scale || 0.75
      });
    });

    const asteroidHazardsEnabled = hazardKinds ? hazardKinds.includes('breakable') : true;
    beltCfg.forEach((a) => {
      const phase = a.phase || 0;
      const orbitR = a.orbitR || 0;
      list.push({
        kind: 'breakable',
        x: orbitR ? sun.x + Math.cos(phase) * orbitR : a.x,
        y: orbitR ? sun.y + Math.sin(phase) * orbitR : a.y,
        centerX: sun.x,
        centerY: sun.y,
        orbitR,
        rx: a.rx || 30,
        ry: a.ry || 24,
        speed: a.speed || 0.0006,
        phase,
        scale: a.scale || 1.0,
        damage: a.damage,
        interactive: asteroidHazardsEnabled,
        shieldInteraction: a.shieldInteraction || 'repel'
      });
    });

    return list;
  }

  spawnConfiguredObstacles(stage) {
    const systemObstacles = stage.useSystemLayout ? this.getSystemObstacles(stage) : [];
    const list = [...systemObstacles, ...(stage.obstacles || [])];

    list.forEach((cfg) => {
      const tex =
        cfg.kind === 'moon'
          ? 'moon-tex'
          : cfg.kind === 'breakable'
            ? 'asteroid-tex'
            : cfg.kind === 'moving'
              ? 'moving-rock-tex'
              : 'crystal-tex';

      const sprite = this.physics.add.image(cfg.x, cfg.y, tex).setDepth(6).setVisible(false);
      sprite.setScale(cfg.scale || 1);

      if (cfg.kind === 'breakable') {
        sprite.setAngularVelocity(Phaser.Math.Between(-12, 12));
      }

      this.obstacles.push({
        sprite,
        kind: cfg.kind,
        id: cfg.id || null,
        anchorId: cfg.anchorId || null,
        baseX: cfg.x,
        baseY: cfg.y,
        centerX: cfg.centerX ?? cfg.x,
        centerY: cfg.centerY ?? cfg.y,
        orbitR: cfg.orbitR || 0,
        rx: cfg.rx || 0,
        ry: cfg.ry || 0,
        phase: cfg.phase || 0,
        speed: cfg.speed || 0.0009,
        damage: cfg.damage,
        interactive: cfg.interactive !== false,
        shieldInteraction: cfg.shieldInteraction || 'repel',
        revealed: false
      });
      const obstacle = this.obstacles[this.obstacles.length - 1];
      obstacle.revealed = this.fogAndMap.isPositionDiscovered(sprite.x, sprite.y);
      sprite.setVisible(obstacle.revealed);
    });
  }

  loadStage(stageIdx, fullHeal = false) {
    this.currentStageIndex = Phaser.Math.Clamp(stageIdx, 0, this.stages.length - 1);
    const stage = this.stages[this.currentStageIndex];

    this.currentWaypointIndex = 0;
    this.missionPhase = 'TO_B';
    this.scanReminderUntil = 0;
    this.checkpointMessage = '';
    this.checkpointMessageUntil = 0;
    if (fullHeal) this.hull = this.maxHull;
    this.shieldActive = false;
    this.closeRestartModal();
    this.hudAndModals.closeStageCompleteModal();

    this.missionStartTime = 0;
    this.missionElapsedMs = 0;
    this.missionBonusSavedMs = 0;
    this.missionTimerStarted = false;
    this.lastFrameTime = this.time ? this.time.now : 0;
    this.lastHudTickTime = 0;

    this.ship.setPosition(stage.pointA.x, stage.pointA.y);
    this.ship.setVelocity(0, 0);
    this.ship.setAcceleration(0, 0);
    this.planetZones.forEach((zone) => {
      zone.rewardUsed = false;
    });

    this.pointASprite.setPosition(stage.pointA.x, stage.pointA.y);
    this.pointALabel.setPosition(stage.pointA.x, stage.pointA.y + 30);
    this.pointALabel.setText(stage.pointA.label);

    this.clearObstacles();
    this.spawnConfiguredObstacles(stage);
    this.updateMissionTarget(stage);
    this.fogAndMap.revealFogAt(this.ship.x, this.ship.y);
    this.hudAndModals.updateMissionHud(this.time.now, 0);
    this.hudAndModals.toggleMissionModal(true);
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
      j: Phaser.Input.Keyboard.KeyCodes.J,
      l: Phaser.Input.Keyboard.KeyCodes.L,
      m: Phaser.Input.Keyboard.KeyCodes.M,
      n: Phaser.Input.Keyboard.KeyCodes.N,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC,
      one: Phaser.Input.Keyboard.KeyCodes.ONE,
      two: Phaser.Input.Keyboard.KeyCodes.TWO,
      three: Phaser.Input.Keyboard.KeyCodes.THREE,
      four: Phaser.Input.Keyboard.KeyCodes.FOUR
    });

    this.input.gamepad.on('connected', (pad) => {
      const statusEl = document.getElementById('gamepad-status');
      if (statusEl) {
        statusEl.textContent = `Χειριστήριο: ${pad.id}`;
        statusEl.hidden = false;
      }
    });
  }

  applyCrewPlanetBonus(planet, char, feedbackEl, signalCalibrated = false) {
    const isBest = Array.isArray(planet.bestIds) && planet.bestIds.includes(char.id);
    const zone = this.planetZones.find((z) => z.data && z.data.id === planet.id);

    if (!isBest) {
      feedbackEl.innerHTML = `<span class="feedback-warn">&bull;</span> ${char.name}: ${planet.hintText}`;
      return;
    }

    const stage = this.stages[this.currentStageIndex];
    const waypoint = this.getCurrentWaypoint(stage);
    if (
      zone &&
      waypoint &&
      waypoint.planetId === planet.id &&
      (!waypoint.signalCalibrationRequired || signalCalibrated)
    ) {
      this.completeCurrentWaypoint(stage);
    }

    if (zone && !zone.rewardUsed) {
      zone.rewardUsed = true;
      const prevHull = this.hull;
      this.hull = Math.min(this.maxHull, this.hull + 25);
      this.boostCooldownUntil = 0;
      this.missionBonusSavedMs += 4000;
      const repaired = this.hull - prevHull;
      const hullRecovery = repaired > 0 ? `+${repaired}% κύτος` : 'Κύτος πλήρες';
      feedbackEl.innerHTML = `<span class="feedback-ok">✓</span> ${char.name}: ${planet.successText} (Ενίσχυση: ${hullRecovery}, -4s χρόνος, Boost έτοιμο)`;
      this.hudAndModals.updateMissionHud(this.time.now, this.getEffectiveMissionTime());
    } else {
      feedbackEl.innerHTML = `<span class="feedback-ok">✓</span> ${char.name}: ${planet.successText} (Η ενίσχυση του πλανήτη έχει ήδη ληφθεί).`;
    }
  }

  getCurrentWaypoint(stage = this.stages[this.currentStageIndex]) {
    return Array.isArray(stage.waypoints) ? stage.waypoints[this.currentWaypointIndex] || null : null;
  }

  updateMissionTarget(stage = this.stages[this.currentStageIndex]) {
    const waypoint = this.getCurrentWaypoint(stage);
    const waypointMoon =
      waypoint && waypoint.moonId
        ? this.obstacles.find((obstacle) => obstacle.kind === 'moon' && obstacle.id === waypoint.moonId)
        : null;
    const waypointZone = waypoint && waypoint.planetId
      ? this.planetZones.find((zone) => zone.data.id === waypoint.planetId)
      : null;
    const target = waypointMoon
      ? {
          x: waypointMoon.sprite.x,
          y: waypointMoon.sprite.y,
          label: waypoint.label,
          hudLabel: waypoint.hudLabel || waypoint.label
        }
      : waypointZone
        ? {
            x: waypointZone.x,
            y: waypointZone.y,
            label: waypoint.label || `${waypointZone.data.name} • ΣΑΡΩΣΗ`,
            hudLabel: `Σάρωση • ${waypointZone.data.name}`
          }
        : waypoint
          ? {
              x: waypoint.x,
              y: waypoint.y,
              label: waypoint.label,
              hudLabel: waypoint.label
            }
          : stage.pointB;

    this.activeMissionTarget = target;
    this.pointBSprite.setPosition(target.x, target.y).setVisible(true);
    this.pointBLabel.setPosition(target.x, target.y + 32);
    this.pointBLabel.setText(target.label);
  }

  completeCurrentWaypoint(stage) {
    const waypoint = this.getCurrentWaypoint(stage);
    if (!waypoint) return;

    if (waypoint.onReachText) {
      this.checkpointMessage = waypoint.onReachText;
      this.checkpointMessageUntil = this.time.now + 5000;
    }

    this.currentWaypointIndex += 1;
    this.scanReminderUntil = 0;
    this.burstParticles.emitParticleAt(this.ship.x, this.ship.y, 18);
    this.updateMissionTarget(stage);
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

  fireLaser(time) {
    if (this.shieldActive) return;
    if (time - this.lastShotTime < this.laserCooldownMs) return;
    this.lastShotTime = time;

    const angle = this.ship.rotation;
    const muzzleX = this.ship.x + Math.cos(angle) * 29;
    const muzzleY = this.ship.y + Math.sin(angle) * 29;

    const bolt = this.add.circle(muzzleX, muzzleY, 4.5, 0xfbbf24, 1);
    this.physics.add.existing(bolt);
    bolt.body.setVelocity(Math.cos(angle) * 620, Math.sin(angle) * 620);

    this.time.delayedCall(400, () => {
      if (bolt && bolt.active) bolt.destroy();
    });

    this.lasers.push(bolt);
  }

  activateBoost(time) {
    if (this.shieldActive) return;
    if (time < this.boostCooldownUntil) return;
    this.boostActiveUntil = time + this.boostDurationMs;
    this.boostCooldownUntil = time + this.boostDurationMs + this.boostCooldownMs;
    this.hudAndModals.updateMissionHud(time, this.getEffectiveMissionTime());
  }

  toggleHeadlights() {
    this.headlightsOn = !this.headlightsOn;
    this.headlight.setVisible(this.headlightsOn);
    this.hudAndModals.updateMissionHud(this.time.now, this.getEffectiveMissionTime());
  }

  goToNextStage() {
    if (this.currentStageIndex === this.stages.length - 1) {
      this.galaxyMap.show();
      return;
    }

    this.loadStage(this.currentStageIndex + 1, true);
  }

  destroyObstacle(ob) {
    if (ob.sprite && ob.sprite.active) {
      this.burstParticles.emitParticleAt(ob.sprite.x, ob.sprite.y, 16);
      ob.sprite.destroy();
    }
    const obstacleIndex = this.obstacles.indexOf(ob);
    if (obstacleIndex >= 0) this.obstacles.splice(obstacleIndex, 1);
  }

  handleShipObstacleHit(time, ob, shieldOn) {
    if (shieldOn && ob.shieldInteraction === 'destroy') {
      this.destroyObstacle(ob);
      return;
    }

    if (shieldOn && ob.shieldInteraction !== 'ignore') {
      this.burstParticles.emitParticleAt(this.ship.x, this.ship.y, 10);
      const angle = Phaser.Math.Angle.Between(ob.sprite.x, ob.sprite.y, this.ship.x, this.ship.y);
      this.ship.setVelocity(Math.cos(angle) * 240, Math.sin(angle) * 240);
      this.invulnUntil = time + 500;
      return;
    }

    if (time < this.invulnUntil) return;
    this.invulnUntil = time + 950;
    const dmg = ob.damage ?? (ob.kind === 'crystal' ? 25 : 20);
    this.hull = Math.max(0, this.hull - dmg);
    this.burstParticles.emitParticleAt(this.ship.x, this.ship.y, 18);
    this.cameras.main.shake(160, 0.008);

    const angle = Phaser.Math.Angle.Between(ob.sprite.x, ob.sprite.y, this.ship.x, this.ship.y);
    this.ship.setVelocity(Math.cos(angle) * 210, Math.sin(angle) * 210);

    if (this.hull <= 0) {
      this.hull = this.maxHull;
      this.loadStage(this.currentStageIndex, true);
    }

    this.hudAndModals.updateMissionHud(time, this.getEffectiveMissionTime());
  }

  checkMissionProgress(stage) {
    if (this.missionPhase === 'TO_B') {
      const waypoint = this.getCurrentWaypoint(stage);
      const target = waypoint ? this.activeMissionTarget : stage.pointB;
      const distTarget = Phaser.Math.Distance.Between(this.ship.x, this.ship.y, target.x, target.y);
      if (distTarget <= 62) {
        if (waypoint && waypoint.planetId) {
          this.scanReminderUntil = this.time.now + 2800;
          return;
        }
        if (waypoint) {
          this.completeCurrentWaypoint(stage);
          return;
        }
        this.pointBSprite.setVisible(false);
        this.pointBLabel.setVisible(false);
        if (stage.routeMode === 'forward') {
          this.completeStageAt(stage, stage.pointB);
        } else {
          this.missionPhase = 'TO_A';
          this.burstParticles.emitParticleAt(stage.pointB.x, stage.pointB.y, 24);
          this.hudAndModals.updateMissionHud(this.time.now, this.getEffectiveMissionTime());
        }
      }
    } else if (this.missionPhase === 'TO_A') {
      const distA = Phaser.Math.Distance.Between(this.ship.x, this.ship.y, stage.pointA.x, stage.pointA.y);
      if (distA <= 62) {
        this.completeStageAt(stage, stage.pointA);
      }
    }
  }

  completeStageAt(stage, destination) {
    this.missionPhase = 'COMPLETED';
    const finalTime = this.getEffectiveMissionTime();
    this.burstParticles.emitParticleAt(destination.x, destination.y, 28);
    this.hudAndModals.updateMissionHud(this.time.now, finalTime);
    this.hudAndModals.openStageCompleteModal(stage, finalTime);
  }

  getEffectiveMissionTime() {
    return Math.max(0, this.missionElapsedMs - this.missionBonusSavedMs);
  }

  update(time) {
    const dt = this.lastFrameTime > 0 ? Math.max(0, time - this.lastFrameTime) : 0;
    this.lastFrameTime = time;

    const flightPaused =
      this.missionPhase === 'COMPLETED' ||
      this.galaxyMapOpen ||
      this.missionModalOpen ||
      this.restartModalOpen ||
      this.modalOpen ||
      this.mapOpen ||
      this.completeModalOpen;

    if (!flightPaused) {
      this.missionTimerStarted = true;
      this.missionElapsedMs += dt;
    }

    if (time - this.lastHudTickTime >= 100) {
      this.lastHudTickTime = time;
      this.hudAndModals.updateMissionHud(time, this.getEffectiveMissionTime());
    }

    this.planetZones.forEach((zone, idx) => {
      const ang = time * zone.microSpeed + zone.phase;
      zone.x = zone.baseX + Math.cos(ang) * zone.microRadius;
      zone.y = zone.baseY + Math.sin(ang) * zone.microRadius;

      if (zone.sprite) {
        zone.sprite.setPosition(zone.x, zone.y);
        zone.sprite.rotation += idx % 2 === 0 ? 0.0005 : -0.0004;
      }
      if (zone.halo) zone.halo.setPosition(zone.x, zone.y);
      if (zone.label) zone.label.setPosition(zone.x, zone.y + zone.visualRadius + 18);
    });

    this.pointASprite.setScale(1 + Math.sin(time * 0.003) * 0.08);
    if (this.pointBSprite.visible) {
      this.pointBSprite.setScale(1 + Math.cos(time * 0.004) * 0.1);
    }

    this.obstacles.forEach((ob) => {
      if (!ob.sprite || !ob.sprite.active) return;
      if ((ob.kind === 'moon' || ob.kind === 'moving') && ob.orbitR > 0) {
        if (ob.anchorId) {
          const host = this.planetZones.find((z) => z.data && z.data.id === ob.anchorId);
          if (host) {
            ob.centerX = host.x;
            ob.centerY = host.y;
          }
        }
        const ang = time * ob.speed + ob.phase;
        ob.sprite.x = ob.centerX + Math.cos(ang) * ob.orbitR;
        ob.sprite.y = ob.centerY + Math.sin(ang) * ob.orbitR;
      } else if (ob.kind === 'breakable' && ob.orbitR > 0) {
        const ang = time * ob.speed + ob.phase;
        ob.sprite.x = ob.centerX + Math.cos(ang) * ob.orbitR;
        ob.sprite.y = ob.centerY + Math.sin(ang) * ob.orbitR;
      } else if (ob.kind === 'breakable' && (ob.rx > 0 || ob.ry > 0)) {
        ob.sprite.x = ob.baseX + Math.cos(time * ob.speed + ob.phase) * ob.rx;
        ob.sprite.y = ob.baseY + Math.sin(time * ob.speed + ob.phase) * ob.ry;
      } else if (ob.kind === 'crystal') {
        ob.sprite.rotation += 0.012;
      }
    });

    const stage = this.stages[this.currentStageIndex];
    const waypoint = this.getCurrentWaypoint(stage);
    if (waypoint && waypoint.moonId) this.updateMissionTarget(stage);

    const pad = this.input.gamepad && this.input.gamepad.pad1;

    if (this.galaxyMapOpen) {
      this.shieldActive = false;
      if (this.isPadButtonJustPressed(pad, 0)) this.galaxyMap.enterSelectedSystem();
      this.syncPadButtons(pad);
      return;
    }

    if (this.restartModalOpen) {
      this.shieldActive = false;
      if (this.isPadButtonJustPressed(pad, 0)) {
        this.restartCurrentStage();
      } else if (
        Phaser.Input.Keyboard.JustDown(this.keys.esc) ||
        this.isPadButtonJustPressed(pad, 1) ||
        this.isPadButtonJustPressed(pad, 9)
      ) {
        this.closeRestartModal();
      }
      this.syncPadButtons(pad);
      return;
    }

    if (this.modalOpen) {
      this.shieldActive = false;
      this.hudAndModals.handleModalGamepad(time, pad);
      this.syncPadButtons(pad);
      return;
    }

    if (this.completeModalOpen) {
      this.shieldActive = false;
      if (this.isPadButtonJustPressed(pad, 0) || this.isPadButtonJustPressed(pad, 9)) {
        this.hudAndModals.closeStageCompleteModal();
        this.goToNextStage();
      }
      this.syncPadButtons(pad);
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.j)) {
      this.hudAndModals.toggleMissionModal();
    }

    if (this.missionModalOpen) {
      this.shieldActive = false;
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.esc) ||
        this.isPadButtonJustPressed(pad, 1) ||
        this.isPadButtonJustPressed(pad, 0)
      ) {
        this.hudAndModals.toggleMissionModal(false);
      }
      this.syncPadButtons(pad);
      return;
    }

    const toggleMapKey =
      Phaser.Input.Keyboard.JustDown(this.keys.m) ||
      (this.mapOpen && Phaser.Input.Keyboard.JustDown(this.keys.esc));
    const toggleMapPad =
      this.isPadButtonJustPressed(pad, 8) ||
      (this.mapOpen && this.isPadButtonJustPressed(pad, 1));

    if (toggleMapKey || toggleMapPad) {
      this.fogAndMap.toggleSectorMap();
    }

    if (this.mapOpen) {
      this.shieldActive = false;
      this.syncPadButtons(pad);
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.one)) this.loadStage(0, true);
    if (Phaser.Input.Keyboard.JustDown(this.keys.two)) this.loadStage(1, true);
    if (Phaser.Input.Keyboard.JustDown(this.keys.three)) this.loadStage(2, true);
    if (Phaser.Input.Keyboard.JustDown(this.keys.four)) this.loadStage(3, true);

    const startKey = Phaser.Input.Keyboard.JustDown(this.keys.n);
    const startPad = this.isPadButtonJustPressed(pad, 9);
    if (startKey || startPad) {
      this.openRestartModal();
    }

    const padShieldHeld = Boolean(pad && pad.buttons && pad.buttons[1] && pad.buttons[1].pressed);
    const shieldHeld = Boolean(this.keys.shift.isDown || padShieldHeld);
    if (shieldHeld !== this.shieldActive) {
      this.shieldActive = shieldHeld;
      this.hudAndModals.updateMissionHud(time, this.getEffectiveMissionTime());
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

      if (!this.shieldActive && pad.buttons[0] && pad.buttons[0].pressed) this.fireLaser(time);
      if (!this.shieldActive && this.isPadButtonJustPressed(pad, 2)) this.activateBoost(time);
      if (this.isPadButtonJustPressed(pad, 5)) this.toggleHeadlights();
    }

    if (!this.shieldActive && this.keys.space.isDown) this.fireLaser(time);
    if (!this.shieldActive && Phaser.Input.Keyboard.JustDown(this.keys.c)) this.activateBoost(time);
    if (Phaser.Input.Keyboard.JustDown(this.keys.l)) this.toggleHeadlights();

    const boostOn = !this.shieldActive && time < this.boostActiveUntil;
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

    this.fogAndMap.revealFogAt(this.ship.x, this.ship.y);

    if (this.headlightsOn) {
      this.headlight.setPosition(
        this.ship.x + Math.cos(this.ship.rotation) * 24,
        this.ship.y + Math.sin(this.ship.rotation) * 24
      );
      this.headlight.setRotation(this.ship.rotation);
      this.headlight.setScale(boostOn ? 1.2 : 1, boostOn ? 1.1 : 1);
    }

    this.boostReadyRing.setPosition(this.ship.x, this.ship.y);
    if (boostOn) {
      this.boostReadyRing.setStrokeStyle(2.2, 0x34d399, 0.85);
    } else if (time >= this.boostCooldownUntil && !this.shieldActive) {
      this.boostReadyRing.setStrokeStyle(1.4, 0x38bdf8, 0.35);
    } else {
      this.boostReadyRing.setStrokeStyle(1.2, 0xf59e0b, 0.25);
    }

    this.shieldGraphic.setPosition(this.ship.x, this.ship.y);
    this.shieldGraphic.setVisible(this.shieldActive);

    this.lasers = this.lasers.filter((bolt) => bolt && bolt.active);
    for (const bolt of this.lasers) {
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const ob = this.obstacles[i];
        if (!ob || !ob.sprite || !ob.sprite.active || ob.kind !== 'breakable' || !ob.interactive) continue;
        if (Phaser.Math.Distance.Between(bolt.x, bolt.y, ob.sprite.x, ob.sprite.y) < 25 * ob.sprite.scaleX) {
          bolt.destroy();
          this.destroyObstacle(ob);
          break;
        }
      }
    }

    for (const ob of this.obstacles) {
      if (!ob || !ob.sprite || !ob.sprite.active || !ob.interactive || ob.kind === 'moon') continue;
      const hitRadius = 24 * ob.sprite.scaleX + (this.shieldActive ? this.shieldRadius : 6);
      if (Phaser.Math.Distance.Between(this.ship.x, this.ship.y, ob.sprite.x, ob.sprite.y) < hitRadius) {
        this.handleShipObstacleHit(time, ob, this.shieldActive);
        break;
      }
    }

    this.checkMissionProgress(this.stages[this.currentStageIndex]);

    let nearbyPlanet = null;
    for (const zone of this.planetZones) {
      if (Phaser.Math.Distance.Between(this.ship.x, this.ship.y, zone.x, zone.y) <= zone.radius) {
        nearbyPlanet = zone.data;
        break;
      }
    }

    if (time < this.checkpointMessageUntil) {
      this.promptText.setPosition(this.ship.x, this.ship.y - 52);
      this.promptText.setText(this.checkpointMessage);
      this.promptText.setVisible(true);
    } else if (nearbyPlanet) {
      this.promptText.setPosition(this.ship.x, this.ship.y - 52);
      this.promptText.setText(`Σάρωση: Κλικ / [E] / [Y] — ${nearbyPlanet.name}`);
      this.promptText.setVisible(true);

      const interactKey = Phaser.Input.Keyboard.JustDown(this.keys.e);
      const interactPad = this.isPadButtonJustPressed(pad, 3);
      if (interactKey || interactPad) {
        this.hudAndModals.openPlanetModal(nearbyPlanet);
      }
    } else {
      if (time < this.scanReminderUntil) {
        const stage = this.stages[this.currentStageIndex];
        const waypoint = this.getCurrentWaypoint(stage);
        const requiredPlanet = waypoint && waypoint.planetId
          ? this.planetZones.find((zone) => zone.data.id === waypoint.planetId)
          : null;
        const requiredName = requiredPlanet ? requiredPlanet.data.name : 'τον πλανήτη';
        this.promptText.setPosition(this.ship.x, this.ship.y - 52);
        this.promptText.setText(`Σάρωσε ${requiredName} πριν συνεχίσεις`);
        this.promptText.setVisible(true);
      } else {
        this.promptText.setVisible(false);
      }
    }

    this.fogAndMap.updateMiniRadar();
    this.syncPadButtons(pad);
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-container',
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: '#03060d',
  physics: {
    default: 'arcade',
    arcade: { debug: false }
  },
  input: {
    gamepad: true
  },
  scene: MainScene
});