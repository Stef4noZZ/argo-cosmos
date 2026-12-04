class GalaxyMap {
  constructor(scene) {
    this.scene = scene;
    this.overlay = null;
    this.systemNodes = [];
    this.selectedSystemId = null;
  }

  init() {
    this.overlay = document.getElementById('galaxy-map-overlay');
    this.systemNodes = Array.from(document.querySelectorAll('.galaxy-node[data-system-id]'));

    this.systemNodes.forEach((node) => {
      node.addEventListener('click', () => this.selectSystem(node));
    });

    const enterButton = document.getElementById('enter-solar-system-btn');
    if (enterButton) {
      enterButton.addEventListener('click', () => this.enterSelectedSystem());
    }

    const solarSystemNode = this.systemNodes.find((node) => node.dataset.systemId === 'solar-system');
    if (solarSystemNode) this.selectSystem(solarSystemNode);
    if (this.overlay) this.overlay.classList.add('hidden');
  }

  selectSystem(node) {
    if (!node || node.disabled) return;

    this.selectedSystemId = node.dataset.systemId;
    this.systemNodes.forEach((systemNode) => {
      const selected = systemNode === node;
      systemNode.classList.toggle('selected', selected);
      systemNode.setAttribute('aria-pressed', String(selected));
    });
  }

  enterSelectedSystem() {
    if (this.selectedSystemId !== 'solar-system') return;

    this.hide();
    this.scene.loadStage(0, true);

    const resumeButton = document.getElementById('resume-mission-btn');
    if (resumeButton) resumeButton.focus();
  }

  show() {
    if (!this.overlay) return;

    this.scene.galaxyMapOpen = true;
    this.overlay.classList.remove('hidden');

    const enterButton = document.getElementById('enter-solar-system-btn');
    if (enterButton) enterButton.focus({ preventScroll: true });
  }

  hide() {
    if (!this.overlay) return;

    this.scene.galaxyMapOpen = false;
    this.overlay.classList.add('hidden');
  }
}
