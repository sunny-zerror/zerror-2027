import { MipmapBlurPass } from "postprocessing";
import { HalfFloatType, Mesh, OrthographicCamera, Scene, ShaderMaterial, Vector2, WebGLRenderTarget } from "three";
import { DRIFT_SPEED, glslNightGradient, nightColours } from "@/lib/webgl/night-gradient";
import { createFullscreenTriangle, passVertexShader } from "@/lib/webgl/pass";

/*
 * The hero's finish, after the designer's renders (AgX, then assets/home/01-hero/options/portal/
 * post_cine.py and assets/shared/zerror_post.py): the scene is drawn in linear light with 4×
 * multisampling over a clear background, glows bloom (the bright parts, blurred down a mip chain
 * — pmndrs' MipmapBlurPass), AgX maps it to the screen, and the sky — or, once the planet has
 * fallen away, the site's drifting night gradient (night-gradient.js, as behind the expertise
 * pages) — shows wherever the
 * scene left it clear. A vignette and a fine, moving grain finish it.
 *
 * About's world adds the night grade every frame of its walk was given (`grade`; the designer's
 * assets/about/planet/ai_edit/grade_frame.py): a touch more exposure in a cool moonlit balance,
 * then a gradient map through the hero palette over it, the brightest white light left alone.
 */

/** Bloom: what glows (brightness above `threshold`, eased in over `knee`), how far it spreads, how strongly */
export const BLOOM = { threshold: 0.95, knee: 0.6, levels: 6, radius: 0.8, intensity: 0.5 };

/** The finish: exposure into AgX, the vignette (post_cine.py: 0.32 at the corners), the grain (0.035 there) */
export const FINISH = { exposure: 1.2, vignette: 0.32, grain: 0.03 };

/** The night grade: exposure (grade_frame.py's EXPO), how much of the gradient map shows (MIX) */
export const GRADE = { exposure: 1.3, mix: 0.55 };

const glslNightGrade = /* glsl */ `
  uniform float uGradeExposure;
  uniform float uGradeMix;

  vec3 fromSRGB(vec3 c) {
    return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
  }

  // The hero palette by brightness, night-950 up to glow-200 (grade_frame.py's stops)
  vec3 paletteAt(float x) {
    vec3 c = vec3(5.0, 5.0, 10.0);
    c = mix(c, vec3(9.0, 9.0, 19.0), clamp(x / 0.08, 0.0, 1.0));
    c = mix(c, vec3(11.0, 13.0, 27.0), clamp((x - 0.08) / 0.1, 0.0, 1.0));
    c = mix(c, vec3(17.0, 19.0, 34.0), clamp((x - 0.18) / 0.12, 0.0, 1.0));
    c = mix(c, vec3(35.0, 38.0, 52.0), clamp((x - 0.3) / 0.15, 0.0, 1.0));
    c = mix(c, vec3(47.0, 55.0, 77.0), clamp((x - 0.45) / 0.15, 0.0, 1.0));
    c = mix(c, vec3(81.0, 87.0, 104.0), clamp((x - 0.6) / 0.14, 0.0, 1.0));
    c = mix(c, vec3(153.0, 183.0, 245.0), clamp((x - 0.74) / 0.12, 0.0, 1.0));
    c = mix(c, vec3(232.0, 238.0, 255.0), clamp((x - 0.86) / 0.14, 0.0, 1.0));
    return c / 255.0;
  }

  // On display values, as the script works on the rendered image
  vec3 nightGrade(vec3 display) {
    const vec3 luma = vec3(0.2126, 0.7152, 0.0722);
    vec3 cool = clamp(toSRGB(fromSRGB(display) * uGradeExposure * vec3(0.8, 0.97, 1.14)), 0.0, 1.0);
    vec3 graded = mix(cool, paletteAt(dot(cool, luma)), uGradeMix);
    float spread = max(display.r, max(display.g, display.b)) - min(display.r, min(display.g, display.b));
    float hot = clamp((dot(display, luma) - 0.82) / 0.12, 0.0, 1.0) * step(spread, 0.1);
    return mix(graded, clamp(display * vec3(0.93, 0.96, 1.0), 0.0, 1.0), hot);
  }
`;

