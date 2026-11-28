class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
    this.worldW = 2800;
    this.worldH = 2100;

    // Ακτίνα μόνιμου ανοίγματος ομίχλης εξερεύνησης γύρω από το σκάφος
    this.revealRadius = 250;

    // Πιο αργή βασική ταχύτητα πλεύσης για πιο μετρημένη εξερεύνηση
    this.cruiseMaxSpeed = 85;
    this.boostMaxSpeed = 330;
    this.cruiseAccel = 135;
    this.boostAccel = 520;

    // Πιο αργός ρυθμός βολής λέιζερ (ms ανάμεσα σε βολές)
    this.laserCooldownMs = 460;

    this.lasers = [];
    this.obstacles = [];
    this.planetSprites = [];
    this.planetZones = [];

    this.lastShotTime = 0;
    this.shieldActiveUntil = 0;
    this.boostActiveUntil = 0;
    this.boostCooldownUntil = 0;
    this.invulnUntil = 0;
    this.headlightsOn = false;

    this.hull = 100;
    this.maxHull = 100;

    this.stages = [STAGE_1, STAGE_2, STAGE_3, STAGE_4];
    this.currentStageIndex = 0;
    this.missionPhase = 'TO_B'; // 'TO_B' | 'TO_A' | 'COMPLETED'

    this.missionModalOpen = false;
    this.completeModalOpen = false;
    this.mapOpen = false;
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
    this.createStageVisuals();
    this.createExplorationFog();
    this.loadStage(0, true);
    this.createMiniRadar();
    this.setupControls();
    this.setupHudButtons();
    this.setupModal();

    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    this.cameras.main.startFollow(this.ship, true, 0.055, 0.055);

    this.scale.on('resize', (gameSize) => {
      this.cameras.resize(gameSize.width, gameSize.height);
    });
  }

  createTextures() {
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

    // Δορυφόρος / βράχος σε τροχιά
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

    // Κρυσταλλικός σχηματισμός (σταθερό ενεργειακό/κρυσταλλικό εμπόδιο)
    if (!this.textures.exists('crystal-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x0284c7, 0.16);
      g.fillCircle(28, 28, 24);
      g.fillStyle(0x0ea5e9, 0.85);
      g.fillRect(14, 14, 28, 28);
      g.lineStyle(1.8, 0xbae6fd, 0.8);
      g.strokeRect(14, 14, 28, 28);
      g.fillStyle(0xe0f2fe, 0.5);
      g.fillCircle(28, 28, 5);
      g.generateTexture('crystal-tex', 56, 56);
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

    PLANETS.forEach((p, idx) => {
      const px = Phaser.Math.Clamp(p.x, 320, this.worldW - 320);
      const py = Phaser.Math.Clamp(p.y, 280, this.worldH - 280);

      const halo = this.add.image(px, py, 'nebula-rich');
      halo.setTint(p.color);
      halo.setScale(0.95);
      halo.setAlpha(0.75);

      const texKey = `planet-tex-${p.id}`;
      if (!this.textures.exists(texKey)) {
        const size = 200;
        const c = size / 2;
        const radius = 64;
        const g = this.make.graphics({ x: 0, y: 0, add: false });

        if (idx === 0) {
          g.lineStyle(4, 0x94a3b8, 0.28);
          g.strokeEllipse(c, c, 174, 44);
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
      const label = this.add.text(px, py + 84, p.name, {
        fontSize: '12px',
        color: '#cbd5e1',
        backgroundColor: 'rgba(7,12,24,0.82)',
        padding: { x: 7, y: 3 }
      }).setOrigin(0.5).setDepth(5);

      this.planetSprites.push(planetImg);
      this.planetZones.push({
        data: p,
        x: px,
        y: py,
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
    this.pointALabel = this.add.text(0, 0, '', {
      fontSize: '11px',
      color: '#fcd34d',
      backgroundColor: 'rgba(7,12,24,0.84)',
      padding: { x: 6, y: 2 }
    }).setOrigin(0.5).setDepth(6);

    this.pointBSprite = this.add.image(0, 0, 'target-b-tex').setDepth(5);
    this.pointBLabel = this.add.text(0, 0, '', {
      fontSize: '11px',
      color: '#6ee7b7',
      backgroundColor: 'rgba(7,12,24,0.84)',
      padding: { x: 6, y: 2 }
    }).setOrigin(0.5).setDepth(6);

    this.thrusterParticles = this.add.particles(0, 0, 'spark-tex', {
      speed: { min: 18, max: 65 },
      scale: { start: 0.65, end: 0 },
      alpha: { start: 0.85, end: 0 },
      lifespan: 450,
      tint: [0x38bdf8, 0xfbbf24, 0xfef08a],
      emitting: false
    }).setDepth(7);

    this.burstParticles = this.add.particles(0, 0, 'spark-tex', {
      speed: { min: 40, max: 160 },
      scale: { start: 0.75, end: 0 },
      alpha: { start: 0.9, end: 0 },
      lifespan: 520,
      tint: [0x94a3b8, 0xfbbf24, 0x34d399],
      emitting: false
    }).setDepth(7);

    this.headlight = this.add.image(0, 0, 'headlight-cone').setOrigin(0, 0.5).setDepth(6);
    this.headlight.setVisible(this.headlightsOn);

    this.ship = this.physics.add.image(520, 620, 'argo-ship').setDepth(8);
    this.ship.setDamping(true);
    this.ship.setDrag(0.95);
    this.ship.setMaxVelocity(this.cruiseMaxSpeed);
    this.ship.setCollideWorldBounds(true);

    this.shieldGraphic = this.add.circle(0, 0, 40, 0x38bdf8, 0.22).setDepth(9);
    this.shieldGraphic.setStrokeStyle(2, 0x7dd3fc, 0.92);
    this.shieldGraphic.setVisible(false);

    this.promptText = this.add.text(0, 0, '', {
      fontSize: '12px',
      color: '#fcd34d',
      backgroundColor: 'rgba(7,12,24,0.92)',
      padding: { x: 8, y: 4 }
    }).setOrigin(0.5).setVisible(false).setDepth(13);
  }

  createExplorationFog() {
    this.fogScale = 0.5;
    this.fogW = Math.floor(this.worldW * this.fogScale);
    this.fogH = Math.floor(this.worldH * this.fogScale);

    const texKey = 'exploration-fog-canvas';
    if (this.textures.exists(texKey)) {
      this.textures.remove(texKey);
    }

    this.fogCanvasTex = this.textures.createCanvas(texKey, this.fogW, this.fogH);
    this.fogCtx = this.fogCanvasTex.getContext();

    this.fogImage = this.add.image(0, 0, texKey)
      .setOrigin(0, 0)
      .setDisplaySize(this.worldW, this.worldH)
      .setDepth(10);

    this.resetExplorationFog();
  }

  resetExplorationFog() {
    if (!this.fogCtx || !this.fogCanvasTex) return;

    const ctx = this.fogCtx;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, this.fogW, this.fogH);
    ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
    ctx.fillRect(0, 0, this.fogW, this.fogH);
    this.fogCanvasTex.refresh();

    this.planetZones.forEach((z) => {
      z.revealed = false;
      z.rewardUsed = false;
    });
  }

  revealFogAt(x, y) {
    if (!this.fogCtx || !this.fogCanvasTex) return;

    const fx = x * this.fogScale;
    const fy = y * this.fogScale;
    const fr = this.revealRadius * this.fogScale;

    const ctx = this.fogCtx;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';

    const grad = ctx.createRadialGradient(fx, fy, fr * 0.25, fx, fy, fr);
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.65)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    this.fogCanvasTex.refresh();

    const reach = this.revealRadius * 0.9;
    this.obstacles.forEach((ob) => {
      if (!ob.sprite || !ob.sprite.active || ob.revealed) return;
      if (Phaser.Math.Distance.Between(x, y, ob.sprite.x, ob.sprite.y) <= reach) {
        ob.revealed = true;
      }
    });

    this.planetZones.forEach((zone) => {
      if (zone.revealed) return;
      if (Phaser.Math.Distance.Between(x, y, zone.x, zone.y) <= reach + zone.radius * 0.5) {
        zone.revealed = true;
      }
    });

    this.syncHiddenEntitiesVisibility();
  }

  syncHiddenEntitiesVisibility() {
    const showAll = this.mapOpen;

    this.obstacles.forEach((ob) => {
      if (!ob.sprite || !ob.sprite.active) return;
      ob.sprite.setVisible(showAll || Boolean(ob.revealed));
    });

    this.planetZones.forEach((zone) => {
      const visible = showAll || Boolean(zone.revealed);
      if (zone.sprite) zone.sprite.setVisible(visible);
      if (zone.halo) zone.halo.setVisible(visible);
      if (zone.label) zone.label.setVisible(visible);
    });
  }

  clearObstacles() {
    this.obstacles.forEach((ob) => {
      if (ob.sprite && ob.sprite.active) ob.sprite.destroy();
    });
    this.obstacles = [];
  }

  // Βελτιωμένα εμπόδια Πίστας 1: ζώνη μετεωριτών με τροχιά κατά μήκος της πορείας & δορυφόροι γύρω από πλανήτη
  getStage1Obstacles(stage) {
    const anchorPlanet = this.planetZones[0] || { x: 1120, y: 920 };
    return [
      // Ζώνη μετεωριτών με τροχιά (παλινδρόμηση / παράλληλη ροή)
      { kind: 'breakable', x: 760, y: 740, rx: 45, ry: 22, speed: 0.0009, phase: 0, scale: 1.05 },
      { kind: 'breakable', x: 920, y: 840, rx: 50, ry: 25, speed: 0.00085, phase: 1.2, scale: 1.15 },
      { kind: 'breakable', x: 1160, y: 980, rx: 55, ry: 28, speed: 0.0008, phase: 2.4, scale: 1.0 },
      { kind: 'breakable', x: 1420, y: 1110, rx: 48, ry: 24, speed: 0.0009, phase: 3.6, scale: 1.1 },

      // Δορυφόροι σε κυκλική περιφορά γύρω από τον πρώτο πλανήτη
      {
        kind: 'moving',
        centerX: anchorPlanet.x,
        centerY: anchorPlanet.y,
        x: anchorPlanet.x + 155,
        y: anchorPlanet.y,
        orbitR: 155,
        speed: 0.00065,
        phase: 0,
        scale: 0.85
      },
      {
        kind: 'moving',
        centerX: anchorPlanet.x,
        centerY: anchorPlanet.y,
        x: anchorPlanet.x - 155,
        y: anchorPlanet.y,
        orbitR: 155,
        speed: 0.00065,
        phase: Math.PI,
        scale: 0.85
      },

      // Σταθερός κρυσταλλικός σχηματισμός ως ορόσημο/εμπόδιο κοντά στη διαδρομή προς το Β
      {
        kind: 'crystal',
        x: Math.round((stage.pointA.x + stage.pointB.x) * 0.5) - 90,
        y: Math.round((stage.pointA.y + stage.pointB.y) * 0.5) + 95,
        scale: 1
      }
    ];
  }

  spawnConfiguredObstacles(stage) {
    const list =
      this.currentStageIndex === 0
        ? this.getStage1Obstacles(stage)
        : stage.obstacles || [];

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
    this.closeStageCompleteModal();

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
    this.resetExplorationFog();
    this.revealFogAt(this.ship.x, this.ship.y);
    this.updateMissionHud(this.time.now);

    // Εμφανίζουμε αυτόματα την κάρτα αποστολής κάθε φορά που ξεκινά νέα αποστολή
    this.toggleMissionModal(true);
  }

  setupHudButtons() {
    const toggleMissionBtn = document.getElementById('toggle-mission-btn');
    const closeMissionBtn = document.getElementById('close-mission-btn');
    const resumeMissionBtn = document.getElementById('resume-mission-btn');
    const toggleMapBtn = document.getElementById('toggle-map-btn');
    const nextStageBtn = document.getElementById('next-stage-btn');
    const replayStageBtn = document.getElementById('replay-stage-btn');

    if (toggleMissionBtn) {
      toggleMissionBtn.addEventListener('click', () => this.toggleMissionModal());
    }
    if (closeMissionBtn) {
      closeMissionBtn.addEventListener('click', () => this.toggleMissionModal(false));
    }
    if (resumeMissionBtn) {
      resumeMissionBtn.addEventListener('click', () => this.toggleMissionModal(false));
    }
    if (toggleMapBtn) {
      toggleMapBtn.addEventListener('click', () => this.toggleSectorMap());
    }
    if (nextStageBtn) {
      nextStageBtn.addEventListener('click', () => {
        this.closeStageCompleteModal();
        this.goToNextStage();
      });
    }
    if (replayStageBtn) {
      replayStageBtn.addEventListener('click', () => {
        this.closeStageCompleteModal();
        this.loadStage(this.currentStageIndex, true);
      });
    }
  }

  toggleMissionModal(forceState) {
    const nextState = typeof forceState === 'boolean' ? forceState : !this.missionModalOpen;
    this.missionModalOpen = nextState;

    const overlay = document.getElementById('mission-modal-overlay');
    if (overlay) {
      overlay.classList.toggle('hidden', !this.missionModalOpen);
    }

    if (this.missionModalOpen && this.ship) {
      this.ship.setVelocity(0, 0);
      this.ship.setAcceleration(0, 0);
      this.updateMissionHud(this.time ? this.time.now : 0);
    }
  }

  openStageCompleteModal(stage) {
    this.completeModalOpen = true;
    this.ship.setVelocity(0, 0);
    this.ship.setAcceleration(0, 0);

    const overlay = document.getElementById('stage-complete-overlay');
    const titleEl = document.getElementById('complete-title');
    const summaryEl = document.getElementById('complete-summary');
    const nextBtn = document.getElementById('next-stage-btn');

    if (titleEl) titleEl.textContent = `Επιτυχία — ${stage.name}`;
    if (summaryEl) {
      summaryEl.textContent = `Επιστρέψατε με ασφάλεια στο Σημείο Α (Κύτος: ${Math.max(0, this.hull)}%). Επιλέξτε επόμενη αποστολή ή επανάληψη.`;
    }
    if (nextBtn) {
      const nextStage = this.stages[(this.currentStageIndex + 1) % this.stages.length];
      nextBtn.textContent = `Επόμενη Αποστολή (${nextStage.name})`;
    }
    if (overlay) {
      overlay.classList.remove('hidden');
    }
  }

  closeStageCompleteModal() {
    this.completeModalOpen = false;
    const overlay = document.getElementById('stage-complete-overlay');
    if (overlay) overlay.classList.add('hidden');
  }

  toggleSectorMap(forceState) {
    const nextState = typeof forceState === 'boolean' ? forceState : !this.mapOpen;
    this.mapOpen = nextState;

    const overlay = document.getElementById('sector-map-overlay');
    if (overlay) {
      overlay.classList.toggle('hidden', !this.mapOpen);
    }

    if (this.mapOpen) {
      this.ship.setVelocity(0, 0);
      this.ship.setAcceleration(0, 0);
      this.renderSectorMap();
    }

    this.syncHiddenEntitiesVisibility();
  }

  renderSectorMap() {
    const canvas = document.getElementById('sector-map-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const stage = this.stages[this.currentStageIndex];
    const titleEl = document.getElementById('sector-map-title');
    if (titleEl && stage) titleEl.textContent = `ΧΑΡΤΗΣ — ${stage.name}`;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#040812';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;
    for (let gx = 1; gx < 7; gx++) {
      const x = (gx / 7) * w;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let gy = 1; gy < 6; gy++) {
      const y = (gy / 6) * h;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (this.fogCanvasTex) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.drawImage(this.fogCanvasTex.getCanvas(), 0, 0, w, h);
      ctx.restore();
    }

    this.planetZones.forEach((zone) => {
      const px = (zone.x / this.worldW) * w;
      const py = (zone.y / this.worldH) * h;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(px, py, 6.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(zone.data.name, px + 9, py + 4);
    });

    this.obstacles.forEach((ob) => {
      if (!ob.sprite || !ob.sprite.active) return;
      const ox = (ob.sprite.x / this.worldW) * w;
      const oy = (ob.sprite.y / this.worldH) * h;
      ctx.fillStyle =
        ob.kind === 'breakable' ? '#94a3b8' : ob.kind === 'moving' ? '#cbd5e1' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(ox, oy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    });

    if (stage) {
      const ax = (stage.pointA.x / this.worldW) * w;
      const ay = (stage.pointA.y / this.worldH) * h;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(ax, ay, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText('Α', ax + 9, ay + 4);

      if (this.missionPhase === 'TO_B') {
        const bx = (stage.pointB.x / this.worldW) * w;
        const by = (stage.pointB.y / this.worldH) * h;
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(bx, by, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6ee7b7';
        ctx.fillText('Β', bx + 9, by + 4);
      }
    }

    const sx = (this.ship.x / this.worldW) * w;
    const sy = (this.ship.y / this.worldH) * h;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  updateMissionHud(time = 0) {
    const stage = this.stages[this.currentStageIndex];
    const badgeEl = document.getElementById('stage-badge');
    const objEl = document.getElementById('mission-objective');
    const metaEl = document.getElementById('mission-card-meta');
    const statusEl = document.getElementById('mission-status');
    const sysEl = document.getElementById('systems-status');

    const activeText =
      this.missionPhase === 'TO_B'
        ? stage.objective
        : this.missionPhase === 'TO_A'
          ? stage.returnText
          : stage.completeText;

    if (badgeEl) badgeEl.textContent = `${stage.name} • ${stage.difficulty}`;
    if (objEl) objEl.textContent = activeText;

    const phaseLabel =
      this.missionPhase === 'TO_B'
        ? 'Πορεία: Προς Σήμα Β'
        : this.missionPhase === 'TO_A'
          ? 'Πορεία: Επιστροφή στο Σημείο Α'
          : 'Κατάσταση: Ολοκληρώθηκε';

    if (metaEl) {
      metaEl.textContent = `${phaseLabel} • Κύτος Σκάφους: ${Math.max(0, this.hull)}%`;
    }
    if (statusEl) {
      statusEl.textContent = `${phaseLabel} • Σκάφος: ${Math.max(0, this.hull)}% • ${stage.name}`;
    }
    if (sysEl) {
      const shieldState = time < this.shieldActiveUntil ? 'Ενεργή' : 'Έτοιμη';
      const boostState =
        time < this.boostActiveUntil
          ? 'Ενεργό'
          : time < this.boostCooldownUntil
            ? 'Φόρτιση'
            : 'Έτοιμο';
      const lightState = this.headlightsOn ? 'Ανοιχτά' : 'Κλειστά';
      sysEl.textContent = `Ασπίδα: ${shieldState} • Λέιζερ: Έτοιμο • Boost: ${boostState} • Φώτα: ${lightState}`;
    }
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

    g.fillStyle(0x070c18, 0.88);
    g.lineStyle(1.2, 0xd97706, 0.4);
    g.fillRoundedRect(this.radarX, this.radarY, this.radarW, this.radarH, 8);
    g.strokeRoundedRect(this.radarX, this.radarY, this.radarW, this.radarH, 8);

    const stage = this.stages[this.currentStageIndex];
    if (stage) {
      const ax = this.radarX + (stage.pointA.x / this.worldW) * this.radarW;
      const ay = this.radarY + (stage.pointA.y / this.worldH) * this.radarH;
      g.fillStyle(0xfbbf24, 1);
      g.fillCircle(ax, ay, 3.2);

      if (this.missionPhase === 'TO_B') {
        const bx = this.radarX + (stage.pointB.x / this.worldW) * this.radarW;
        const by = this.radarY + (stage.pointB.y / this.worldH) * this.radarH;
        g.fillStyle(0x34d399, 1);
        g.fillCircle(bx, by, 3.8);
      }
    }

    const cam = this.cameras.main;
    const vx = this.radarX + (cam.scrollX / this.worldW) * this.radarW;
    const vy = this.radarY + (cam.scrollY / this.worldH) * this.radarH;
    const vw = (cam.width / this.worldW) * this.radarW;
    const vh = (cam.height / this.worldH) * this.radarH;
    g.lineStyle(1, 0x94a3b8, 0.4);
    g.strokeRect(vx, vy, vw, vh);

    this.planetZones.forEach((zone) => {
      if (!zone.revealed && !this.mapOpen) return;
      const px = this.radarX + (zone.x / this.worldW) * this.radarW;
      const py = this.radarY + (zone.y / this.worldH) * this.radarH;
      g.fillStyle(zone.data.color, 0.85);
      g.fillCircle(px, py, 3);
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

  setupModal() {
    const closeBtn = document.getElementById('close-modal-btn');
    closeBtn.addEventListener('click', () => this.closePlanetModal());
  }

  applyCrewPlanetBonus(planet, char, feedbackEl) {
    const isBest = planet.bestIds.includes(char.id);
    const zone = this.planetZones.find((z) => z.data && z.data.id === planet.id);

    if (!isBest) {
      feedbackEl.textContent = `• ${char.name}: ${planet.hintText}`;
      return;
    }

    if (zone && !zone.rewardUsed) {
      zone.rewardUsed = true;
      const prevHull = this.hull;
      this.hull = Math.min(this.maxHull, this.hull + 25);
      this.shieldActiveUntil = Math.max(this.shieldActiveUntil, this.time.now + 3000);
      this.boostCooldownUntil = 0;
      const repaired = this.hull - prevHull;
      feedbackEl.textContent = `✓ ${char.name}: ${planet.successText} (Ενίσχυση: +${repaired}% κύτος, Ασπίδα 3s, Boost έτοιμο)`;
      this.updateMissionHud(this.time.now);
    } else {
      feedbackEl.textContent = `✓ ${char.name}: ${planet.successText} (Η ενίσχυση του πλανήτη έχει ήδη ληφθεί).`;
    }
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
    feedbackEl.textContent = 'Επίλεξε μέλος πληρώματος για ενίσχυση σκάφους & πλοήγησης.';
    choicesEl.innerHTML = '';
    this.modalButtons = [];

    Object.values(CHARACTERS).forEach((char) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'crew-btn';
      btn.innerHTML = `<span class="avatar">${char.avatar}</span><span class="name">${char.name}</span><span class="role">${char.role}</span>`;
      btn.addEventListener('click', () => {
        this.applyCrewPlanetBonus(planet, char, feedbackEl);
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
    if (time - this.lastShotTime < this.laserCooldownMs) return;
    this.lastShotTime = time;

    const angle = this.ship.rotation;
    const muzzleX = this.ship.x + Math.cos(angle) * 29;
    const muzzleY = this.ship.y + Math.sin(angle) * 29;

    const bolt = this.add.circle(muzzleX, muzzleY, 4.5, 0xfbbf24, 1);
    this.physics.add.existing(bolt);
    bolt.body.setVelocity(Math.cos(angle) * 620, Math.sin(angle) * 620);

    this.time.delayedCall(950, () => {
      if (bolt && bolt.active) bolt.destroy();
    });

    this.lasers.push(bolt);
  }

  activateShield(time) {
    this.shieldActiveUntil = Math.max(this.shieldActiveUntil, time + 1800);
    this.updateMissionHud(time);
  }

  activateBoost(time) {
    if (time < this.boostCooldownUntil) return;
    this.boostActiveUntil = time + 1800;
    this.boostCooldownUntil = time + 2600;
    this.updateMissionHud(time);
  }

  toggleHeadlights() {
    this.headlightsOn = !this.headlightsOn;
    this.headlight.setVisible(this.headlightsOn);
    this.updateMissionHud(this.time.now);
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

    this.updateMissionHud(time);
  }

  checkMissionProgress(stage) {
    if (this.missionPhase === 'TO_B') {
      const distB = Phaser.Math.Distance.Between(this.ship.x, this.ship.y, stage.pointB.x, stage.pointB.y);
      if (distB <= 62) {
        this.missionPhase = 'TO_A';
        this.pointBSprite.setVisible(false);
        this.pointBLabel.setVisible(false);
        this.burstParticles.emitParticleAt(stage.pointB.x, stage.pointB.y, 24);
        this.updateMissionHud(this.time.now);
      }
    } else if (this.missionPhase === 'TO_A') {
      const distA = Phaser.Math.Distance.Between(this.ship.x, this.ship.y, stage.pointA.x, stage.pointA.y);
      if (distA <= 62) {
        this.missionPhase = 'COMPLETED';
        this.burstParticles.emitParticleAt(stage.pointA.x, stage.pointA.y, 28);
        this.updateMissionHud(this.time.now);
        this.openStageCompleteModal(stage);
      }
    }
  }

  update(time) {
    this.planetSprites.forEach((img, idx) => {
      img.rotation += (idx % 2 === 0 ? 0.0008 : -0.0006);
    });

    this.pointASprite.setScale(1 + Math.sin(time * 0.003) * 0.08);
    if (this.pointBSprite.visible) {
      this.pointBSprite.setScale(1 + Math.cos(time * 0.004) * 0.1);
    }

    this.obstacles.forEach((ob) => {
      if (!ob.sprite || !ob.sprite.active) return;
      if (ob.kind === 'moving' && ob.orbitR > 0) {
        const ang = time * ob.speed + ob.phase;
        ob.sprite.x = ob.centerX + Math.cos(ang) * ob.orbitR;
        ob.sprite.y = ob.centerY + Math.sin(ang) * ob.orbitR;
      } else if (ob.kind === 'breakable' && (ob.rx > 0 || ob.ry > 0)) {
        ob.sprite.x = ob.baseX + Math.cos(time * ob.speed + ob.phase) * ob.rx;
        ob.sprite.y = ob.baseY + Math.sin(time * ob.speed + ob.phase) * ob.ry;
      } else if (ob.kind === 'crystal') {
        ob.sprite.rotation += 0.004;
      }
    });

    const pad = this.input.gamepad && this.input.gamepad.pad1;

    if (this.modalOpen) {
      this.handleModalGamepad(time, pad);
      this.syncPadButtons(pad);
      return;
    }

    if (this.completeModalOpen) {
      if (this.isPadButtonJustPressed(pad, 0) || this.isPadButtonJustPressed(pad, 9)) {
        this.closeStageCompleteModal();
        this.goToNextStage();
      }
      this.syncPadButtons(pad);
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.j)) {
      this.toggleMissionModal();
    }

    if (this.missionModalOpen) {
      if (
        Phaser.Input.Keyboard.JustDown(this.keys.esc) ||
        this.isPadButtonJustPressed(pad, 1) ||
        this.isPadButtonJustPressed(pad, 0)
      ) {
        this.toggleMissionModal(false);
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
      this.toggleSectorMap();
    }

    if (this.mapOpen) {
      this.syncPadButtons(pad);
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.one)) this.loadStage(0, true);
    if (Phaser.Input.Keyboard.JustDown(this.keys.two)) this.loadStage(1, true);
    if (Phaser.Input.Keyboard.JustDown(this.keys.three)) this.loadStage(2, true);
    if (Phaser.Input.Keyboard.JustDown(this.keys.four)) this.loadStage(3, true);

    const nextStageKey = Phaser.Input.Keyboard.JustDown(this.keys.n);
    const nextStagePad = this.isPadButtonJustPressed(pad, 9);
    if (nextStageKey || nextStagePad) {
      this.goToNextStage();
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

    this.revealFogAt(this.ship.x, this.ship.y);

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
      const hitRadius = 24 * ob.sprite.scaleX + (shieldOn ? 16 : 6);
      if (Phaser.Math.Distance.Between(this.ship.x, this.ship.y, ob.sprite.x, ob.sprite.y) < hitRadius) {
        this.handleShipObstacleHit(time, ob, shieldOn);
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