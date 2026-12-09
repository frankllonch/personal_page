import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';

// ---------------------------------------------------------------------------
// Shared GLSL: the height field. Used by the vertex shader to displace the
// mesh and again by the fragment shader so colour bands stay crisp per pixel
// while the silhouette keeps the coarse, jagged look of the mesh.
// ---------------------------------------------------------------------------
const heightGLSL = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uRidge, uRidgeFreq, uRidgeAngle, uRidgeSpeed;
uniform float uCrate, uCrateFreq, uCrateSpeed;
uniform float uNoise, uNoiseFreq, uNoiseSpeed;
uniform float uWarp, uWarpFreq, uWarpSpeed;
uniform vec2  uFlow;
// pointer / touch interaction (world xz). uPointer.z = how present the pointer is (0..1)
uniform vec3  uPointer;
uniform float uHoverLift, uHoverRadius, uHoverSwirl;
#define MAX_RIPPLES 12
uniform vec4  uRipples[MAX_RIPPLES]; // x, z, start time, strength
uniform float uClock, uRippleAmp, uRippleSpeed, uRippleWave, uRippleDecay;

vec3 mod289(vec3 x){ return x - floor(x * (1.0/289.0)) * 289.0; }
vec2 mod289(vec2 x){ return x - floor(x * (1.0/289.0)) * 289.0; }
vec3 permute(vec3 x){ return mod289(((x*34.0)+1.0)*x); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m; m = m*m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float hoverMask(vec2 p){
  vec2 d = p - uPointer.xy;
  return uPointer.z * exp(-dot(d, d) / (uHoverRadius * uHoverRadius));
}

float ripples(vec2 p){
  float h = 0.0;
  for (int i = 0; i < MAX_RIPPLES; i++) {
    vec4 r = uRipples[i];
    float age = uClock - r.z;
    if (r.w <= 0.0 || age < 0.0) continue;
    float x = length(p - r.xy) - age * uRippleSpeed; // distance behind the expanding front
    float env = exp(-x * x / (uRippleWave * uRippleWave * 2.0)) * exp(-age * uRippleDecay);
    h += r.w * sin(x * 6.2831853 / uRippleWave) * env;
  }
  return h * uRippleAmp;
}

float baseField(vec2 p);
// Returns the field in roughly -1..1 (before amplitude), plus pointer effects.
float field(vec2 p){
  float m = hoverMask(p);
  // swirl: twist the pattern around the pointer
  vec2 d = p - uPointer.xy;
  float a = uHoverSwirl * m;
  vec2 ps = uPointer.xy + mat2(cos(a), sin(a), -sin(a), cos(a)) * d;
  return baseField(ps) + uHoverLift * m + ripples(p);
}

float baseField(vec2 p){
  p += uFlow * uTime;
  float t = uTime;
  // domain warp: bends straight ridges into ribbons
  vec2 w = vec2(
    snoise(p * uWarpFreq + vec2(0.0, t * uWarpSpeed)),
    snoise(p * uWarpFreq + vec2(37.2, -t * uWarpSpeed) + 11.7));
  p += uWarp * w;
  vec2 dir = vec2(cos(uRidgeAngle), sin(uRidgeAngle));
  float ridge = sin(dot(p, dir) * uRidgeFreq + t * uRidgeSpeed);
  float crate = sin(p.x * uCrateFreq + t * uCrateSpeed) * sin(p.y * uCrateFreq - t * uCrateSpeed * 0.7);
  float n = snoise(p * uNoiseFreq + vec2(t * uNoiseSpeed, -t * uNoiseSpeed * 0.6));
  float total = uRidge + uCrate + uNoise;
  return (uRidge * ridge + uCrate * crate + uNoise * n) / max(total, 1e-4);
}
`;

const vertexShader = /* glsl */ `
${heightGLSL}
varying vec2 vPlane;
varying float vViewDist;
void main(){
  vec3 pos = position;
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vPlane = world.xz;
  world.y += field(vPlane) * uAmp;
  vec4 mv = viewMatrix * world;
  vViewDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

const fragmentShader = /* glsl */ `
${heightGLSL}
uniform vec3 uColorHigh, uColorMid, uColorLow, uFogColor;
uniform float uMidPos, uMidWidth, uBands, uBandShift, uPerPixel;
uniform float uHoverColor;
uniform float uShade, uFog, uFogStart, uGrain, uGrainSize, uGrainSpeed, uGrainColor;
uniform vec2 uResolution;
varying vec2 vPlane;
varying float vViewDist;

float hash(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 ramp(float t){
  // low -> mid -> high, with the mid band centred on uMidPos
  float a = smoothstep(uMidPos - uMidWidth, uMidPos, t);
  float b = smoothstep(uMidPos, uMidPos + uMidWidth, t);
  return mix(mix(uColorLow, uColorMid, a), uColorHigh, b);
}

void main(){
  float h = field(vPlane);
  float t = h * 0.5 + 0.5 + uHoverColor * hoverMask(vPlane);
  // optional repeated bands (triangle wave) for contour-line looks
  float tb = t * uBands + uBandShift;
  t = uBands > 1.001 ? abs(fract(tb * 0.5) * 2.0 - 1.0) : clamp(tb, 0.0, 1.0);
  vec3 col = ramp(t);

  // soft directional shading from the analytic-ish normal
  if (uShade > 0.0) {
    float e = 0.02;
    float hx = field(vPlane + vec2(e, 0.0)) - h;
    float hz = field(vPlane + vec2(0.0, e)) - h;
    vec3 n = normalize(vec3(-hx * uAmp / e, 1.0, -hz * uAmp / e));
    float l = dot(n, normalize(vec3(0.4, 0.8, 0.45)));
    col *= mix(1.0, 0.35 + 0.75 * l, uShade);
  }

  float fog = 1.0 - exp(-max(vViewDist - uFogStart, 0.0) * uFog);
  col = mix(col, uFogColor, fog);

  // film grain
  vec2 gp = floor(gl_FragCoord.xy / uGrainSize);
  float ft = floor(uTime * uGrainSpeed * 60.0);
  float g = hash(gp + ft * 17.13) - 0.5;
  vec3 gc = vec3(hash(gp + ft * 7.7 + 3.1), hash(gp + ft * 3.3 + 9.2), hash(gp + ft * 5.9 + 1.4)) - 0.5;
  col += mix(vec3(g), gc, uGrainColor) * uGrain;

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

// ---------------------------------------------------------------------------
// Parameters and presets
// ---------------------------------------------------------------------------
const presets = {
  'Pink / olive / cyan': {
    colorHigh: '#ff1a8c', colorMid: '#8c8a1e', colorLow: '#10c8ff', fogColor: '#10c8ff',
    midPos: 0.5, midWidth: 0.26, bands: 1, bandShift: 0,
    amp: 2.4, ridge: 1, ridgeFreq: 0.75, ridgeAngle: 1.35, ridgeSpeed: 0.35,
    crate: 0.6, crateFreq: 0.55, crateSpeed: 0.15,
    noise: 0.3, noiseFreq: 0.07, noiseSpeed: 0.03,
    warp: 3.5, warpFreq: 0.05, warpSpeed: 0.03,
    flowX: 0, flowZ: 0.25, speed: 1,
    segments: 110, size: 200, shade: 0, fog: 0, fogStart: 20,
    grain: 0.035, grainSize: 1, grainSpeed: 1, grainColor: 0.3,
    fov: 45, camX: 0, camY: 9, camZ: 12, lookY: -3,
  },
  'Pink / blue ribbons': {
    colorHigh: '#ff66b0', colorMid: '#2e9cff', colorLow: '#7a0c1c', fogColor: '#7a0c1c',
    midPos: 0.42, midWidth: 0.4, bands: 1, bandShift: 0,
    amp: 1.0, ridge: 1, ridgeFreq: 1.9, ridgeAngle: 0.25, ridgeSpeed: 0.5,
    crate: 0, crateFreq: 0.3, crateSpeed: 0.15,
    noise: 0.15, noiseFreq: 0.05, noiseSpeed: 0.03,
    warp: 5, warpFreq: 0.05, warpSpeed: 0.03,
    flowX: 0, flowZ: 0.2, speed: 1,
    segments: 320, size: 120, shade: 0.1, fog: 0, fogStart: 20,
    grain: 0.05, grainSize: 1, grainSpeed: 1, grainColor: 0.2,
    fov: 45, camX: 0, camY: 8, camZ: 9, lookY: -3,
  },
  'Magenta haze': {
    colorHigh: '#ff14f0', colorMid: '#ff5fb4', colorLow: '#10d6dc', fogColor: '#10d6dc',
    midPos: 0.5, midWidth: 0.45, bands: 1, bandShift: 0,
    amp: 2.2, ridge: 0.2, ridgeFreq: 0.3, ridgeAngle: 0, ridgeSpeed: 0.3,
    crate: 1, crateFreq: 0.7, crateSpeed: 0.25,
    noise: 0.6, noiseFreq: 0.04, noiseSpeed: 0.08,
    warp: 1.5, warpFreq: 0.08, warpSpeed: 0.05,
    flowX: 0, flowZ: 0.3, speed: 1,
    segments: 240, size: 140, shade: 0, fog: 0.012, fogStart: 25,
    grain: 0.05, grainSize: 1, grainSpeed: 1, grainColor: 0.2,
    fov: 55, camX: 0, camY: 11, camZ: 12, lookY: -3,
  },
  'Purple bumps': {
    colorHigh: '#8c8a14', colorMid: '#8a2cff', colorLow: '#2e8c5a', fogColor: '#6a3fd0',
    midPos: 0.45, midWidth: 0.4, bands: 1, bandShift: 0,
    amp: 1.1, ridge: 0, ridgeFreq: 0.4, ridgeAngle: 0, ridgeSpeed: 0.3,
    crate: 1, crateFreq: 1.3, crateSpeed: 0.3,
    noise: 0.25, noiseFreq: 0.05, noiseSpeed: 0.05,
    warp: 0.6, warpFreq: 0.08, warpSpeed: 0.05,
    flowX: 0, flowZ: 0.3, speed: 1,
    segments: 200, size: 140, shade: 0.25, fog: 0.02, fogStart: 14,
    grain: 0.05, grainSize: 1, grainSpeed: 1, grainColor: 0.2,
    fov: 55, camX: 0, camY: 7, camZ: 11, lookY: -3,
  },
};

const STORE = 'wavy-shader-params-v1';
// Pointer / touch settings live outside the presets, so switching a look keeps them.
const interactionDefaults = {
  interact: true, hoverLift: 0.8, hoverRadius: 5, hoverSwirl: 0.01, hoverColor: 0.15, follow: 0.12,
  clickRipples: true, trail: 0.12, trailSpacing: 3,
  rippleAmp: 0.71, rippleSpeed: 3.1, rippleWave: 4.4, rippleDecay: 2.53,
  touchOrbit: 'Two fingers',
};
const params = { preset: 'Pink / olive / cyan', paused: false, ...structuredClone(presets['Pink / olive / cyan']), ...interactionDefaults };
const fromUrl = new URLSearchParams(location.search);
try {
  const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
  if (saved && !fromUrl.has('fresh')) Object.assign(params, saved);
} catch {}
if (fromUrl.has('preset') && presets[fromUrl.get('preset')]) {
  Object.assign(params, structuredClone(presets[fromUrl.get('preset')]), { preset: fromUrl.get('preset') });
}
// ?p={"amp":3} overrides individual settings, handy for sharing a look as a link
try { if (fromUrl.has('p')) Object.assign(params, JSON.parse(fromUrl.get('p'))); } catch {}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(params.fov, 1, 0.05, 500);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

const U = (v) => ({ value: v });
const uniforms = {
  uTime: U(0), uAmp: U(1),
  uRidge: U(1), uRidgeFreq: U(1), uRidgeAngle: U(0), uRidgeSpeed: U(0),
  uCrate: U(0), uCrateFreq: U(1), uCrateSpeed: U(0),
  uNoise: U(0), uNoiseFreq: U(1), uNoiseSpeed: U(0),
  uWarp: U(0), uWarpFreq: U(1), uWarpSpeed: U(0),
  uFlow: U(new THREE.Vector2()),
  uColorHigh: U(new THREE.Color()), uColorMid: U(new THREE.Color()), uColorLow: U(new THREE.Color()), uFogColor: U(new THREE.Color()),
  uMidPos: U(0.5), uMidWidth: U(0.2), uBands: U(1), uBandShift: U(0), uPerPixel: U(1),
  uShade: U(0), uFog: U(0), uFogStart: U(0),
  uGrain: U(0), uGrainSize: U(1), uGrainSpeed: U(1), uGrainColor: U(0),
  uResolution: U(new THREE.Vector2()),
  uPointer: U(new THREE.Vector3(0, 0, 0)),
  uHoverLift: U(0), uHoverRadius: U(1), uHoverSwirl: U(0), uHoverColor: U(0),
  uRipples: U(Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 0, 0))),
  uClock: U(0), uRippleAmp: U(0), uRippleSpeed: U(1), uRippleWave: U(1), uRippleDecay: U(1),
};
const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: THREE.DoubleSide });
const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
mesh.frustumCulled = false;
scene.add(mesh);

let geoKey = '';
function rebuildGeometry() {
  const key = `${params.size}|${params.segments}`;
  if (key === geoKey) return;
  geoKey = key;
  mesh.geometry.dispose();
  const g = new THREE.PlaneGeometry(params.size, params.size, params.segments, params.segments);
  g.rotateX(-Math.PI / 2);
  mesh.geometry = g;
}

function applyParams() {
  const p = params, u = uniforms;
  u.uAmp.value = p.amp;
  u.uRidge.value = p.ridge; u.uRidgeFreq.value = p.ridgeFreq; u.uRidgeAngle.value = p.ridgeAngle; u.uRidgeSpeed.value = p.ridgeSpeed;
  u.uCrate.value = p.crate; u.uCrateFreq.value = p.crateFreq; u.uCrateSpeed.value = p.crateSpeed;
  u.uNoise.value = p.noise; u.uNoiseFreq.value = p.noiseFreq; u.uNoiseSpeed.value = p.noiseSpeed;
  u.uWarp.value = p.warp; u.uWarpFreq.value = p.warpFreq; u.uWarpSpeed.value = p.warpSpeed;
  u.uFlow.value.set(p.flowX, p.flowZ);
  u.uColorHigh.value.set(p.colorHigh); u.uColorMid.value.set(p.colorMid); u.uColorLow.value.set(p.colorLow); u.uFogColor.value.set(p.fogColor);
  u.uMidPos.value = p.midPos; u.uMidWidth.value = Math.max(p.midWidth, 0.001); u.uBands.value = p.bands; u.uBandShift.value = p.bandShift;
  u.uShade.value = p.shade; u.uFog.value = p.fog; u.uFogStart.value = p.fogStart;
  u.uGrain.value = p.grain; u.uGrainSize.value = p.grainSize; u.uGrainSpeed.value = p.grainSpeed; u.uGrainColor.value = p.grainColor;
  u.uHoverLift.value = p.hoverLift; u.uHoverRadius.value = Math.max(p.hoverRadius, 0.1); u.uHoverSwirl.value = p.hoverSwirl; u.uHoverColor.value = p.hoverColor;
  u.uRippleAmp.value = p.rippleAmp; u.uRippleSpeed.value = p.rippleSpeed; u.uRippleWave.value = Math.max(p.rippleWave, 0.1); u.uRippleDecay.value = p.rippleDecay;
  controls.touches.ONE = p.touchOrbit === 'One finger' ? THREE.TOUCH.ROTATE : -1; // -1: one finger is free for the effect
  scene.background = new THREE.Color(p.fogColor);
  camera.fov = p.fov; camera.updateProjectionMatrix();
  rebuildGeometry();
  try { localStorage.setItem(STORE, JSON.stringify(params)); } catch {}
}

function applyCamera() {
  camera.position.set(params.camX, params.camY, params.camZ);
  controls.target.set(0, params.lookY, 0);
  controls.update();
}

// ---------------------------------------------------------------------------
// Control panel
// ---------------------------------------------------------------------------
const gui = new GUI({ title: 'Wavy shader', width: 290 });
gui.add(params, 'preset', Object.keys(presets)).name('Preset').onChange((name) => {
  Object.assign(params, structuredClone(presets[name]));
  gui.controllersRecursive().forEach((c) => c.updateDisplay());
  applyParams(); applyCamera();
});

const fCol = gui.addFolder('Colours');
fCol.addColor(params, 'colorHigh').name('Peaks');
fCol.addColor(params, 'colorMid').name('Middle band');
fCol.addColor(params, 'colorLow').name('Valleys');
fCol.addColor(params, 'fogColor').name('Background / fog');
fCol.add(params, 'midPos', 0, 1, 0.005).name('Band position');
fCol.add(params, 'midWidth', 0.005, 0.6, 0.005).name('Band softness');
fCol.add(params, 'bands', 1, 12, 0.1).name('Band repeats');
fCol.add(params, 'bandShift', -1, 1, 0.01).name('Band shift');

const fWave = gui.addFolder('Waves');
fWave.add(params, 'amp', 0, 8, 0.01).name('Amplitude');
fWave.add(params, 'ridge', 0, 1, 0.01).name('Ridges mix');
fWave.add(params, 'ridgeFreq', 0.02, 3, 0.005).name('Ridge frequency');
fWave.add(params, 'ridgeAngle', 0, Math.PI, 0.01).name('Ridge angle');
fWave.add(params, 'crate', 0, 1, 0.01).name('Bumps mix');
fWave.add(params, 'crateFreq', 0.02, 3, 0.005).name('Bump frequency');
fWave.add(params, 'noise', 0, 1, 0.01).name('Noise mix');
fWave.add(params, 'noiseFreq', 0.005, 1, 0.005).name('Noise frequency');
fWave.add(params, 'warp', 0, 12, 0.05).name('Warp amount');
fWave.add(params, 'warpFreq', 0.005, 0.5, 0.005).name('Warp frequency');

const fMotion = gui.addFolder('Motion');
fMotion.add(params, 'speed', 0, 4, 0.01).name('Global speed');
fMotion.add(params, 'paused').name('Pause');
fMotion.add(params, 'ridgeSpeed', -3, 3, 0.01).name('Ridge speed');
fMotion.add(params, 'crateSpeed', -3, 3, 0.01).name('Bump speed');
fMotion.add(params, 'noiseSpeed', -1, 1, 0.005).name('Noise speed');
fMotion.add(params, 'warpSpeed', -1, 1, 0.005).name('Warp speed');
fMotion.add(params, 'flowX', -3, 3, 0.01).name('Flow sideways');
fMotion.add(params, 'flowZ', -3, 3, 0.01).name('Flow forward');

const fMesh = gui.addFolder('Mesh and look');
fMesh.add(params, 'segments', 8, 600, 1).name('Mesh detail (low = jagged)');
fMesh.add(params, 'size', 20, 300, 1).name('Plane size');
fMesh.add(params, 'shade', 0, 1, 0.01).name('Shading');
fMesh.add(params, 'fog', 0, 0.1, 0.0005).name('Fog density');
fMesh.add(params, 'fogStart', 0, 80, 0.5).name('Fog start');

const fInt = gui.addFolder('Mouse and touch');
fInt.add(params, 'interact').name('Enabled');
fInt.add(params, 'hoverLift', -4, 4, 0.01).name('Hover lift (- = dent)');
fInt.add(params, 'hoverRadius', 0.5, 30, 0.1).name('Hover radius');
fInt.add(params, 'hoverSwirl', -6, 6, 0.01).name('Hover swirl');
fInt.add(params, 'hoverColor', -1, 1, 0.01).name('Hover colour push');
fInt.add(params, 'follow', 0.01, 1, 0.01).name('Follow speed');
fInt.add(params, 'clickRipples').name('Click / tap ripples');
fInt.add(params, 'trail', 0, 1, 0.01).name('Trail ripples');
fInt.add(params, 'trailSpacing', 0.5, 15, 0.1).name('Trail spacing');
fInt.add(params, 'rippleAmp', 0, 3, 0.01).name('Ripple strength');
fInt.add(params, 'rippleSpeed', 0.5, 40, 0.1).name('Ripple speed');
fInt.add(params, 'rippleWave', 0.3, 12, 0.05).name('Ripple wavelength');
fInt.add(params, 'rippleDecay', 0, 4, 0.01).name('Ripple fade');
fInt.add(params, 'touchOrbit', ['Two fingers', 'One finger']).name('Touch: orbit with');

const fGrain = gui.addFolder('Grain');
fGrain.add(params, 'grain', 0, 0.5, 0.005).name('Amount');
fGrain.add(params, 'grainSize', 1, 6, 0.5).name('Size');
fGrain.add(params, 'grainSpeed', 0, 1, 0.01).name('Flicker');
fGrain.add(params, 'grainColor', 0, 1, 0.01).name('Colour noise');

const fCam = gui.addFolder('Camera (drag to orbit, scroll to zoom)');
fCam.add(params, 'fov', 15, 110, 1).name('Field of view');
const camCtrls = [
  fCam.add(params, 'camX', -60, 60, 0.1).name('Position X'),
  fCam.add(params, 'camY', 0.2, 60, 0.1).name('Height'),
  fCam.add(params, 'camZ', -60, 60, 0.1).name('Position Z'),
  fCam.add(params, 'lookY', -20, 20, 0.1).name('Look-at height'),
];
camCtrls.forEach((c) => c.onChange(() => { applyParams(); applyCamera(); }));

const actions = {
  copy: async () => { await navigator.clipboard.writeText(JSON.stringify(params, null, 2)); },
  png: () => {
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.download = 'wavy-shader.png';
    a.href = renderer.domElement.toDataURL('image/png');
    a.click();
  },
  hide: () => gui.hide(),
};
gui.add(actions, 'copy').name('Copy settings as JSON');
gui.add(actions, 'png').name('Save PNG');
gui.add(actions, 'hide').name('Hide panel (press H to toggle)');
[fCol, fWave, fMotion, fMesh, fGrain, fCam].forEach((f) => f.close());

gui.onChange(() => applyParams());
addEventListener('keydown', (e) => {
  if (e.key === 'h' || e.key === 'H') gui._hidden ? gui.show() : gui.hide();
  if (e.key === ' ') { params.paused = !params.paused; gui.controllersRecursive().forEach((c) => c.updateDisplay()); }
});
controls.addEventListener('end', () => {
  params.camX = +camera.position.x.toFixed(2); params.camY = +camera.position.y.toFixed(2); params.camZ = +camera.position.z.toFixed(2);
  params.lookY = +controls.target.y.toFixed(2);
  camCtrls.forEach((c) => c.updateDisplay());
  try { localStorage.setItem(STORE, JSON.stringify(params)); } catch {}
});

// ---------------------------------------------------------------------------
// Mouse and touch: the pointer is projected onto the y = 0 plane.
// Mouse: hover bends the surface, a click (without dragging) drops a ripple,
// dragging still orbits. Touch: one finger hovers + taps ripple, two fingers
// orbit/zoom (switchable in the panel).
// ---------------------------------------------------------------------------
const canvas = renderer.domElement;
const raycaster = new THREE.Raycaster();
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const ndc = new THREE.Vector2();
const pointerWorld = new THREE.Vector3();
const pointerTarget = new THREE.Vector2();
let pointerSeen = false, pointerOver = false;
let lastTrail = null, rippleSlot = 0, clock = 0;
const touches = new Map();
let mouseDown = null;

function project(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  if (!raycaster.ray.intersectPlane(ground, pointerWorld)) return false;
  pointerTarget.set(pointerWorld.x, pointerWorld.z);
  if (!pointerSeen) { uniforms.uPointer.value.x = pointerTarget.x; uniforms.uPointer.value.y = pointerTarget.y; pointerSeen = true; }
  return true;
}

function ripple(x, z, strength = 1) {
  const r = uniforms.uRipples.value[rippleSlot];
  r.set(x, z, clock, strength);
  rippleSlot = (rippleSlot + 1) % uniforms.uRipples.value.length; // oldest ripple is recycled
}

function trailStep() {
  if (params.trail <= 0) return;
  if (!lastTrail) { lastTrail = pointerTarget.clone(); return; }
  if (lastTrail.distanceTo(pointerTarget) >= params.trailSpacing) {
    ripple(pointerTarget.x, pointerTarget.y, params.trail);
    lastTrail.copy(pointerTarget);
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (!params.interact) return;
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, true);
    if (touches.size === 1 && project(e)) {
      pointerOver = true; lastTrail = null;
      if (params.clickRipples) ripple(pointerTarget.x, pointerTarget.y);
    } else pointerOver = false; // two fingers: orbiting, let the surface settle
  } else {
    mouseDown = { x: e.clientX, y: e.clientY };
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (!params.interact) return;
  if (e.pointerType === 'touch' && touches.size !== 1) return;
  if (project(e)) { pointerOver = true; trailStep(); }
});
const endTouch = (e) => {
  if (e.pointerType !== 'touch') return;
  touches.delete(e.pointerId);
  if (touches.size === 0) { pointerOver = false; lastTrail = null; }
};
canvas.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'touch') return endTouch(e);
  if (params.interact && params.clickRipples && mouseDown && Math.hypot(e.clientX - mouseDown.x, e.clientY - mouseDown.y) < 6 && project(e)) {
    ripple(pointerTarget.x, pointerTarget.y);
  }
  mouseDown = null;
});
canvas.addEventListener('pointercancel', endTouch);
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { pointerOver = false; lastTrail = null; } });

function updatePointer(dt) {
  const p = uniforms.uPointer.value;
  const k = 1 - Math.pow(1 - params.follow, dt * 60); // frame-rate independent smoothing
  p.x += (pointerTarget.x - p.x) * k;
  p.y += (pointerTarget.y - p.y) * k;
  const want = params.interact && pointerOver ? 1 : 0;
  p.z += (want - p.z) * (1 - Math.pow(0.9, dt * 60));
  if (!params.interact) uniforms.uRipples.value.forEach((r) => (r.w = 0));
}

// ---------------------------------------------------------------------------
// Loop
// ---------------------------------------------------------------------------
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.getDrawingBufferSize(uniforms.uResolution.value);
}
addEventListener('resize', resize);

applyParams(); applyCamera(); resize();
if (fromUrl.has('nogui')) gui.hide();
if (fromUrl.has('t')) uniforms.uTime.value = Number(fromUrl.get('t'));

let last = performance.now();
const loop = (now) => {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (!params.paused && !fromUrl.has('t')) uniforms.uTime.value += dt * params.speed;
  clock += dt; uniforms.uClock.value = clock; // ripples keep playing while paused
  updatePointer(dt);
  controls.update();
  renderer.render(scene, camera);
};
renderer.setAnimationLoop(loop);

// Hooks for the page that shows this in a window (personal_page, components/useless):
// it folds the panel in the small box and stops drawing while the box is off screen.
window.wavy = { gui, setRunning: (on) => { last = performance.now(); renderer.setAnimationLoop(on ? loop : null); } };
