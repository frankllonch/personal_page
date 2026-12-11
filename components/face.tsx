"use client";

import { useEffect, useRef } from "react";
import { onIntroDone } from "@/lib/intro";

/**
 * The head at the top of the page: a real 3D model, drawn with the forty lines
 * of WebGL below and no library. It turns toward the cursor, turns away as the
 * page scrolls, and sways a little when left alone.
 *
 * The model is built by scripts/build-head.py (see CLAUDE.md): a stack of rings
 * as wide as a front photo's outline and as deep as the side profile in a video
 * of the head turning, with the face's relief from face landmarks on the front.
 * Its skin is the photo where the surface faces front and four video frames on
 * the sides, repainted flat like a game texture. public/head/head.bin holds the
 * mesh, public/head/skin.webp the texture (four panels: front, back, left, right).
 *
 * Nothing is fetched before the intro loader has left. Under
 * prefers-reduced-motion the head is drawn once, facing front, and stays still.
 */
const VERT = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUv;
uniform mat3 uRot; uniform float uAspect;
varying vec3 vN; varying vec2 vUv; varying float vY;
void main() {
  vec3 p = uRot * (aPos - vec3(0.0, 0.0, 0.05));
  vN = uRot * aNor; vUv = aUv; vY = p.y;
  float w = 7.0 - p.z;                               // the camera, seven face-widths away: a long lens, kind to noses
  gl_Position = vec4(p.x * 5.3 / uAspect, (p.y - 0.1) * 5.3, -p.z * 0.2 * w, w);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uTex; uniform float uFloor;
varying vec3 vN; varying vec2 vUv; varying float vY;
void main() {
  vec3 n = normalize(vN);
  float d = max(dot(n, normalize(vec3(0.35, 0.45, 0.82))), 0.0);   // key light, up and to the right
  float rim = pow(1.0 - max(n.z, 0.0), 3.0) * 0.22;
  float fill = max(-n.y, 0.0) * 0.4;                               // light from below, so the ledge under the jaw is not a black line
  vec3 c = texture2D(uTex, vUv).rgb * (0.55 + 0.6 * d + fill) + vec3(0.9, 0.95, 1.0) * rim;
  float a = smoothstep(uFloor, uFloor + 0.34, vY);                 // the bust fades out at the bottom
  gl_FragColor = vec4(c * a, a);
}`;

const MAX_YAW = 1.15; // radians; the sides are real, the back of the head is a guess and stays out of sight
const MAX_PITCH = 0.22;

export default function Face() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let cancelled = false;
    let ready = false;
    let visible = true;
    let raf = 0;
    let count = 0;
    let cursorX = 0; // -1 … 1, where the cursor is from the head
    let cursorY = 0;
    let yaw = 0;
    let pitch = 0;
    let uRot: WebGLUniformLocation | null = null;
    let uAspect: WebGLUniformLocation | null = null;

    const size = () => {
      const k = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(el.clientWidth * k);
      const h = Math.round(el.clientHeight * k);
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
    };

    const draw = () => {
      size();
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform1f(uAspect, cv.width / cv.height);
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
      gl.uniformMatrix3fv(uRot, false, [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]); // Rx(pitch) · Ry(yaw)
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    };

    const tick = (now: number) => {
      raf = 0;
      if (!ready || !visible) return;
      // One full turn of the scroll's share by the time the head has left the screen.
      const scrolled = Math.min(1, Math.max(0, window.scrollY / (el.offsetTop + el.offsetHeight * 0.8)));
      const t = now / 1000;
      const toYaw = Math.max(-1, Math.min(1, (hover ? cursorX : 0) + scrolled * 0.7)) * MAX_YAW + Math.sin(t * 0.6) * 0.035;
      const toPitch = (hover ? cursorY : 0) * MAX_PITCH + Math.sin(t * 0.43 + 1) * 0.02;
      yaw += (toYaw - yaw) * 0.12;
      pitch += (toPitch - pitch) * 0.12;
      draw();
      raf = requestAnimationFrame(tick); // the idle sway never settles, so this runs while the head is on screen
    };
    const wake = () => {
      if (ready && visible && !still && !raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const mx = r.left + r.width / 2;
      const my = r.top + r.height * 0.45;
      // The far edge of the window on either side is a full turn, however much room that side has.
      const dx = e.clientX - mx;
      const room = Math.max(r.width, dx < 0 ? mx : window.innerWidth - mx);
      cursorX = Math.min(1, Math.max(-1, dx / (room * 0.85)));
      cursorY = Math.min(1, Math.max(-1, (e.clientY - my) / (window.innerHeight * 0.6)));
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    io.observe(el);
    const onResize = () => {
      if (ready && still) draw();
    };

    const load = async () => {
      const [buf, img] = await Promise.all([
        fetch("/head/head.bin").then((r) => r.arrayBuffer()),
        new Promise<HTMLImageElement>((ok, no) => {
          const i = new Image();
          i.onload = () => ok(i);
          i.onerror = no;
          i.src = "/head/skin.webp";
        }),
      ]);
      if (cancelled) return;

      // head.bin: vertex count, index count, scale; then int16 xyz, uint16 uv, int8 normal (+1 pad), uint16 indices.
      const dv = new DataView(buf);
      const nv = dv.getUint32(0, true);
      count = dv.getUint32(4, true);
      const scale = dv.getFloat32(8, true);
      const p16 = new Int16Array(buf, 12, nv * 3);
      const uv16 = new Uint16Array(buf, 12 + nv * 6, nv * 2);
      const n8 = new Int8Array(buf, 12 + nv * 10, nv * 4);
      const idx = new Uint16Array(buf, 12 + nv * 14, count);
      const pos = new Float32Array(nv * 3);
      const uv = new Float32Array(nv * 2);
      const nor = new Float32Array(nv * 3);
      let floor = Infinity;
      for (let i = 0; i < nv; i++) {
        for (let k = 0; k < 3; k++) {
          pos[i * 3 + k] = (p16[i * 3 + k] / 32767) * scale;
          nor[i * 3 + k] = n8[i * 4 + k] / 127;
        }
        uv[i * 2] = uv16[i * 2] / 65535;
        uv[i * 2 + 1] = uv16[i * 2 + 1] / 65535;
        floor = Math.min(floor, pos[i * 3 + 1]);
      }

      const shader = (type: number, src: string) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      gl.useProgram(prog);
      const attr = (name: string, data: Float32Array, n: number) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        const at = gl.getAttribLocation(prog, name);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, n, gl.FLOAT, false, 0, 0);
      };
      attr("aPos", pos, 3);
      attr("aNor", nor, 3);
      attr("aUv", uv, 2);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(gl.getUniformLocation(prog, "uFloor"), floor);
      uRot = gl.getUniformLocation(prog, "uRot");
      uAspect = gl.getUniformLocation(prog, "uAspect");

      ready = true;
      draw();
      el.dataset.live = "";
      if (hover && !still) window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("resize", onResize);
      wake();
    };

    const stopWaiting = onIntroDone(() => {
      load().catch(() => {}); // no model, no head: the facts below still stand
    });

    return () => {
      cancelled = true;
      stopWaiting();
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div ref={box} className="face" role="img" aria-label="A 3D model of Frank's head that turns toward the cursor">
      <canvas ref={canvas} />
    </div>
  );
}