const glslAgX = /* glsl */ `
  // three.js's AgX (tonemapping_pars_fragment), so the bricks read as the designer's AgX renders
  vec3 agxContrast(vec3 x) {
    vec3 x2 = x * x;
    vec3 x4 = x2 * x2;
    return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
  }
  vec3 agx(vec3 color) {
    const mat3 toRec2020 = mat3(vec3(0.6274, 0.0691, 0.0164), vec3(0.3293, 0.9195, 0.0880), vec3(0.0433, 0.0113, 0.8956));
    const mat3 fromRec2020 = mat3(vec3(1.6605, -0.1246, -0.0182), vec3(-0.5876, 1.1329, -0.1006), vec3(-0.0728, -0.0083, 1.1187));
    const mat3 inset = mat3(
      vec3(0.856627153315983, 0.137318972929847, 0.11189821299995),
      vec3(0.0951212405381588, 0.761241990602591, 0.0767994186031903),
      vec3(0.0482516061458583, 0.101439036467562, 0.811302368396859));
    const mat3 outset = mat3(
      vec3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826),
      vec3(-0.11060664309660323, 1.157823702216272, -0.11060664309660294),
      vec3(-0.016493938717834573, -0.016493938717834257, 1.2519364065950405));
    const float minEv = -12.47393;
    const float maxEv = 4.026069;
    color = inset * (toRec2020 * color);
    color = clamp((log2(max(color, 1e-10)) - minEv) / (maxEv - minEv), 0.0, 1.0);
    color = outset * agxContrast(color);
    color = pow(max(vec3(0.0), color), vec3(2.2));
    return clamp(fromRec2020 * color, 0.0, 1.0);
  }
`;

/**
 * `seeThrough` (Home's hero): no night of its own — the scene and the sky come out over a
 * transparent canvas (premultiplied), the sky fading with the planet, so the page's fixed backdrop
 * is the night wherever the scene leaves it clear; it fades in (uFade) out of black rather than
 * out of that backdrop. The canvas needs `alpha: true`.
 */
