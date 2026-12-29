import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { getPerformanceProfile, type PerformanceProfile } from './performance-tier';

export interface ViewportSize {
  readonly width: number;
  readonly height: number;
  readonly isCompact: boolean;
}

function createStarryNightSkyTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Realistic deep astronomical night sky (dark ink-navy zenith -> muted twilight horizon,
    // low saturation so it feels like a genuine clear night sky rather than flat bright blue)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, '#020409');
    skyGrad.addColorStop(0.28, '#050812');
    skyGrad.addColorStop(0.56, '#090f1d');
    skyGrad.addColorStop(0.78, '#101726');
    skyGrad.addColorStop(1, '#080c15');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle soft Milky Way stardust veil drifting diagonally across the upper night sky
    const nebulaPuffs: readonly [number, number, number, string][] = [
      [0.24, 0.22, 0.34, 'rgba(130, 152, 194, 0.055)'],
      [0.44, 0.32, 0.38, 'rgba(154, 168, 204, 0.048)'],
      [0.64, 0.4, 0.36, 'rgba(142, 150, 186, 0.042)'],
      [0.78, 0.28, 0.32, 'rgba(196, 184, 168, 0.032)'],
      [0.5, 0.62, 0.44, 'rgba(92, 114, 156, 0.05)'],
    ];
    for (const [nx, ny, nr, color] of nebulaPuffs) {
      const puff = ctx.createRadialGradient(
        width * nx,
        height * ny,
        0,
        width * nx,
        height * ny,
        width * nr,
      );
      puff.addColorStop(0, color);
      puff.addColorStop(0.55, color.replace(/0\.\d+\)$/, '0.018)'));
      puff.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = puff;
      ctx.fillRect(0, 0, width, height);
    }

    // Layered realistic distant pinpoint starfield (deterministic pseudo-random astrophotography look)
    const starPalette = ['#ffffff', '#eef4ff', '#d8e6ff', '#fff4df', '#e2dcff'] as const;
    for (let i = 0; i < 620; i += 1) {
      const h1 = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
      const h2 = Math.sin(i * 78.233 + 1.618) * 24634.6345;
      const h3 = Math.sin(i * 45.164 + 9.213) * 19283.4712;
      const rx = h1 - Math.floor(h1);
      const ry = h2 - Math.floor(h2);
      const rm = h3 - Math.floor(h3);

      const sx = rx * width;
      // Denser stars in the upper 82% sky, fading softly near the bottom horizon
      const sy = Math.pow(ry, 0.92) * height * 0.9;
      const horizonFade =
        sy > height * 0.68 ? Math.max(0.15, 1 - (sy - height * 0.68) / (height * 0.25)) : 1;
      const radius = rm > 0.965 ? 1.75 : rm > 0.84 ? 1.15 : 0.55 + rm * 0.5;
      const alpha = (rm > 0.94 ? 0.85 : rm > 0.72 ? 0.52 : 0.24 + rm * 0.28) * horizonFade;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = starPalette[i % starPalette.length] ?? '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Delicate 4-point sparkle cross on a handful of brightest distant stars
      if (rm > 0.978) {
        ctx.globalAlpha = alpha * 0.45;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.7;
        const arm = radius * 3.4;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildNightCrystalEnvironmentScene(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x070b14);

  // Subtle deep night-sky reflection dome so smoked crystal & champagne-silver reflect real dark night
  const domeGeo = new THREE.SphereGeometry(20, 24, 16);
  const domeMat = new THREE.MeshBasicMaterial({
    color: 0x0c1322,
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  // Crisp studio highlight strips for crystal facets & champagne-gold filigree
  const panels: readonly {
    pos: [number, number, number];
    scale: [number, number, number];
    color: number;
    intensity: number;
  }[] = [
    { pos: [0, 9.5, 2.5], scale: [5.2, 0.3, 1.4], color: 0xf7faff, intensity: 4.4 },
    { pos: [-10, 5.2, 4.5], scale: [0.3, 4.6, 1.8], color: 0xdce9ff, intensity: 3.6 },
    { pos: [10, 4.2, 3.5], scale: [0.3, 4.0, 1.6], color: 0xffebd0, intensity: 3.2 },
    { pos: [-5.5, 7.2, -9], scale: [1.4, 1.4, 0.25], color: 0xeaf2ff, intensity: 3.4 },
    { pos: [5.5, 6.8, -9], scale: [1.3, 1.3, 0.25], color: 0xfff8ec, intensity: 3.4 },
    { pos: [0, -7, 1], scale: [7, 0.3, 5], color: 0x5c4228, intensity: 1.4 },
  ];

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  for (const panel of panels) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(panel.color).multiplyScalar(panel.intensity),
    });
    const mesh = new THREE.Mesh(boxGeo, mat);
    mesh.position.set(panel.pos[0], panel.pos[1], panel.pos[2]);
    mesh.scale.set(panel.scale[0], panel.scale[1], panel.scale[2]);
    envScene.add(mesh);
  }

  return envScene;
}

