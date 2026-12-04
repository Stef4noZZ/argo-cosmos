class FogAndMap {
  constructor(scene) {
    this.scene = scene;
    this.fogScale = 0.5;
    this.fogW = Math.floor(scene.worldW * this.fogScale);
    this.fogH = Math.floor(scene.worldH * this.fogScale);
    this.fogCanvasTex = null;
    this.fogCtx = null;
    this.fogImage = null;

    this.radarW = 160;
    this.radarH = 120;
    this.radarX = 0;
    this.radarY = 14;
    this.radarGraphics = null;
  }

  init() {
    this.radarX = this.scene.scale.width - this.radarW - 16;
    this.createExplorationFog();
    this.createMiniRadar();
  }

  createExplorationFog() {
    const texKey = 'exploration-fog-canvas';
    if (this.scene.textures.exists(texKey)) {
      this.scene.textures.remove(texKey);
    }

    this.fogCanvasTex = this.scene.textures.createCanvas(texKey, this.fogW, this.fogH);
    this.fogCtx = this.fogCanvasTex.getContext();

    this.fogImage = this.scene.add
      .image(0, 0, texKey)
      .setOrigin(0, 0)
      .setDisplaySize(this.scene.worldW, this.scene.worldH)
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

    this.scene.planetZones.forEach((z) => {
      z.revealed = false;
      z.rewardUsed = false;
    });
  }

  isPositionDiscovered(x, y) {
    if (!this.fogCtx) return false;

    const pixelX = Math.floor(x * this.fogScale);
    const pixelY = Math.floor(y * this.fogScale);
    if (pixelX < 0 || pixelY < 0 || pixelX >= this.fogW || pixelY >= this.fogH) return false;

    return this.fogCtx.getImageData(pixelX, pixelY, 1, 1).data[3] < 120;
  }

  revealFogAt(x, y) {
    if (!this.fogCtx || !this.fogCanvasTex) return;

    const fx = x * this.fogScale;
    const fy = y * this.fogScale;
    const fr = this.scene.revealRadius * this.fogScale;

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

    const reach = this.scene.revealRadius * 0.9;
    this.scene.obstacles.forEach((ob) => {
      if (!ob.sprite || !ob.sprite.active || ob.revealed) return;
      if (Phaser.Math.Distance.Between(x, y, ob.sprite.x, ob.sprite.y) <= reach) {
        ob.revealed = true;
      }
    });

    this.scene.planetZones.forEach((zone) => {
      if (zone.revealed) return;
      if (Phaser.Math.Distance.Between(x, y, zone.x, zone.y) <= reach + zone.radius * 0.5) {
        zone.revealed = true;
      }
    });

    this.syncHiddenEntitiesVisibility();
  }

  syncHiddenEntitiesVisibility() {
    const showAll = this.scene.mapOpen;

    this.scene.obstacles.forEach((ob) => {
      if (!ob.sprite || !ob.sprite.active) return;
      ob.sprite.setVisible(showAll || Boolean(ob.revealed));
    });

    this.scene.planetZones.forEach((zone) => {
      const visible = showAll || Boolean(zone.revealed);
      if (zone.sprite) zone.sprite.setVisible(visible);
      if (zone.halo) zone.halo.setVisible(visible);
      if (zone.label) zone.label.setVisible(visible);
    });
  }

  toggleSectorMap(forceState) {
    const sc = this.scene;
    const nextState = typeof forceState === 'boolean' ? forceState : !sc.mapOpen;
    sc.mapOpen = nextState;

    const overlay = document.getElementById('sector-map-overlay');
    if (overlay) {
      overlay.classList.toggle('hidden', !sc.mapOpen);
    }

    if (sc.mapOpen) {
      if (sc.ship) {
        sc.ship.setVelocity(0, 0);
        sc.ship.setAcceleration(0, 0);
      }
      this.renderSectorMap();
    } else if (sc.time) {
      sc.lastFrameTime = sc.time.now;
    }

    this.syncHiddenEntitiesVisibility();
  }

  getActiveSystemSun(stage) {
    const sc = this.scene;
    if (sc.activeSystem && sc.activeSystem.data && sc.activeSystem.data.sun) {
      return sc.activeSystem.data.sun;
    }
    if (stage && stage.systemData && stage.systemData.sun) {
      return stage.systemData.sun;
    }
    return null;
  }

  renderSectorMap() {
    const canvas = document.getElementById('sector-map-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const sc = this.scene;
    const stage = sc.stages[sc.currentStageIndex];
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

    const sun = this.getActiveSystemSun(stage);
    if (sun) {
      const sunX = (sun.x / sc.worldW) * w;
      const sunY = (sun.y / sc.worldH) * h;
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.13)';
      ctx.lineWidth = 1;
      sc.planetZones.forEach((zone) => {
        const orbitRadius = Phaser.Math.Distance.Between(sun.x, sun.y, zone.x, zone.y);
        ctx.beginPath();
        ctx.ellipse(
          sunX,
          sunY,
          (orbitRadius / sc.worldW) * w,
          (orbitRadius / sc.worldH) * h,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      });
    }

    if (this.fogCanvasTex) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(this.fogCanvasTex.getCanvas(), 0, 0, w, h);
      ctx.restore();
    }

    if (sun) {
      const sunX = (sun.x / sc.worldW) * w;
      const sunY = (sun.y / sc.worldH) * h;
      const glow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 20);
      glow.addColorStop(0, 'rgba(253, 230, 138, 0.95)');
      glow.addColorStop(0.3, 'rgba(251, 191, 36, 0.68)');
      glow.addColorStop(1, 'rgba(217, 119, 6, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('ΗΛΙΟΣ', sunX + 9, sunY - 7);
    }

    sc.planetZones.forEach((zone) => {
      if (!zone.revealed) return;
      const px = (zone.x / sc.worldW) * w;
      const py = (zone.y / sc.worldH) * h;
      ctx.fillStyle = `#${zone.data.color.toString(16).padStart(6, '0')}`;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(zone.data.name, px + 9, py + 4);
    });

    sc.obstacles.forEach((ob) => {
      if (!ob.sprite || !ob.sprite.active || !ob.revealed) return;
      const ox = (ob.sprite.x / sc.worldW) * w;
      const oy = (ob.sprite.y / sc.worldH) * h;
      ctx.fillStyle =
        ob.kind === 'breakable' ? '#f59e0b' : ob.kind === 'moving' ? '#cbd5e1' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(ox, oy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    });

    if (stage) {
      const target = sc.activeMissionTarget || stage.pointB;
      if (sc.missionPhase === 'TO_B' && target) {
        const bx = (target.x / sc.worldW) * w;
        const by = (target.y / sc.worldH) * h;
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(bx, by, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6ee7b7';
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillText(target.label || 'ΣΗΜΑ Β', bx + 9, by + 4);
      } else if (sc.missionPhase === 'TO_A' && stage.pointA) {
        const ax = (stage.pointA.x / sc.worldW) * w;
        const ay = (stage.pointA.y / sc.worldH) * h;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(ax, ay, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillText(stage.pointA.label || 'ΣΗΜΕΙΟ Α', ax + 9, ay + 4);
      }
    }

    const sx = (sc.ship.x / sc.worldW) * w;
    const sy = (sc.ship.y / sc.worldH) * h;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(sc.ship.rotation);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -4.5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-5, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  createMiniRadar() {
    this.radarGraphics = this.scene.add.graphics();
    this.radarGraphics.setScrollFactor(0);
    this.radarGraphics.setDepth(15);

    this.scene.scale.on('resize', (gameSize) => {
      this.radarX = gameSize.width - this.radarW - 16;
    });
  }

  updateMiniRadar() {
    const g = this.radarGraphics;
    const sc = this.scene;
    g.clear();

    g.fillStyle(0x070c18, 0.88);
    g.lineStyle(1.2, 0xd97706, 0.4);
    g.fillRoundedRect(this.radarX, this.radarY, this.radarW, this.radarH, 8);
    g.strokeRoundedRect(this.radarX, this.radarY, this.radarW, this.radarH, 8);

    const stage = sc.stages[sc.currentStageIndex];
    const sysSun = this.getActiveSystemSun(stage);
    if (sysSun) {
      const sxPos = sysSun.x ?? sc.worldW / 2;
      const syPos = sysSun.y ?? sc.worldH / 2;
      const sunX = this.radarX + (sxPos / sc.worldW) * this.radarW;
      const sunY = this.radarY + (syPos / sc.worldH) * this.radarH;
      g.fillStyle(0xfbbf24, 0.75);
      g.fillCircle(sunX, sunY, 4.5);
    }

    if (stage) {
      const target = sc.activeMissionTarget || stage.pointB;
      if (sc.missionPhase === 'TO_B' && target) {
        const bx = this.radarX + (target.x / sc.worldW) * this.radarW;
        const by = this.radarY + (target.y / sc.worldH) * this.radarH;
        g.fillStyle(0x34d399, 1);
        g.fillCircle(bx, by, 3.8);
      } else if (sc.missionPhase === 'TO_A' && stage.pointA) {
        const ax = this.radarX + (stage.pointA.x / sc.worldW) * this.radarW;
        const ay = this.radarY + (stage.pointA.y / sc.worldH) * this.radarH;
        g.fillStyle(0xfbbf24, 1);
        g.fillCircle(ax, ay, 3.5);
      }
    }

    const cam = sc.cameras.main;
    const vx = this.radarX + (cam.scrollX / sc.worldW) * this.radarW;
    const vy = this.radarY + (cam.scrollY / sc.worldH) * this.radarH;
    const vw = (cam.width / sc.worldW) * this.radarW;
    const vh = (cam.height / sc.worldH) * this.radarH;
    g.lineStyle(1, 0x94a3b8, 0.4);
    g.strokeRect(vx, vy, vw, vh);

    sc.planetZones.forEach((zone) => {
      if (!zone.revealed) return;
      const px = this.radarX + (zone.x / sc.worldW) * this.radarW;
      const py = this.radarY + (zone.y / sc.worldH) * this.radarH;
      g.fillStyle(zone.data.color, 0.85);
      g.fillCircle(px, py, 3);
    });

    sc.obstacles.forEach((ob) => {
      if (!ob.sprite || !ob.sprite.active || !ob.revealed) return;
      const ox = this.radarX + (ob.sprite.x / sc.worldW) * this.radarW;
      const oy = this.radarY + (ob.sprite.y / sc.worldH) * this.radarH;
      g.fillStyle(ob.kind === 'breakable' ? 0xf59e0b : 0xcbd5e1, 0.75);
      g.fillCircle(ox, oy, 1.8);
    });

    const sx = this.radarX + (sc.ship.x / sc.worldW) * this.radarW;
    const sy = this.radarY + (sc.ship.y / sc.worldH) * this.radarH;
    g.fillStyle(0xffffff, 1);
    g.fillCircle(sx, sy, 3.2);
  }
}