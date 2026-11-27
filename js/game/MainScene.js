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
    this.obstacles = []; // { sprite, kind: 'breakable'|'moving'|'crystal', baseX, baseY, phase, speed }
    this.planetSprites = [];
    this.beaconSprites = [];
    this.routeNodes = [];

    this.lastShotTime = 0;
    this.shieldActiveUntil = 0;
    this.boostActiveUntil = 0;
    this.boostCooldownUntil = 0;
    this.invulnUntil = 0;
    this.headlightsOn = false;

    this.hull = 100;
    this.maxHull = 100;

    // Σύστημα Πίστας & Κάρτας Αποστολής (Α -> Β -> Επιστροφή στο Α)
    this.stages = [
      {
        stageNum: 1,
        name: 'Πίστα 1 — Το Ρεύμα των Φάρων',
        objective: 'Πήγαινε στο Σημείο Β (Κυψέλη Καυσίμων) κάνοντας ελιγμούς και γύρνα στο Σημείο Α.',
        pointA: { x: 620, y: 420, label: 'Αφετηρία Α' },
        pointB: { x: 1620, y: 920, label: 'Κυψέλη Β' },
        pickupLabel: 'Κυψέλη Καυσίμων',
        returnText: 'Πήρες την Κυψέλη! Γύρνα πίσω στο Σημείο Α μέσα από τα εμπόδια.',
        completeText: 'Η αποστολή της Πίστας 1 ολοκληρώθηκε! Πάτα [Start] ή [N] για Πίστα 2.',
        breakableCount: 10,
        movingCount: 5,
        crystalCount: 5
      },
      {
        stageNum: 2,
        name: 'Πίστα 2 — Διάσωση στο Βαθύ Νεφέλωμα',
        objective: 'Διάσχισε το πυκνό πέρασμα ως το Σημείο Β (Διασωστική Κάψουλα) και επέστρεψε στο Α.',
        pointA: { x: 620, y: 420, label: 'Αφετηρία Α' },
        pointB: { x: 1960, y: 1380, label: 'Διάσωση Β' },
        pickupLabel: 'Διασωστική Κάψουλα',
        returnText: 'Η κάψουλα επιβιβάστηκε! Φύλαξε την Αργώ και γύρνα στο Σημείο Α.',
        completeText: 'Μπράβο Ιάσονα! Ολοκλήρωσες και την Πίστα 2!',
        breakableCount: 14,
        movingCount: 9,
        crystalCount: 8
      }
    ];

    this.currentStageIndex = 0;
    this.missionPhase = 'TO_B'; // 'TO_B' | 'TO_A' | 'COMPLETED'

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
    this.loadStage(0, true);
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

    // 2. Κώνος προβολέα (RB / L)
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

    // 3. Εύθραυστος αστεροειδής (σπάει με λέιζερ)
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
      g.fillCircle(29, 15, 3.2);
      g.fillCircle(23, 31, 4);
      g.generateTexture('asteroid-tex', 50, 50);
      g.destroy();
    }

    // 4. Κινούμενος βράχος / τροχιακό εμπόδιο
    if (!this.textures.exists('moving-rock-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x7c2d12, 0.95);
      g.fillCircle(24, 24, 20);
      g.lineStyle(2, 0xfb923c, 0.75);
      g.strokeCircle(24, 24, 20);
      g.fillStyle(0xfdba74, 0.25);
      g.fillCircle(17, 16, 7);
      g.fillStyle(0x431407, 0.6);
      g.fillCircle(30, 30, 10);
      g.generateTexture('moving-rock-tex', 48, 48);
      g.destroy();
    }

    // 5. Ενεργειακός κρύσταλλος (δεν σπάει εύκολα — ιδανική χρήση ασπίδας / ελιγμών)
    if (!this.textures.exists('crystal-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x6d28d9, 0.25);
      g.fillCircle(26, 26, 23);
      g.fillStyle(0xa855f7, 0.92);
      g.fillTriangle(26, 5, 43, 26, 9, 26);
      g.fillTriangle(26, 47, 43, 26, 9, 26);
      g.lineStyle(1.8, 0xe9d5ff, 0.85);
      g.strokeTriangle(26, 5, 43, 26, 9, 26);
      g.strokeTriangle(26, 47, 43, 26, 9, 26);
      g.generateTexture('crystal-tex', 52, 52);
      g.destroy();
    }

    // 6. Πλούσια υφή νεφελώματος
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

    // 7. Φάρος / Σημείο Α & Β
    if (!this.textures.exists('route-beacon')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0xfbbf24, 0.2);
      g.fillCircle(24, 24, 21);
      g.lineStyle(1.8, 0xfde68a, 0.85);
      g.strokeCircle(24, 24, 13);
      g.fillStyle(0xf59e0b, 1);
      g.fillTriangle(24, 8, 35, 24, 13, 24);
      g.fillTriangle(24, 40, 35, 24, 13, 24);
      g.fillStyle(0xffffff, 0.95);
      g.fillCircle(24, 24, 4);
      g.generateTexture('route-beacon', 48, 48);
      g.destroy();
    }

    // 8. Στόχος Β (Κυψέλη / Κάψουλα)
    if (!this.textures.exists('target-b-tex')) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x10b981, 0.22);
      g.fillCircle(28, 28, 25);
      g.lineStyle(2, 0x34d399, 0.9);
      g.strokeCircle(28, 28, 16);
      g.fillStyle(0x059669, 1);
      g.fillCircle(28, 28, 10);
      g.fillStyle(0xecfdf5, 0.95);
      g.fillCircle(28, 28, 4.5);
      g.generateTexture('target-b-tex', 56, 56);
      g.destroy();
    }

    // 9. Λαμπερό αστέρι & σωματίδιο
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
      { x: 1450, y: 1360, tints: [0x0f766e, 0x047857, 0x1e40af], scale: 1.75 },
      { x: 2050, y: 1420, tints: [0x4f46e5, 0x7e22ce, 0x0369a1], scale: 1.85 }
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

  createStageVisuals() {
    this.stageGfx = this.add.graphics();
    this.pointASprite = this.add.image(0, 0, 'route-beacon').setDepth(5);
    this.pointALabel = this.add.text(0, 0, '', {
      fontSize: '12px',
      color: '#fde68a',
      backgroundColor: 'rgba(9,15,30,0.82)',
      padding: { x: 7, y: 3 }
    }).setOrigin(0.5).setDepth(6);

    this.pointBSprite = this.add.image(0, 0, 'target-b-tex').setDepth(5);
    this.pointBLabel = this.add.text(0, 0, '', {
      fontSize: '12px',
      color: '#6ee7b7',
      backgroundColor: 'rgba(9,15,30,0.82)',
      padding: { x: 7, y: 3 }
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

    this.ship = this.physics.add.image(620, 420, 'argo-ship').setDepth(8);
    this.ship.setDamping(true);
    this.ship.setDrag(0.95);
    this.ship.setMaxVelocity(this.cruiseMaxSpeed);
    this.ship.setCollideWorldBounds(true);

    this.shieldGraphic = this.add.circle(0, 0, 40, 0x38bdf8, 0.24).setDepth(9);
    this.shieldGraphic.setStrokeStyle(2, 0x7dd3fc, 0.95);
    this.shieldGraphic.setVisible(false);

    this.promptText = this.add.text(0, 0, '', {
      fontSize: '13px',
      color: '#fde68a',
      backgroundColor: 'rgba(9,15,30,0.92)',
      padding: { x: 8, y: 4 }
    }).setOrigin(0.5).setVisible(false).setDepth(12);
  }

  clearObstacles() {
    this.obstacles.forEach((ob) => {
      if (ob.sprite && ob.sprite.active) ob.sprite.destroy();
    });
    this.obstacles = [];
  }

  loadStage(stageIdx, fullHeal = false) {
    this.currentStageIndex = Phaser.Math.Clamp(stageIdx, 0, this.stages.length - 1);
    const stage = this.stages[this.currentStageIndex];

    this.missionPhase = 'TO_B';
    if (fullHeal) this.hull = this.maxHull;

    this.ship.setPosition(stage.pointA.x, stage.pointA.y);
    this.ship.setVelocity(0, 0);
    this.ship.setAcceleration(0, 0);

    this.pointASprite.setPosition(stage.pointA.x, stage.pointA.y);
    this.pointALabel.setPosition(stage.pointA.x, stage.pointA.y + 32);
    this.pointALabel.setText(stage.pointA.label);

    this.pointBSprite.setPosition(stage.pointB.x, stage.pointB.y).setVisible(true);
    this.pointBLabel.setPosition(stage.pointB.x, stage.pointB.y + 34);
    this.pointBLabel.setText(`${stage.pointB.label} (${stage.pickupLabel})`);

    // Καμπύλη διαδρομή Α -> Β με ενδιάμεσο σημείο ελιγμού
    const midX = (stage.pointA.x + stage.pointB.x) * 0.5 + (stage.stageNum === 1 ? -140 : 120);
    const midY = (stage.pointA.y + stage.pointB.y) * 0.5 + (stage.stageNum === 1 ? 120 : -110);
    this.routeNodes = [
      { x: stage.pointA.x, y: stage.pointA.y },
      { x: midX, y: midY },
      { x: stage.pointB.x, y: stage.pointB.y }
    ];

    this.drawStagePath();
    this.clearObstacles();
    this.spawnStageObstacles(stage);
    this.updateMissionHud();
  }

  drawStagePath() {
    const g = this.stageGfx;
    g.clear();

    const curve = new Phaser.Curves.Spline(this.routeNodes);
    const points = curve.getPoints(48);

    // Απαλός φωτεινός διάδρομος διαδρομής
    g.lineStyle(22, 0x38bdf8, 0.055);
    g.strokePoints(points, false);

    // Κεντρικό μονοπάτι πλοήγησης
    g.lineStyle(2, 0xfde68a, 0.35);
    g.strokePoints(points, false);

    // Σημεία καθοδήγησης κατά μήκος της καμπύλης
    for (let i = 3; i < points.length - 3; i += 5) {
      g.fillStyle(0xfef08a, 0.45);
      g.fillCircle(points[i].x, points[i].y, 2.5);
    }
  }

  spawnStageObstacles(stage) {
    const curve = new Phaser.Curves.Spline(this.routeNodes);

    // 1. Εύθραυστοι αστεροειδείς (σπάνε με λέιζερ)
    for (let i = 0; i < stage.breakableCount; i++) {
      const t = Phaser.Math.FloatBetween(0.18, 0.85);
      const pt = curve.getPoint(t);
      const offsetAngle = Phaser.Math.FloatBetween(-Math.PI, Math.PI);
      const offsetDist = Phaser.Math.FloatBetween(0, 140);
      const x = Phaser.Math.Clamp(pt.x + Math.cos(offsetAngle) * offsetDist, 140, this.worldW - 140);
      const y = Phaser.Math.Clamp(pt.y + Math.sin(offsetAngle) * offsetDist, 140, this.worldH - 140);

      if (Phaser.Math.Distance.Between(x, y, stage.pointA.x, stage.pointA.y) < 180) continue;
      if (Phaser.Math.Distance.Between(x, y, stage.pointB.x, stage.pointB.y) < 170) continue;

      const sprite = this.physics.add.image(x, y, 'asteroid-tex').setDepth(6);
      sprite.setScale(Phaser.Math.FloatBetween(0.8, 1.45));
      sprite.setAngularVelocity(Phaser.Math.Between(-20, 20));
      this.obstacles.push({ sprite, kind: 'breakable', baseX: x, baseY: y, phase: 0, speed: 0 });
    }

    // 2. Κινούμενα εμπόδια (ταλαντώνονται κάθετα ή κυκλικά στο πέρασμα)
    for (let i = 0; i < stage.movingCount; i++) {
      const t = (i + 1) / (stage.movingCount + 1);
      const pt = curve.getPoint(t);
      const x = Phaser.Math.Clamp(pt.x + Phaser.Math.Between(-90, 90), 160, this.worldW - 160);
      const y = Phaser.Math.Clamp(pt.y + Phaser.Math.Between(-90, 90), 160, this.worldH - 160);

      if (Phaser.Math.Distance.Between(x, y, stage.pointA.x, stage.pointA.y) < 200) continue;
      if (Phaser.Math.Distance.Between(x, y, stage.pointB.x, stage.pointB.y) < 180) continue;

      const sprite = this.physics.add.image(x, y, 'moving-rock-tex').setDepth(6);
      sprite.setScale(Phaser.Math.FloatBetween(0.85, 1.2));
      this.obstacles.push({
        sprite,
        kind: 'moving',
        baseX: x,
        baseY: y,
        phase: i * 1.15,
        speed: 0.0016 + stage.stageNum * 0.0004
      });
    }

    // 3. Ενεργειακοί κρύσταλλοι (απαιτούν ελιγμό ή ασπίδα)
    for (let i = 0; i < stage.crystalCount; i++) {
      const t = Phaser.Math.FloatBetween(0.25, 0.85);
      const pt = curve.getPoint(t);
      const x = Phaser.Math.Clamp(pt.x + Phaser.Math.Between(-130, 130), 160, this.worldW - 160);
      const y = Phaser.Math.Clamp(pt.y + Phaser.Math.Between(-130, 130), 160, this.worldH - 160);

      if (Phaser.Math.Distance.Between(x, y, stage.pointA.x, stage.pointA.y) < 210) continue;
      if (Phaser.Math.Distance.Between(x, y, stage.pointB.x, stage.pointB.y) < 170) continue;

      const sprite = this.physics.add.image(x, y, 'crystal-tex').setDepth(6);
      sprite.setScale(Phaser.Math.FloatBetween(0.85, 1.25));
      this.obstacles.push({ sprite, kind: 'crystal', baseX: x, baseY: y, phase: i * 0.7, speed: 0.002 });
    }
  }

  updateMissionHud() {
    const stage = this.stages[this.currentStageIndex];
    const badgeEl = document.getElementById('stage-badge');
    const objEl = document.getElementById('mission-objective');
    const statusEl = document.getElementById('mission-status');

    if (badgeEl) badgeEl.textContent = stage.name;
    if (objEl) {
      if (this.missionPhase === 'TO_B') objEl.textContent = `Στόχος: ${stage.objective}`;
      else if (this.missionPhase === 'TO_A') objEl.textContent = `Στόχος: ${stage.returnText}`;
      else objEl.textContent = `Στόχος: ${stage.completeText}`;
    }

    if (statusEl) {
      const phaseLabel =
        this.missionPhase === 'TO_B'
          ? 'Φάση 1/2: Προς Σημείο Β'
          : this.missionPhase === 'TO_A'
            ? 'Φάση 2/2: Επιστροφή στο Σημείο Α'
            : 'Ολοκληρώθηκε!';
      statusEl.textContent = `${phaseLabel} • Ζωή: ${Math.max(0, this.hull)}/${this.maxHull}`;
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

    const stage = this.stages[this.currentStageIndex];
    if (stage) {
      const ax = this.radarX + (stage.pointA.x / this.worldW) * this.radarW;
      const ay = this.radarY + (stage.pointA.y / this.worldH) * this.radarH;
      g.fillStyle(0xfbbf24, 1);
      g.fillCircle(ax, ay, 3.5);

      if (this.missionPhase === 'TO_B') {
        const bx = this.radarX + (stage.pointB.x / this.worldW) * this.radarW;
        const by = this.radarY + (stage.pointB.y / this.worldH) * this.radarH;
        g.fillStyle(0x34d399, 1);
        g.fillCircle(bx, by, 4);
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
      g.fillStyle(zone.data.color, 0.85);
      g.fillCircle(px, py, 3.5);
    });

    const sx = this.radarX + (this.ship.x / this.worldW) * this.radarW;
    const sy = this.radarY + (this.ship.y / this.worldH) * this.radarH;
    g.fillStyle(0xffffff, 1);
    g.fillCircle(sx, sy, 3.4);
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
      l: Phaser.Input.Keyboard.KeyCodes.L,
      n: Phaser.Input.Keyboard.KeyCodes.N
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

  goToNextStage() {
    const nextIdx = (this.currentStageIndex + 1) % this.stages.length;
    this.loadStage(nextIdx, true);
  }

  handleShipObstacleHit(time, ob, shieldOn) {
    if (shieldOn) {
      // Η ασπίδα απορροφά το χτύπημα και δίνει ώθηση απομάκρυνσης
      this.burstParticles.emitParticleAt(this.ship.x, this.ship.y, 10);
      const angle = Phaser.Math.Angle.Between(ob.sprite.x, ob.sprite.y, this.ship.x, this.ship.y);
      this.ship.setVelocity(Math.cos(angle) * 240, Math.sin(angle) * 240);
      this.invulnUntil = time + 500;
      return;
    }

    if (time < this.invulnUntil) return;
    this.invulnUntil = time + 950;
    this.hull = Math.max(0, this.hull - 20);
    this.burstParticles.emitParticleAt(this.ship.x, this.ship.y, 18);
    this.cameras.main.shake(160, 0.008);

    const angle = Phaser.Math.Angle.Between(ob.sprite.x, ob.sprite.y, this.ship.x, this.ship.y);
    this.ship.setVelocity(Math.cos(angle) * 210, Math.sin(angle) * 210);

    // Αν πέσει στο 0 η ζωή, γυρνάει με ασφάλεια στην αρχή της πίστας με ανανεωμένη αντοχή
    if (this.hull <= 0) {
      this.hull = this.maxHull;
      this.loadStage(this.currentStageIndex, true);
    }

    this.updateMissionHud();
  }

  checkMissionProgress(stage) {
    if (this.missionPhase === 'TO_B') {
      const distB = Phaser.Math.Distance.Between(this.ship.x, this.ship.y, stage.pointB.x, stage.pointB.y);
      if (distB <= 62) {
        this.missionPhase = 'TO_A';
        this.pointBSprite.setVisible(false);
        this.pointBLabel.setVisible(false);
        this.burstParticles.emitParticleAt(stage.pointB.x, stage.pointB.y, 24);
        this.updateMissionHud();
      }
    } else if (this.missionPhase === 'TO_A') {
      const distA = Phaser.Math.Distance.Between(this.ship.x, this.ship.y, stage.pointA.x, stage.pointA.y);
      if (distA <= 62) {
        this.missionPhase = 'COMPLETED';
        this.burstParticles.emitParticleAt(stage.pointA.x, stage.pointA.y, 28);
        this.updateMissionHud();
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

    // Κίνηση κινούμενων εμποδίων & παλμός κρυστάλλων
    this.obstacles.forEach((ob) => {
      if (!ob.sprite || !ob.sprite.active) return;
      if (ob.kind === 'moving') {
        ob.sprite.x = ob.baseX + Math.cos(time * ob.speed + ob.phase) * 75;
        ob.sprite.y = ob.baseY + Math.sin(time * ob.speed + ob.phase) * 55;
      } else if (ob.kind === 'crystal') {
        ob.sprite.rotation += 0.012;
      }
    });

    const pad = this.input.gamepad && this.input.gamepad.pad1;

    if (this.modalOpen) {
      this.handleModalGamepad(time, pad);
      this.syncPadButtons(pad);
      return;
    }

    // Επόμενη πίστα με Start (9) ή N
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

    // Λέιζερ πάνω σε εύθραυστα εμπόδια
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

    // Σύγκρουση Αργούς με εμπόδια
    for (const ob of this.obstacles) {
      if (!ob || !ob.sprite || !ob.sprite.active) continue;
      const hitRadius = 24 * ob.sprite.scaleX + (shieldOn ? 16 : 6);
      if (Phaser.Math.Distance.Between(this.ship.x, this.ship.y, ob.sprite.x, ob.sprite.y) < hitRadius) {
        this.handleShipObstacleHit(time, ob, shieldOn);
        break;
      }
    }

    this.checkMissionProgress(this.stages[this.currentStageIndex]);

    // Προσέγγιση σε πλανήτη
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