function disposeEnvScene(envScene: THREE.Scene): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      geometries.add(obj.geometry as THREE.BufferGeometry);
      if (Array.isArray(obj.material)) {
        for (const m of obj.material) {
          materials.add(m as THREE.Material);
        }
      } else {
        materials.add(obj.material as THREE.Material);
      }
    }
  });
  for (const g of geometries) {
    g.dispose();
  }
  for (const m of materials) {
    m.dispose();
  }
}

export class WebGLRuntime {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly performanceProfile: PerformanceProfile;
  private readonly container: HTMLElement;
  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envRenderTarget: THREE.WebGLRenderTarget;
  private readonly backgroundTexture: THREE.CanvasTexture;
  private readonly resizeObserver: ResizeObserver | null;
  private readonly onResize: (size: ViewportSize) => void;
  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private contextLost = false;

  constructor(container: HTMLElement, onResize: (size: ViewportSize) => void) {
    this.container = container;
    this.onResize = onResize;

    const initialSize = this.getViewportSize();
    this.performanceProfile = getPerformanceProfile(initialSize.isCompact);

    this.scene = new THREE.Scene();
    this.backgroundTexture = createStarryNightSkyTexture();
    this.scene.background = this.backgroundTexture;
    this.scene.fog = new THREE.FogExp2(0x060a13, 0.015);

    this.renderer = new THREE.WebGLRenderer({
      antialias: this.performanceProfile.tier !== 'low',
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    this.container.appendChild(this.renderer.domElement);

    // Custom midnight-sapphire PMREM reflections (rich blue night contrast + champagne glints)
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
    const envScene = buildNightCrystalEnvironmentScene();
    this.envRenderTarget = this.pmremGenerator.fromScene(envScene, 0.04);
    disposeEnvScene(envScene);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 0.85;

    this.updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.updateSize();
      });
      this.resizeObserver.observe(this.container);
    } else {
      this.resizeObserver = null;
      window.addEventListener('resize', this.handleWindowResize);
    }
  }

  getViewportSize(): ViewportSize {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    return {
      width,
      height,
      isCompact: width < 768 || width < height,
    };
  }

  render(camera: THREE.Camera): void {
    if (this.contextLost) {
      return;
    }

    if (!this.composer) {
      const size = this.getViewportSize();
      const bloomScale = this.performanceProfile.bloomScale;
      this.composer = new EffectComposer(this.renderer);
      this.renderPass = new RenderPass(this.scene, camera);
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(
          Math.max(1, Math.round(size.width * bloomScale)),
          Math.max(1, Math.round(size.height * bloomScale)),
        ),
        0.3,
        0.48,
        0.86,
      );
      const outputPass = new OutputPass();
      this.composer.addPass(this.renderPass);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(outputPass);
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(size.width, size.height);
    } else if (this.renderPass) {
      this.renderPass.camera = camera;
    }

    this.composer.render();
  }

  dispose(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    } else {
      window.removeEventListener('resize', this.handleWindowResize);
    }
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
    );

    this.bloomPass?.dispose();
    this.composer?.dispose();
    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;

    this.scene.environment = null;
    this.scene.background = null;
    this.backgroundTexture.dispose();
    this.envRenderTarget.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  private readonly handleContextLost = (event: Event): void => {
    event.preventDefault();
    this.contextLost = true;
  };

  private readonly handleContextRestored = (): void => {
    this.contextLost = false;
    this.updateSize();
  };

  private readonly handleWindowResize = (): void => {
    this.updateSize();
  };

  private updateSize(): void {
    const size = this.getViewportSize();
    const profile = getPerformanceProfile(size.isCompact);
    const dpr = Math.min(window.devicePixelRatio || 1, profile.maxDpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(size.width, size.height, false);
    if (this.composer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(size.width, size.height);
    }
    this.onResize(size);
  }
}
