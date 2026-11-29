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
    this.missionPhase = 'TO_B';

    this.missionModalOpen = false;
    this.completeModalOpen = false;
    this.restartModalOpen = false;
    this.mapOpen = false;
    this.activePlanet = null;
    this.modalOpen = false;
    this.prevPadButtons = {};

    this.fogAndMap = new FogAndMap(this);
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
    this.createPlanets();
    this.createStageVisuals();
    this.fogAndMap.init();
    this.hudAndModals.init();
    this.setupRestartModal();
    this.setupControls();
    this.loadStage(0, true);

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
      const size = 760;
      const c = size / 2;
      const g = this.make.graphics({ x: 0, y: 0, add: false });

      for (let r = 360; r >= 110; r -= 18) {
        const t = 1 - (r - 110) / (360 - 110);
        g.fillStyle(0xf59e0b, t * t * 0.055);
        g.fillCircle(c, c, r);
      }

      g.fillStyle(0xfbbf24, 0.72);
      g.fillCircle(c, c, 108);
      g.fillStyle(0xfef08a, 0.55);
      g.fillCircle(c - 12, c - 12, 76);

      g.generateTexture('sun-core-tex', size, size);
      g.destroy();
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
        cloud.setAlpha(0.85);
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
      halo.setScale(0.92);
      halo.setAlpha(0.72);
      halo.setDepth(2);

      const texKey = `planet-tex-${p.id}`;
      if (!this.textures.exists(texKey)) {
        const size = 220;
        const c = size / 2;
        const radius = p.id === 'jupiter' || p.id === 'saturn' ? 68 : 62;
        const g = this.make.graphics({ x: 0, y: 0, add: false });

        if (p.hasRings) {
          g.lineStyle(4, 0xfde68a, 0.36);
          g.strokeEllipse(c, c, 192, 46);
        }

        g.fillStyle(p.color, 0.94);
        g.fillCircle(c, c, radius);

        g.fillStyle(0xffffff, 0.14);
        g.fillEllipse(c - 12, c - 18, 46, 16);
        g.fillEllipse(c + 14, c + 12, 36, 14);

        g.fillStyle(0x03060d, 0.45);
        g.fillCircle(c + 16, c + 14, radius * 0.92);

        g.lineStyle(1.6, 0xe2e8f0, 0.22);
        g.strokeCircle(c, c, radius - 1);

        g.generateTexture(texKey, size, size);
        g.destroy();
      }

      const planetImg = this.add.image(px, py, texKey).setDepth(4);
      const label = this.add
        .text(px, py + 82, p.name, {
          fontSize: '12px',
          color: '#cbd5e1',
          backgroundColor: 'rgba(7,12,24,0.82)',
          padding: { x: 7, y: 3 }
        })
        .setOrigin(0.5)
        .setDepth(5);

      this.planetSprites.push(planetImg);
      this.planetZones.push({
        data: p,
        x: px,
        y: py,
        baseX: px,
        baseY: py,
        microRadius: p.microRadius ?? 12,
        microSpeed: p.microSpeed ?? 0.00018,
        phase: p.phase ?? idx * 0.7,
        radius: 124,
        sprite: planetImg,
        halo,
        label,
        revealed: false,
        rewardUsed: false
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

    this.shieldGraphic = this.add.circle(0, 0, 40, 0x38bdf8, 0.22).setDepth(9);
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

  getSystemObstacles() {
    const sysData = this.activeSystem && this.activeSystem.data ? this.activeSystem.data : null;
    if (!sysData) return [];

    const findPlanet = (id, fallbackX, fallbackY) =>
      this.planetZones.find((z) => z.data && z.data.id === id) || { x: fallbackX, y: fallbackY };

    const moonsCfg = Array.isArray(sysData.moons) ? sysData.moons : [];
    const beltCfg = Array.isArray(sysData.asteroidBelt) ? sysData.asteroidBelt : [];
    const list = [];

    moonsCfg.forEach((m) => {
      const host = findPlanet(m.anchorId, 1120, 920);
      list.push({
        kind: 'moving',
        anchorId: m.anchorId,
        centerX: host.x,
        centerY: host.y,
        x: host.x + Math.cos(m.phase || 0) * (m.orbitR || 110),
        y: host.y + Math.sin(m.phase || 0) * (m.orbitR || 110),
        orbitR: m.orbitR || 110,
        speed: m.speed || 0.00065,
        phase: m.phase || 0,
        scale: m.scale || 0.75
      });
    });

    beltCfg.forEach((a) => {
      list.push({
        kind: 'breakable',
        x: a.x,
        y: a.y,
        rx: a.rx || 30,
        ry: a.ry || 24,
        speed: a.speed || 0.0006,
        phase: a.phase || 0,
        scale: a.scale || 1.0
      });
    });

    return list;
  }

  spawnConfiguredObstacles(stage) {
    const list = stage.useSystemLayout ? this.getSystemObstacles() : stage.obstacles || [];

    list.forEach((cfg) => {
      const tex =
        cfg.kind === 'breakable'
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
        revealed: false
      });
    });
  }

  loadStage(stageIdx, fullHeal = false) {
    this.currentStageIndex = Phaser.Math.Clamp(stageIdx, 0, this.stages.length - 1);
    const stage = this.stages[this.currentStageIndex];

    this.missionPhase = 'TO_B';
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

    this.pointASprite.setPosition(stage.pointA.x, stage.pointA.y);
    this.pointALabel.setPosition(stage.pointA.x, stage.pointA.y + 30);
    this.pointALabel.setText(stage.pointA.label);

    this.pointBSprite.setPosition(stage.pointB.x, stage.pointB.y).setVisible(true);
    this.pointBLabel.setPosition(stage.pointB.x, stage.pointB.y + 32);
    this.pointBLabel.setText(stage.pointB.label);

    this.clearObstacles();
    this.spawnConfiguredObstacles(stage);
    this.fogAndMap.resetExplorationFog();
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
      if (statusEl) statusEl.textContent = `Χειριστήριο: ${pad.id}`;
    });
  }

  applyCrewPlanetBonus(planet, char, feedbackEl) {
    const isBest = Array.isArray(planet.bestIds) && planet.bestIds.includes(char.id);
    const zone = this.planetZones.find((z) => z.data && z.data.id === planet.id);

    if (!isBest) {
      feedbackEl.innerHTML = `<span class="feedback-warn">•</span> ${char.name}: ${planet.hintText}`;
      return;
    }

    if (zone && !zone.rewardUsed) {
      zone.rewardUsed = true;
      const prevHull = this.hull;
      this.hull = Math.min(this.maxHull, this.hull + 25);
      this.boostCooldownUntil = 0;
      this.missionBonusSavedMs += 4000;
      const repaired = this.hull - prevHull;
      feedbackEl.innerHTML = `<span class="feedback-ok">✓</span> ${char.name}: ${planet.successText} (Ενίσχυση: +${repaired}% κύτος, -4s χρόνος, Boost έτοιμο)`;
      this.hudAndModals.updateMissionHud(this.time.now, this.getEffectiveMissionTime());
    } else {
      feedbackEl.innerHTML = `<span class="feedback-ok">✓</span> ${char.name}: ${planet.successText} (Η ενίσχυση του πλανήτη έχει ήδη ληφθεί).`;
    }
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
    const nextIdx = (this.currentStageIndex + 1) % this.stages.length;
    this.loadStage(nextIdx, true);
  }

  handleShipObstacleHit(time, ob, shieldOn) {
    if (shieldOn) {
      this.burstParticles.emitParticleAt(this.ship.x, this.ship.y, 10);
      const angle = Phaser.Math.Angle.Between(ob.sprite.x, ob.sprite.y, this.ship.x, this.ship.y);
      this.ship.setVelocity(Math.cos(angle) * 240, Math.sin(angle) * 240);
      this.invulnUntil = time + 500;
      return;
    }

    if (time < this.invulnUntil) return;
    this.invulnUntil = time + 950;
    const dmg = ob.kind === 'crystal' ? 25 : 20;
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
      const distB = Phaser.Math.Distance.Between(this.ship.x, this.ship.y, stage.pointB.x, stage.pointB.y);
      if (distB <= 62) {
        this.missionPhase = 'TO_A';
        this.pointBSprite.setVisible(false);
        this.pointBLabel.setVisible(false);
        this.burstParticles.emitParticleAt(stage.pointB.x, stage.pointB.y, 24);
        this.hudAndModals.updateMissionHud(this.time.now, this.getEffectiveMissionTime());
      }
    } else if (this.missionPhase === 'TO_A') {
      const distA = Phaser.Math.Distance.Between(this.ship.x, this.ship.y, stage.pointA.x, stage.pointA.y);
      if (distA <= 62) {
        this.missionPhase = 'COMPLETED';
        const finalTime = this.getEffectiveMissionTime();
        this.burstParticles.emitParticleAt(stage.pointA.x, stage.pointA.y, 28);
        this.hudAndModals.updateMissionHud(this.time.now, finalTime);
        this.hudAndModals.openStageCompleteModal(stage, finalTime);
      }
    }
  }

  getEffectiveMissionTime() {
    return Math.max(0, this.missionElapsedMs - this.missionBonusSavedMs);
  }

  update(time) {
    const dt = this.lastFrameTime > 0 ? Math.max(0, time - this.lastFrameTime) : 0;
    this.lastFrameTime = time;

    const flightPaused =
      this.missionPhase === 'COMPLETED' ||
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
      if (zone.label) zone.label.setPosition(zone.x, zone.y + 82);
    });

    this.pointASprite.setScale(1 + Math.sin(time * 0.003) * 0.08);
    if (this.pointBSprite.visible) {
      this.pointBSprite.setScale(1 + Math.cos(time * 0.004) * 0.1);
    }

    this.obstacles.forEach((ob) => {
      if (!ob.sprite || !ob.sprite.active) return;
      if (ob.kind === 'moving' && ob.orbitR > 0) {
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
      } else if (ob.kind === 'breakable' && (ob.rx > 0 || ob.ry > 0)) {
        ob.sprite.x = ob.baseX + Math.cos(time * ob.speed + ob.phase) * ob.rx;
        ob.sprite.y = ob.baseY + Math.sin(time * ob.speed + ob.phase) * ob.ry;
      } else if (ob.kind === 'crystal') {
        ob.sprite.rotation += 0.012;
      }
    });

    const pad = this.input.gamepad && this.input.gamepad.pad1;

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
        if (!ob || !ob.sprite || !ob.sprite.active || ob.kind !== 'breakable') continue;
        if (Phaser.Math.Distance.Between(bolt.x, bolt.y, ob.sprite.x, ob.sprite.y) < 25 * ob.sprite.scaleX) {
          this.burstParticles.emitParticleAt(ob.sprite.x, ob.sprite.y, 16);
          bolt.destroy();
          ob.sprite.destroy();
          this.obstacles.splice(i, 1);
          break;
        }
      }
    }

    for (const ob of this.obstacles) {
      if (!ob || !ob.sprite || !ob.sprite.active) continue;
      const hitRadius = 24 * ob.sprite.scaleX + (this.shieldActive ? 16 : 6);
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

    if (nearbyPlanet) {
      this.promptText.setPosition(this.ship.x, this.ship.y - 52);
      this.promptText.setText(`[Y/Triangle] ή [E] — ${nearbyPlanet.name}`);
      this.promptText.setVisible(true);

      const interactKey = Phaser.Input.Keyboard.JustDown(this.keys.e);
      const interactPad = this.isPadButtonJustPressed(pad, 3);
      if (interactKey || interactPad) {
        this.hudAndModals.openPlanetModal(nearbyPlanet);
      }
    } else {
      this.promptText.setVisible(false);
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