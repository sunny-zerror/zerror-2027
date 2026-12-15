import {
  Mesh,
  NoToneMapping,
  OrthographicCamera,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { gsap } from "@/lib/gsap";
import { ICE_CUT, SECTION_CUT } from "@/lib/ice-cut";
import { createIceCut, glslIceCut } from "@/lib/webgl/ice-cut";
import { createFullscreenTriangle, passVertexShader } from "@/lib/webgl/pass";
import { createUniverse } from "@/lib/webgl/planet/universe";

/**
 * The Home hero's sky alone (planet/universe.js, no Milky Way): a pure black night of twinkling
 * stars wheeling slowly, now and then a shooting star — a section's backdrop (About's team, the user
 * 2026-12-14). Drawn only while its host is on screen; with reduced motion, a still. `PIXELS` caps
 * the drawing buffer's pixel ratio
 */
const PIXELS = 1.5;

/** The stars' brightness against the hero's (planet/universe.js starfield.brightness) */
const STARS_GAIN = 1.6;

/** Where it looks: a little up from level, as the hero's camera does over its land */
const VIEW = { fov: 31, look: new Vector3(0, 0.18, -1) };

class StarSky {
  constructor(host) {
    this.host = host;
    this.small = host.clientWidth < 768;
    this.time = 0;
    this.visible = false;
    this.still = false;
    this.redraw = true;

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "low-power" });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    this.renderer.setClearColor(0x000000, 1);
    host.append(canvas);

    this.camera = new PerspectiveCamera(VIEW.fov, 1, 0.1, 10);
    this.camera.lookAt(VIEW.look);
    // Brighter than the hero's own: no bloom here to lift them
    this.universe = createUniverse({ small: this.small, milkyWay: false, starfield: { brightness: STARS_GAIN } });
    this.createCut();
    this.resize();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.redraw = true;
    });
    this.intersectionObserver.observe(host);

    this.tick = this.tick.bind(this);
    this.motion = gsap.matchMedia();
    this.motion.add(
      { animate: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
      ({ conditions }) => {
        this.still = conditions.reduce;
        this.redraw = true;
        gsap.ticker.add(this.tick);
        return () => gsap.ticker.remove(this.tick);
      },
    );
  }

  /**
   * Its side of the ice cut, coming in (src/lib/webgl/ice-cut.js, as planet/post.js's): the sky drawn
   * aside, then onto the canvas only below the crack — sampled lower where its blocks haven't jolted
   * yet, smeared ahead of the crack, the clone's second scene — clear above it, for what's behind the
   * page to show there (as the Home hero's see-through cut): the section above leaving into it
   */
  createCut() {
    this.iceCut = createIceCut(this.renderer, SECTION_CUT);
    this.iceCut.set(0, { second: true });
    this.target = new WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.cutScene = new Scene();
    this.cutCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.cutMaterial = new ShaderMaterial({
      uniforms: {
        ...this.iceCut.uniforms,
        tSky: { value: this.target.texture },
        uIceScreen: { value: new Vector2(1, 0) },
      },
      vertexShader: passVertexShader,
      fragmentShader: /* glsl */ `
        uniform sampler2D tSky;
        uniform vec2 uIceScreen;
        varying vec2 vUv;
        ${glslIceCut}

        void main() {
          vec2 screen = vec2(vUv.x, vUv.y * uIceScreen.x + uIceScreen.y);
          vec3 ice = iceCut(screen);
          float shown = ice.x;
          if (shown <= 0.0) {
            gl_FragColor = vec4(0.0);
            return;
          }
          vec4 noise = iceNoise();
          vec2 jolt = vec2(0.0, ${ICE_CUT.shift.toFixed(4)} * (1.0 - ice.z) / uIceScreen.x);
          vec4 color = iceSmear(tSky, vUv + jolt, iceDistortion(screen), (1.0 - ice.y) * noise.g);
          gl_FragColor = vec4(color.rgb * shown, shown);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.cutScene.add(new Mesh(createFullscreenTriangle(), this.cutMaterial));
  }

  /**
   * The cut `progress` (0–1) on its way, the canvas's top `top` screens down the screen — kept where
   * the page has it, so the crack stays put on the screen
   */
  setCut(progress, top) {
    this.iceCut.set(progress);
    this.cutTop = top;
    this.redraw = true;
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.host;
    if (!width || !height) return;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, PIXELS);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    const { width: w, height: h } = this.renderer.domElement;
    this.target.setSize(w, h);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.iceCut.set(this.iceCut.progress, { aspect: width / window.innerHeight, tall: height / window.innerHeight });
    this.redraw = true;
  }

  tick(_time, deltaTime) {
    if (!this.visible) return;
    const cutting = this.iceCut.active;
    if (this.still && !this.redraw && !cutting) return;
    if (!this.still) this.time += Math.min(deltaTime, 100) / 1000;
    this.redraw = false;
    const { width, height } = this.renderer.domElement;
    this.universe.update({
      camera: this.camera,
      time: this.time,
      pixelRatio: this.pixelRatio,
      width,
      height,
      opacity: 1,
    });
    if (!cutting) {
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.universe.scene, this.universe.camera);
      return;
    }
    this.iceCut.jitter();
    this.renderer.setRenderTarget(this.target);
    this.renderer.clear();
    this.renderer.render(this.universe.scene, this.universe.camera);
    const { tall } = this.iceCut;
    this.cutMaterial.uniforms.uIceScreen.value.set(tall, 1 - (this.cutTop ?? 0) - tall);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.cutScene, this.cutCamera);
  }

  dispose() {
    this.motion.revert();
    gsap.ticker.remove(this.tick);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    this.universe.dispose();
    this.iceCut.dispose();
    this.target.dispose();
    this.cutMaterial.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/** Starts the starry sky in `host` (an element it fills) — null where WebGL can't run */
export function createStarSky(host) {
  try {
    return new StarSky(host);
  } catch (error) {
    console.warn("The starry sky could not start:", error);
    return null;
  }
}