export function createPost(renderer, { small = false, host, grade = false, seeThrough = false } = {}) {
  const colours = nightColours(host);
  const size = new Vector2();
  const samples = small ? 2 : 4;
  const sceneTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples });
  const skyTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const brightTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  // The night gradient is soft all over: drawn at half the resolution (as ParticleVolume draws it) and stretched
  const nightTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });

  const blur = new MipmapBlurPass();
  blur.renderTarget.texture.type = HalfFloatType;
  blur.initialize(renderer, false, HalfFloatType);
  blur.levels = BLOOM.levels;
  blur.radius = BLOOM.radius;

  const quad = new Mesh(createFullscreenTriangle());
  quad.frustumCulled = false;
  const scene = new Scene().add(quad);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const bright = new ShaderMaterial({
    uniforms: {
      tScene: { value: sceneTarget.texture },
      uThreshold: { value: BLOOM.threshold },
      uKnee: { value: BLOOM.knee },
    },
    vertexShader: passVertexShader,
    fragmentShader: /* glsl */ `
      uniform sampler2D tScene;
      uniform float uThreshold;
      uniform float uKnee;
      varying vec2 vUv;
      void main() {
        vec3 color = texture2D(tScene, vUv).rgb;
        float brightness = max(color.r, max(color.g, color.b));
        gl_FragColor = vec4(color * smoothstep(uThreshold, uThreshold + uKnee, brightness), 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const night = new ShaderMaterial({
    uniforms: {
      uNightLab: { value: colours.night },
      uGlowLab: { value: colours.glow },
      uAspect: { value: 1 },
      uTime: { value: 0 },
    },
    vertexShader: passVertexShader,
    fragmentShader: /* glsl */ `
      uniform vec3 uNightLab;
      uniform vec3 uGlowLab;
      uniform float uAspect;
      uniform float uTime;
      varying vec2 vUv;
      ${glslNightGradient}
      void main() {
        float amount = nightAmount(vUv, uAspect, uTime * ${DRIFT_SPEED.toFixed(2)});
        gl_FragColor = vec4(max(oklabToLinear(mix(uNightLab, uGlowLab, amount)), 0.0), 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const uniforms = {
    tScene: { value: sceneTarget.texture },
    tSky: { value: skyTarget.texture },
    tNight: { value: nightTarget.texture },
    tBloom: { value: blur.texture },
    uBloom: { value: BLOOM.intensity },
    uExposure: { value: FINISH.exposure },
    uWorld: { value: 1 },
    uVignette: { value: FINISH.vignette },
    uGrain: { value: FINISH.grain },
    uTime: { value: 0 },
    uFade: { value: 0 },
    uGradeExposure: { value: GRADE.exposure },
    uGradeMix: { value: GRADE.mix },
  };
  const final = new ShaderMaterial({
    uniforms,
    defines: { ...(grade && { NIGHT_GRADE: "" }), ...(seeThrough && { SEE_THROUGH: "" }) },
    vertexShader: passVertexShader,
    fragmentShader: /* glsl */ `
      uniform sampler2D tScene;
      uniform sampler2D tSky;
      uniform sampler2D tBloom;
      uniform sampler2D tNight;
      uniform float uBloom;
      uniform float uExposure;
      uniform float uWorld;
      uniform float uVignette;
      uniform float uGrain;
      uniform float uTime;
      uniform float uFade;
      varying vec2 vUv;
      ${glslAgX}

      vec3 toSRGB(vec3 c) {
        return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      }
      ${grade ? glslNightGrade : ""}

      float hash(vec2 p) {
        p = fract(p * vec2(443.897, 441.423));
        p += dot(p, p.yx + 19.19);
        return fract((p.x + p.y) * p.x);
      }

      void main() {
        vec4 scene = texture2D(tScene, vUv);
        vec3 color = agx((scene.rgb + texture2D(tBloom, vUv).rgb * uBloom) * uExposure);

        #ifdef SEE_THROUGH
          // Under the scene: the sky while the planet's there — then clear, for the page's backdrop.
          // Covered as far as the scene, the sky or the glow reach
          color += texture2D(tSky, vUv).rgb * uWorld * (1.0 - scene.a);
          float cover = scene.a + uWorld * (1.0 - scene.a);
          float alpha = clamp(max(cover, max(color.r, max(color.g, color.b))), 0.0, 1.0);
        #else
          // Under the scene: the sky, or — the planet gone — the drifting night of the expertise pages
          color += mix(texture2D(tNight, vUv).rgb, texture2D(tSky, vUv).rgb, uWorld) * (1.0 - scene.a);
          float alpha = 1.0;
        #endif

        // Vignette, then into sRGB (of the colour itself, not its share of the cover) with a fine
        // moving grain (less in the highlights), and the fade in
        vec2 r = (vUv - 0.5) * 2.0;
        color *= 1.0 - uVignette * pow(clamp(length(r) / 1.414, 0.0, 1.0), 2.2);
        vec3 display = toSRGB(color / max(alpha, 1e-4));
        #ifdef NIGHT_GRADE
          display = nightGrade(display);
        #endif
        float grain = hash(gl_FragCoord.xy + fract(uTime * 0.37) * 911.0) - 0.5;
        display += grain * uGrain * (1.0 - 0.6 * dot(display, vec3(0.333)));
        #ifdef SEE_THROUGH
          // Fading in out of black: it covers as much of the page's backdrop as it will once in
          gl_FragColor = vec4(display * alpha * uFade, alpha);
        #else
          gl_FragColor = vec4(display * alpha * uFade, alpha * uFade);
        #endif
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  /**
   * Multisampling on or off: on a laptop's GPU a multisampled half-float scene is the dearest part of
   * a frame (Home's hero turns it off while its intro plays, every edge moving and glowing anyway)
   */
  function setMultisample(on) {
    const wanted = on ? samples : 0;
    if (sceneTarget.samples === wanted) return;
    sceneTarget.samples = wanted;
    // Made again, so, the next time it's drawn into
    sceneTarget.dispose();
  }

  /**
   * The passes it draws now, compiled ahead — each as it's drawn: into a linear half-float target, the
   * finish onto the page — side by side where the browser can. Resolves once they're ready to draw
   */
  function compile() {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    const passes = [bright, blur.downsamplingMaterial, blur.upsamplingMaterial];
    if (!seeThrough && uniforms.uWorld.value < 0.999) passes.push(night);
    const ready = passes.map((material) => {
      quad.material = material;
      renderer.setRenderTarget(target);
      return renderer.compileAsync(scene, camera);
    });
    quad.material = final;
    renderer.setRenderTarget(null);
    ready.push(renderer.compileAsync(scene, camera));
    return Promise.all(ready).finally(() => target.dispose());
  }

  function setSize(width, height) {
    size.set(width, height);
    sceneTarget.setSize(width, height);
    skyTarget.setSize(width, height);
    brightTarget.setSize(Math.max(1, Math.round(width / 2)), Math.max(1, Math.round(height / 2)));
    nightTarget.setSize(brightTarget.width, brightTarget.height);
    night.uniforms.uAspect.value = width / Math.max(1, height);
    blur.setSize(brightTarget.width, brightTarget.height);
  }

  /** Draws a frame: `drawSky` and `drawScene` render into the targets they're given */
  function render({ drawSky, drawScene }) {
    renderer.setRenderTarget(skyTarget);
    drawSky();
    renderer.setRenderTarget(sceneTarget);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    drawScene();

    // The night under the sphere, only once the planet has started to fall away
    if (!seeThrough && uniforms.uWorld.value < 0.999) {
      night.uniforms.uTime.value = uniforms.uTime.value;
      quad.material = night;
      renderer.setRenderTarget(nightTarget);
      renderer.render(scene, camera);
    }

    quad.material = bright;
    renderer.setRenderTarget(brightTarget);
    renderer.render(scene, camera);
    blur.render(renderer, brightTarget);

    quad.material = final;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }

  return {
    uniforms,
    compile,
    setSize,
    setMultisample,
    render,
    dispose() {
      sceneTarget.dispose();
      skyTarget.dispose();
      brightTarget.dispose();
      nightTarget.dispose();
      night.dispose();
      blur.dispose();
      bright.dispose();
      final.dispose();
      quad.geometry.dispose();
    },
  };
}
