class HudAndModals {
  constructor(scene) {
    this.scene = scene;
    this.modalButtons = [];
    this.selectedModalIndex = 0;
    this.lastUiNavTime = 0;
    this.signalCalibration = null;
    this.signalCalibrationActive = false;
  }

  init() {
    this.setupHudButtons();
    this.setupPlanetModal();
  }

  setupHudButtons() {
    const sc = this.scene;
    const toggleMissionBtn = document.getElementById('toggle-mission-btn');
    const closeMissionBtn = document.getElementById('close-mission-btn');
    const resumeMissionBtn = document.getElementById('resume-mission-btn');
    const toggleMapBtn = document.getElementById('toggle-map-btn');
    const toggleControlsBtn = document.getElementById('toggle-controls-btn');
    const controlsEl = document.getElementById('hud-controls');
    const nextStageBtn = document.getElementById('next-stage-btn');
    const replayStageBtn = document.getElementById('replay-stage-btn');
    const returnToGalaxyBtn = document.getElementById('return-to-galaxy-btn');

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
      toggleMapBtn.addEventListener('click', () => sc.fogAndMap.toggleSectorMap());
    }
    if (toggleControlsBtn && controlsEl) {
      toggleControlsBtn.addEventListener('click', () => {
        const expanded = toggleControlsBtn.getAttribute('aria-expanded') === 'true';
        toggleControlsBtn.setAttribute('aria-expanded', String(!expanded));
        controlsEl.classList.toggle('collapsed', expanded);
      });
    }
    if (nextStageBtn) {
      nextStageBtn.addEventListener('click', () => {
        this.closeStageCompleteModal();
        sc.goToNextStage();
      });
    }
    if (replayStageBtn) {
      replayStageBtn.addEventListener('click', () => {
        this.closeStageCompleteModal();
        sc.loadStage(sc.currentStageIndex, true);
      });
    }
    if (returnToGalaxyBtn) {
      returnToGalaxyBtn.addEventListener('click', () => {
        this.closeStageCompleteModal();
        sc.galaxyMap.show();
      });
    }
  }

  setupPlanetModal() {
    const closeBtn = document.getElementById('close-modal-btn');
    const frequencySlider = document.getElementById('scan-frequency');
    const lockButton = document.getElementById('scan-lock-btn');

    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closePlanetModal());
    }
    if (frequencySlider) {
      frequencySlider.addEventListener('input', () => this.updateSignalCalibration());
      frequencySlider.addEventListener('keydown', (event) => {
        if (!this.signalCalibrationActive) return;
        const direction = ['ArrowRight', 'ArrowUp'].includes(event.key)
          ? 1
          : ['ArrowLeft', 'ArrowDown'].includes(event.key)
            ? -1
            : 0;
        if (direction === 0) return;

        event.preventDefault();
        event.stopPropagation();
        this.adjustSignalFrequency(direction);
      });
    }
    if (lockButton) {
      lockButton.addEventListener('click', () => this.completeSignalCalibration());
    }
  }

  toggleMissionModal(forceState) {
    const sc = this.scene;
    const nextState = typeof forceState === 'boolean' ? forceState : !sc.missionModalOpen;
    sc.missionModalOpen = nextState;

    const overlay = document.getElementById('mission-modal-overlay');
    if (overlay) {
      overlay.classList.toggle('hidden', !sc.missionModalOpen);
    }

    if (sc.missionModalOpen && sc.ship) {
      sc.ship.setVelocity(0, 0);
      sc.ship.setAcceleration(0, 0);
      this.updateMissionHud(
        sc.time ? sc.time.now : 0,
        sc.getEffectiveMissionTime ? sc.getEffectiveMissionTime() : 0
      );
    } else if (!sc.missionModalOpen && sc.ship) {
      sc.lastFrameTime = sc.time ? sc.time.now : 0;
      this.updateMissionHud(
        sc.time ? sc.time.now : 0,
        sc.getEffectiveMissionTime ? sc.getEffectiveMissionTime() : 0
      );
    }
  }

  formatMissionTime(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const tenths = Math.floor((Math.max(0, ms) % 1000) / 100);
    const mm = String(mins).padStart(2, '0');
    const ss = String(secs).padStart(2, '0');
    return `${mm}:${ss}.${tenths}`;
  }

  openStageCompleteModal(stage, elapsedMs = 0) {
    const sc = this.scene;
    sc.completeModalOpen = true;
    sc.ship.setVelocity(0, 0);
    sc.ship.setAcceleration(0, 0);

    const overlay = document.getElementById('stage-complete-overlay');
    const titleEl = document.getElementById('complete-title');
    const summaryEl = document.getElementById('complete-summary');
    const timeEl = document.getElementById('complete-time');
    const nextBtn = document.getElementById('next-stage-btn');
    const returnToGalaxyBtn = document.getElementById('return-to-galaxy-btn');
    const isFinalStage = sc.currentStageIndex === sc.stages.length - 1;

    if (titleEl) titleEl.textContent = `Επιτυχία — ${stage.name}`;
    if (summaryEl) {
      const destination =
        stage.routeMode === 'forward' ? stage.pointB.label : 'Σημείο Α';
      const nextStep = isFinalStage
        ? 'Επέστρεψε στον χάρτη ή επανάλαβε το Ηλιακό Σύστημα.'
        : 'Επίλεξε την επόμενη αποστολή ή επανάλαβε την τρέχουσα.';
      summaryEl.textContent = `Προορισμός: ${destination} (Κύτος: ${Math.max(0, sc.hull)}%). ${nextStep}`;
    }
    if (timeEl) {
      timeEl.textContent = `Χρόνος Ολοκλήρωσης: ${this.formatMissionTime(elapsedMs)}`;
    }
    if (nextBtn) {
      const nextStageIndex = sc.currentStageIndex + 1;
      if (nextStageIndex < sc.stages.length) {
        nextBtn.textContent = `Επόμενη Αποστολή (${sc.stages[nextStageIndex].name})`;
      } else {
        nextBtn.textContent = 'Επανάληψη Ηλιακού Συστήματος';
      }
    }
    if (returnToGalaxyBtn) returnToGalaxyBtn.hidden = !isFinalStage;
    if (overlay) {
      overlay.classList.remove('hidden');
    }
  }

  closeStageCompleteModal() {
    const sc = this.scene;
    sc.completeModalOpen = false;
    sc.lastFrameTime = sc.time ? sc.time.now : 0;
    const overlay = document.getElementById('stage-complete-overlay');
    if (overlay) overlay.classList.add('hidden');
  }

  updateMissionHud(time = 0, elapsedMs = 0) {
    const sc = this.scene;
    const stage = sc.stages[sc.currentStageIndex];
    const badgeEl = document.getElementById('stage-badge');
    const objEl = document.getElementById('mission-objective');
    const metaEl = document.getElementById('mission-card-meta');
    const statusEl = document.getElementById('mission-status');
    const sysEl = document.getElementById('systems-status');
    const boostLabelEl = document.getElementById('boost-label');
    const boostFillEl = document.getElementById('boost-bar-fill');

    const activeText =
      sc.missionPhase === 'TO_B'
        ? stage.objective
        : sc.missionPhase === 'TO_A'
          ? stage.returnText
          : stage.completeText;

    const activeTarget = sc.activeMissionTarget || stage.pointB;
    const phaseLabel =
      sc.missionPhase === 'TO_B'
        ? activeTarget.hudLabel
          ? `Πορεία: ${activeTarget.hudLabel}`
          : `Πορεία: Προς ${activeTarget.label}`
        : sc.missionPhase === 'TO_A'
          ? `Πορεία: Επιστροφή στο ${stage.pointA.label}`
          : 'Κατάσταση: Ολοκληρώθηκε';

    const formattedTime = this.formatMissionTime(elapsedMs);

    if (badgeEl) badgeEl.textContent = `${stage.name} • ${stage.difficulty}`;
    if (objEl) objEl.textContent = activeText;

    if (metaEl) {
      metaEl.textContent = `${phaseLabel} • Χρόνος: ${formattedTime} • Κύτος Σκάφους: ${Math.max(0, sc.hull)}%`;
    }
    if (statusEl) {
      statusEl.textContent = `${phaseLabel} • Χρόνος: ${formattedTime} • Σκάφος: ${Math.max(0, sc.hull)}% • ${stage.name}`;
    }

    if (sysEl) {
      const shieldState = sc.shieldActive ? 'Ενεργή' : 'Έτοιμη';
      const boostState =
        time < sc.boostActiveUntil
          ? 'Ενεργό'
          : time < sc.boostCooldownUntil
            ? 'Φόρτιση'
            : 'Έτοιμο';
      const lightState = sc.headlightsOn ? 'Ανοιχτά' : 'Κλειστά';
      sysEl.textContent = `Ασπίδα: ${shieldState} • Λέιζερ: Έτοιμο • Boost: ${boostState} • Φώτα: ${lightState}`;
    }

    if (boostLabelEl && boostFillEl) {
      if (time < sc.boostActiveUntil) {
        boostLabelEl.textContent = 'Boost: Ενεργό';
        boostFillEl.style.width = '100%';
        boostFillEl.className = 'boost-bar-fill active';
      } else if (time < sc.boostCooldownUntil) {
        const remSec = Math.max(0.1, (sc.boostCooldownUntil - time) / 1000).toFixed(1);
        const totalCd = Math.max(1, sc.boostCooldownMs || 5500);
        const elapsed = Math.max(0, totalCd - (sc.boostCooldownUntil - time));
        const pct = Math.min(100, Math.round((elapsed / totalCd) * 100));
        boostLabelEl.textContent = `Boost: Φόρτιση (${remSec}s)`;
        boostFillEl.style.width = `${pct}%`;
        boostFillEl.className = 'boost-bar-fill cooling';
      } else {
        boostLabelEl.textContent = 'Boost: Έτοιμο [C / Square]';
        boostFillEl.style.width = '100%';
        boostFillEl.className = 'boost-bar-fill';
      }
    }
  }

  openPlanetModal(planet) {
    const sc = this.scene;
    sc.modalOpen = true;
    sc.activePlanet = planet;
    sc.ship.setVelocity(0, 0);
    sc.ship.setAcceleration(0, 0);

    const modal = document.getElementById('mission-modal');
    const titleEl = document.getElementById('planet-title');
    const challengeEl = document.getElementById('planet-challenge');
    const choicesEl = document.getElementById('crew-choices');
    const feedbackEl = document.getElementById('mission-feedback');
    const closeBtn = document.getElementById('close-modal-btn');
    const calibrationEl = document.getElementById('scan-calibration');

    titleEl.textContent = `🪐 ${planet.name}`;
    challengeEl.textContent = planet.challenge;
    feedbackEl.textContent = 'Επίλεξε μέλος πληρώματος για ενίσχυση σκάφους & πλοήγησης.';
    choicesEl.hidden = false;
    calibrationEl.hidden = true;
    this.signalCalibration = null;
    this.signalCalibrationActive = false;
    choicesEl.innerHTML = '';
    this.modalButtons = [];

    Object.values(CHARACTERS).forEach((char) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'crew-btn';
      btn.innerHTML = `<span class="avatar">${char.avatar}</span><span class="name">${char.name}</span><span class="role">${char.role}</span>`;
      btn.addEventListener('click', () => {
        const stage = sc.stages[sc.currentStageIndex];
        const needsSignalCalibration =
          stage.signalCalibrationRequired && stage.requiredPlanetId === planet.id;
        const isBestCrew = Array.isArray(planet.bestIds) && planet.bestIds.includes(char.id);
        if (needsSignalCalibration && isBestCrew && !sc.requiredPlanetScanned) {
          this.startSignalCalibration(planet, char, feedbackEl, challengeEl, choicesEl);
          return;
        }
        sc.applyCrewPlanetBonus(planet, char, feedbackEl);
      });
      choicesEl.appendChild(btn);
      this.modalButtons.push(btn);
    });

    this.modalButtons.push(closeBtn);
    this.selectedModalIndex = 0;
    modal.classList.remove('hidden');
    this.highlightModalButton();
  }

  startSignalCalibration(planet, character, feedbackEl, challengeEl, choicesEl) {
    this.signalCalibration = { planet, character, feedbackEl, targetFrequency: 64 };
    this.signalCalibrationActive = true;
    choicesEl.hidden = true;

    const calibrationEl = document.getElementById('scan-calibration');
    const frequencySlider = document.getElementById('scan-frequency');
    const lockButton = document.getElementById('scan-lock-btn');

    calibrationEl.hidden = false;
    challengeEl.textContent = `${character.name} εντόπισε έναν αδύναμο φάρο στην ${planet.name}. Συντόνισε τον δέκτη για να καθαρίσει το σήμα.`;
    feedbackEl.textContent = 'Χρησιμοποίησε το χειριστήριο ή τα βελάκια για να ρυθμίσεις τη συχνότητα.';
    frequencySlider.disabled = false;
    frequencySlider.value = '40';
    lockButton.disabled = true;
    lockButton.textContent = 'Κλείδωσε το σήμα';
    this.modalButtons = [document.getElementById('close-modal-btn')];
    this.selectedModalIndex = 0;
    this.updateSignalCalibration();
    this.highlightModalButton();
    frequencySlider.focus();
  }

  updateSignalCalibration() {
    if (!this.signalCalibrationActive || !this.signalCalibration) return;

    const frequencySlider = document.getElementById('scan-frequency');
    const frequencyValue = document.getElementById('scan-frequency-value');
    const strengthTrack = document.getElementById('scan-strength-track');
    const strengthFill = document.getElementById('scan-strength-fill');
    const scanWave = document.getElementById('scan-wave');
    const scanFeedback = document.getElementById('scan-feedback');
    const lockButton = document.getElementById('scan-lock-btn');
    const frequency = Number(frequencySlider.value);
    const strength = Math.max(0, 100 - Math.abs(frequency - this.signalCalibration.targetFrequency) * 3);

    frequencyValue.textContent = `${frequency} MHz`;
    strengthTrack.setAttribute('aria-valuenow', String(strength));
    strengthFill.style.width = `${strength}%`;
    strengthFill.classList.toggle('signal-locked', strength >= 95);
    scanWave.style.transform = `translateY(-50%) scaleY(${Math.max(0.15, strength / 100)})`;
    lockButton.disabled = strength < 95;

    if (strength >= 95) {
      scanFeedback.textContent = 'Καθαρό σήμα! Κλείδωσέ το για να καταγράψεις τα δεδομένα.';
    } else if (strength >= 70) {
      scanFeedback.textContent = 'Πλησιάζεις — συνέχισε με μικρές ρυθμίσεις.';
    } else if (strength >= 40) {
      scanFeedback.textContent = 'Το σήμα είναι αδύναμο. Δοκίμασε άλλη συχνότητα.';
    } else {
      scanFeedback.textContent = 'Δεν υπάρχει καθαρή λήψη σε αυτή τη συχνότητα.';
    }
  }

  adjustSignalFrequency(direction) {
    const frequencySlider = document.getElementById('scan-frequency');
    frequencySlider.value = String(
      Math.max(20, Math.min(80, Number(frequencySlider.value) + direction))
    );
    this.updateSignalCalibration();
  }

  completeSignalCalibration() {
    if (!this.signalCalibrationActive || !this.signalCalibration) return;

    const frequencySlider = document.getElementById('scan-frequency');
    const strength = Math.max(
      0,
      100 - Math.abs(Number(frequencySlider.value) - this.signalCalibration.targetFrequency) * 3
    );
    if (strength < 95) {
      this.updateSignalCalibration();
      return;
    }

    const { planet, character, feedbackEl } = this.signalCalibration;
    this.signalCalibrationActive = false;
    frequencySlider.disabled = true;
    const lockButton = document.getElementById('scan-lock-btn');
    lockButton.disabled = true;
    lockButton.textContent = 'Το σήμα καταγράφηκε';
    document.getElementById('scan-feedback').textContent = 'Κλείδωμα επιτυχές — τα δεδομένα καταγράφηκαν.';
    this.scene.applyCrewPlanetBonus(planet, character, feedbackEl, true);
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
    const sc = this.scene;
    sc.modalOpen = false;
    sc.activePlanet = null;
    this.signalCalibrationActive = false;
    this.signalCalibration = null;
    if (sc.time) {
      sc.lastFrameTime = sc.time.now;
    }
    this.modalButtons.forEach((btn) => btn.classList.remove('gamepad-selected'));
    document.getElementById('mission-modal').classList.add('hidden');
  }

  handleModalGamepad(time, pad) {
    if (!pad) return;

    const deadzone = 0.45;
    let dx = 0;
    let dy = 0;

    if (Math.abs(pad.leftStick.x) > deadzone) dx = Math.sign(pad.leftStick.x);
    else if (pad.buttons[14] && pad.buttons[14].pressed) dx = -1;
    else if (pad.buttons[15] && pad.buttons[15].pressed) dx = 1;

    if (Math.abs(pad.leftStick.y) > deadzone) dy = Math.sign(pad.leftStick.y);
    else if (pad.buttons[12] && pad.buttons[12].pressed) dy = -1;
    else if (pad.buttons[13] && pad.buttons[13].pressed) dy = 1;

    if (this.signalCalibrationActive) {
      const tuningDirection = dx !== 0 ? dx : -dy;
      if (tuningDirection !== 0 && time - this.lastUiNavTime > 90) {
        this.lastUiNavTime = time;
        this.adjustSignalFrequency(tuningDirection);
      }

      if (this.scene.isPadButtonJustPressed(pad, 0)) {
        this.completeSignalCalibration();
      } else if (this.scene.isPadButtonJustPressed(pad, 1)) {
        this.closePlanetModal();
      }
      return;
    }

    if (this.modalButtons.length === 0) return;

    if ((dx !== 0 || dy !== 0) && time - this.lastUiNavTime > 190) {
      this.lastUiNavTime = time;
      this.moveModalSelection(dx, dy);
    }

    if (this.scene.isPadButtonJustPressed(pad, 0)) {
      const target = this.modalButtons[this.selectedModalIndex];
      if (target) target.click();
    }

    if (this.scene.isPadButtonJustPressed(pad, 1)) {
      this.closePlanetModal();
    }
  }
}