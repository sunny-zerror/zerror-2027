import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import { gsap } from "@/lib/gsap";

/*
 * The lines between the gate's pushed bricks — the IGLOO clone's plexus (its PlexusLines,
 * PlexusPoints and PlexusNumbers), in what it does and its numbers: the five bricks nearest the
 * pointer that it has pushed out are linked, each to up to two others, by fine white lines that
 * grow from one to the next; each wears a small cross that turns as it appears, and a two-digit
 * readout of how far the brick has moved (× 50, in the igloo's units) set off to its outer side.
 * One change at a time: a line grows in over 0.1 s and goes over 0.06 s. `onPoint` hears each brick
 * that joins.
 */

/**
 * The plexus (the clone's numbers): at most `points` bricks, `links` each; a line's `in` and `out`
 * (seconds); a brick joins once pushed past `pushed`, within `reach` of the pointer pulled `focus`
 * towards the camera; the pointer counts as moved past `moved`; the marks sit `lift` out from the
 * brick. Distances are the igloo's, scaled to the gate's bricks by the caller.
 */
const PLEXUS = { points: 5, links: 2, in: 0.1, out: 0.06, pushed: 0.1, reach: 2, focus: 1, moved: 0.05, lift: 0.2 };

/**
 * Their look: the lines' strength; a cross's size and a digit's height (px on a screen `reference`
 * px tall, kept between `digit` bounds), the readout set `side` digit-heights out and `up` above
 */
const LOOK = { line: 0.25, cross: 11, digit: [8, 12], reference: 900, side: 1.75, up: 1 };

/** The digits, drawn once into a strip (0–9) in the site's body face */
function digitStrip() {
  const cell = { width: 56, height: 72 };
  const canvas = document.createElement("canvas");
  canvas.width = cell.width * 10;
  canvas.height = cell.height;
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  const draw = () => {
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#fff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = '600 60px "Noto Sans", ui-monospace, monospace';
    for (let digit = 0; digit < 10; digit++) {
      context.fillText(String(digit), cell.width * (digit + 0.5), cell.height * 0.54);
    }
    texture.needsUpdate = true;
  };
  draw();
  // Once the face is in, drawn again in it
  document.fonts?.load('600 60px "Noto Sans"').then(draw, () => {});
  return { texture, aspect: cell.width / cell.height };
}

export function createPlexus({ onPoint } = {}) {
  // Every brick that has ever joined keeps its own state: how far in it is, its links, its mark
  const closest = [];
  const lastFocus = new Vector3(Infinity, 0, 0);
  const focus = new Vector3();
  const toward = new Vector3();
  const _a = new Vector3();
  const _b = new Vector3();
  let changing = false;

  // The lines
  const lineGeometry = new BufferGeometry();
  lineGeometry.setAttribute("position", new BufferAttribute(new Float32Array(PLEXUS.points * PLEXUS.links * 2 * 3), 3));
  const lines = new LineSegments(
    lineGeometry,
    new LineBasicMaterial({
      color: 0xffffff,
      opacity: LOOK.line,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  lines.frustumCulled = false;
  lines.renderOrder = 999;

  // The crosses, turning as they come
  const crossGeometry = new BufferGeometry();
  crossGeometry.setAttribute("position", new BufferAttribute(new Float32Array(PLEXUS.points * 3), 3));
  crossGeometry.setAttribute("aProgress", new BufferAttribute(new Float32Array(PLEXUS.points), 1));
  const crosses = new Points(
    crossGeometry,
    new ShaderMaterial({
      uniforms: { uSize: { value: 1 } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uSize;
        attribute float aProgress;
        varying float vProgress;
        void main() {
          vProgress = aProgress;
          gl_PointSize = uSize * aProgress;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vProgress;
        void main() {
          if (vProgress < 0.001) discard;
          // A cross, turned from 1.3 rad to upright as it comes
          float angle = mix(1.3, 0.0, vProgress);
          vec2 uv = gl_PointCoord - 0.5;
          uv = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * uv;
          uv *= 2.0;
          float width = fwidth(uv.x) * 0.75;
          float arm = 0.125;
          float shape = 1.0 - smoothstep(arm - width, arm + width, abs(uv.x)) * smoothstep(arm - width, arm + width, abs(uv.y));
          shape *= 1.0 - smoothstep(1.0 - width, 1.0, max(abs(uv.x), abs(uv.y)));
          gl_FragColor = vec4(vec3(1.0), shape * 0.5);
        }
      `,
    }),
  );
  crosses.frustumCulled = false;
  crosses.renderOrder = 1000;

  // The readouts: two digits a brick, billboarded in screen pixels and set off to its outer side
  const strip = digitStrip();
  const quad = new BufferGeometry();
  // Two quads (left digit, right digit), each corner: x, y in digit heights, the side it's on
  const corners = [];
  const sides = [];
  const uvs = [];
  for (const side of [-1, 1]) {
    // The digits close together (the clone draws them 0.4 apart in a mono face; this one's narrower)
    const centre = side * 0.3;
    for (const [x, y] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ]) {
      corners.push(centre + x * strip.aspect, y);
      sides.push(side);
      uvs.push(x + 0.5, y + 0.5);
    }
  }
  quad.setAttribute("position", new BufferAttribute(new Float32Array(corners.length * 1.5), 3));
  quad.setAttribute("aCorner", new BufferAttribute(new Float32Array(corners), 2));
  quad.setAttribute("aSide", new BufferAttribute(new Float32Array(sides), 1));
  quad.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  quad.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  const numberGeometry = new InstancedBufferGeometry();
  for (const name of Object.keys(quad.attributes)) numberGeometry.setAttribute(name, quad.attributes[name]);
  numberGeometry.setIndex(quad.index);
  numberGeometry.setAttribute("aAnchor", new InstancedBufferAttribute(new Float32Array(PLEXUS.points * 3), 3));
  numberGeometry.setAttribute("aProgress", new InstancedBufferAttribute(new Float32Array(PLEXUS.points), 1));
  numberGeometry.setAttribute("aDigits", new InstancedBufferAttribute(new Float32Array(PLEXUS.points * 2), 2));
  numberGeometry.instanceCount = 0;
  const numbers = new Mesh(
    numberGeometry,
    new ShaderMaterial({
      uniforms: {
        tDigits: { value: strip.texture },
        uViewport: { value: new Vector2(1, 1) },
        uDigit: { value: 10 },
        uOffset: { value: new Vector2(LOOK.side, LOOK.up) },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform vec2 uViewport;
        uniform float uDigit;
        uniform vec2 uOffset;
        attribute vec2 aCorner;
        attribute float aSide;
        attribute vec3 aAnchor;
        attribute float aProgress;
        attribute vec2 aDigits;
        varying vec2 vUv;
        varying float vProgress;
        varying float vDigit;
        void main() {
          vUv = uv;
          vProgress = aProgress;
          vDigit = aSide < 0.0 ? aDigits.x : aDigits.y;
          vec4 clip = projectionMatrix * viewMatrix * vec4(aAnchor, 1.0);
          // To the brick's outer side of the screen, and up a little
          float outward = clip.x / clip.w < 0.0 ? -1.0 : 1.0;
          vec2 pixels = (aCorner * aProgress * aProgress + vec2(outward * uOffset.x, uOffset.y)) * uDigit;
          clip.xy += pixels / (uViewport * 0.5) * clip.w;
          gl_Position = clip;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDigits;
        varying vec2 vUv;
        varying float vProgress;
        varying float vDigit;
        void main() {
          float alpha = texture2D(tDigits, vec2((vDigit + vUv.x) / 10.0, vUv.y)).a;
          gl_FragColor = vec4(vec3(1.0), alpha * vProgress);
        }
      `,
    }),
  );
  numbers.frustumCulled = false;
  numbers.renderOrder = 1001;

  /** Drops `brick`'s links, and links any brick left alone to its nearest (the clone's _removeConnections) */
  function unlink(brick) {
    for (const other of brick.plexus.links) other.plexus.links = other.plexus.links.filter((x) => x !== brick);
    brick.plexus.links = [];
    for (const point of closest) point.plexus.links = point.plexus.links.filter((x) => closest.includes(x));
    if (closest.length < 2) return;
    for (const point of closest) {
      if (point.plexus.links.length) continue;
      const nearest = closest
        .filter((other) => other !== point)
        .sort((a, b) => a.now.distanceTo(point.now) - b.now.distanceTo(point.now))[0];
      point.plexus.links.push(nearest);
      nearest.plexus.links.push(point);
      gsap.to(point.plexus, { value: 1, ease: "none", duration: PLEXUS.in, overwrite: true });
    }
  }

  /** Links `brick` to its nearest that have room (the clone's _makeConnections) */
  function link(brick) {
    unlink(brick);
    const others = closest
      .filter((other) => other !== brick)
      .sort((a, b) => a.now.distanceTo(brick.now) - b.now.distanceTo(brick.now));
    for (const other of others) {
      if (brick.plexus.links.length >= PLEXUS.links) break;
      if (other.plexus.links.length < PLEXUS.links && !other.plexus.links.includes(brick)) {
        brick.plexus.links.push(other);
        other.plexus.links.push(brick);
      }
    }
    if (!brick.plexus.links.length && others.length) {
      brick.plexus.links.push(others[0]);
      others[0].plexus.links.push(brick);
    }
  }

  /**
   * Each frame: `bricks` (the gate's: `now` where each is, `rest` where it belongs, `out` the way it
   * leaves the wall, `displacement`), the eased `mouse` on the gate's plane, the `camera`, the
   * drawing buffer's `viewport` (px) and `pixelRatio`, `scale` (the igloo's units to the gate's) and
   * whether the plexus may show (`active`: the gate at rest, the pointer on it)
   */
  function update({ bricks, mouse, camera, viewport, pixelRatio, scale, active }) {
    // The focus: the pointer, pulled towards the camera
    toward.copy(camera.position).sub(mouse).normalize();
    focus.copy(mouse).addScaledVector(toward, PLEXUS.focus * scale);
    const moved = lastFocus.distanceTo(focus) > PLEXUS.moved * scale;
    if (moved) lastFocus.copy(focus);

    for (const brick of bricks) {
      brick.plexus ??= { value: 0, links: [], anchor: new Vector3() };
      brick.plexus.distance = brick.now.distanceTo(focus);
    }
    const candidates = active
      ? bricks
          .slice()
          .sort((a, b) => a.plexus.distance - b.plexus.distance)
          .filter((brick) => brick.displacement > PLEXUS.pushed)
          .slice(0, PLEXUS.points)
          .filter((brick) => brick.plexus.distance < PLEXUS.reach * scale)
      : [];
    closest.sort((a, b) => a.plexus.distance - b.plexus.distance);

    // One brick that's no longer near goes (when the pointer moves, or it has settled back)
    if (!changing) {
      for (let i = closest.length - 1; i >= 0; i--) {
        const brick = closest[i];
        if (candidates.includes(brick) || !(moved || !active || brick.displacement <= PLEXUS.pushed)) continue;
        changing = true;
        gsap.to(brick.plexus, {
          value: 0,
          ease: "none",
          duration: PLEXUS.out,
          overwrite: true,
          onComplete: () => {
            closest.splice(closest.indexOf(brick), 1);
            unlink(brick);
            changing = false;
          },
        });
        break;
      }
    }

    // One new brick comes
    if (!changing && closest.length < PLEXUS.points) {
      const brick = candidates.find((candidate) => !closest.includes(candidate));
      if (brick) {
        changing = true;
        closest.push(brick);
        link(brick);
        gsap.to(brick.plexus, {
          value: 1,
          ease: "none",
          duration: PLEXUS.in,
          overwrite: true,
          onComplete: () => {
            changing = false;
          },
        });
        onPoint?.();
      }
    }

    // Where each mark sits: out from its brick, the way the brick left the wall
    for (const brick of closest) brick.plexus.anchor.copy(brick.now).addScaledVector(brick.out, PLEXUS.lift * scale);

    // The lines, each growing from the brick further in towards the other
    const positions = lineGeometry.attributes.position.array;
    positions.fill(0);
    let n = 0;
    const drawn = new Set();
    for (const brick of closest) {
      for (const other of brick.plexus.links) {
        if (drawn.has(other)) continue;
        const from = brick.plexus.value >= other.plexus.value ? brick : other;
        const to = from === brick ? other : brick;
        _a.copy(from.plexus.anchor);
        _b.copy(from.plexus.anchor).lerp(to.plexus.anchor, to.plexus.value);
        if (n + 6 > positions.length) break;
        positions.set([_a.x, _a.y, _a.z, _b.x, _b.y, _b.z], n);
        n += 6;
      }
      drawn.add(brick);
    }
    lineGeometry.attributes.position.needsUpdate = true;
    lines.visible = n > 0;

    // The crosses and the readouts
    const crossPositions = crossGeometry.attributes.position;
    const crossProgress = crossGeometry.attributes.aProgress;
    const { aAnchor, aProgress, aDigits } = numberGeometry.attributes;
    for (let i = 0; i < PLEXUS.points; i++) {
      const brick = closest[i];
      const anchor = brick ? brick.plexus.anchor : _a.set(0, 0, 0);
      const progress = brick ? brick.plexus.value : 0;
      crossPositions.setXYZ(i, anchor.x, anchor.y, anchor.z);
      crossProgress.setX(i, progress);
      aAnchor.setXYZ(i, anchor.x, anchor.y, anchor.z);
      aProgress.setX(i, progress);
      const moved = brick ? Math.min(99, Math.floor((brick.now.distanceTo(brick.rest) / scale) * 50)) : 0;
      aDigits.setXY(i, Math.floor(moved / 10), moved % 10);
    }
    crossPositions.needsUpdate = crossProgress.needsUpdate = true;
    aAnchor.needsUpdate = aProgress.needsUpdate = aDigits.needsUpdate = true;
    numberGeometry.instanceCount = closest.length;
    crosses.visible = numbers.visible = closest.length > 0;

    // Their size on this screen
    const cssHeight = viewport.y / pixelRatio;
    const size = Math.min(LOOK.digit[1], Math.max(LOOK.digit[0], (LOOK.digit[1] * cssHeight) / LOOK.reference));
    numbers.material.uniforms.uDigit.value = size * pixelRatio;
    numbers.material.uniforms.uViewport.value.copy(viewport);
    crosses.material.uniforms.uSize.value = LOOK.cross * (size / LOOK.digit[1]) * pixelRatio;

    return { active: closest.length > 0 };
  }

  return {
    objects: [lines, crosses, numbers],
    update,
    dispose() {
      for (const brick of closest) gsap.killTweensOf(brick.plexus);
      lineGeometry.dispose();
      lines.material.dispose();
      crossGeometry.dispose();
      crosses.material.dispose();
      quad.dispose();
      numberGeometry.dispose();
      numbers.material.dispose();
      strip.texture.dispose();
    },
  };
}
