// ============================================================
//  3D Lecturer avatar (three.js)
//  - Procedural stylized presenter standing at a lectern
//  - Lip-sync from words (vowel/consonant visemes), blinking,
//    breathing, head motion and hand gestures
//  - Stylized Vogue-palette character at a VOGUE PHILIPPINES lectern
// ============================================================
import * as THREE from 'three';

const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

// Viseme shapes: [open, width]
function visemeFor(ch) {
  switch (ch) {
    case 'a': return [0.85, 0.65];
    case 'e': return [0.5, 0.85];
    case 'i': case 'y': return [0.32, 0.95];
    case 'o': return [0.75, 0.35];
    case 'u': case 'w': return [0.42, 0.25];
    case 'm': case 'b': case 'p': return [0.0, 0.55];
    case 'f': case 'v': return [0.14, 0.7];
    case 'l': case 't': case 'd': case 'n': return [0.3, 0.6];
    case 's': case 'z': case 'c': return [0.18, 0.8];
    default: return [0.26, 0.6];
  }
}

class LecturerBase {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
    this.camera.position.set(0, 1.4, 4.6);
    this.camTarget = new THREE.Vector3(0, 1.22, 0);

    this.clock = new THREE.Clock();
    this.mouth = { open: 0, width: 0.6, tOpen: 0, tWidth: 0.6 };
    this.visemeQueue = [];
    this.talking = false;          // fallback procedural talking
    this.mood = 'neutral';
    this.blinkT = 2; this.blink = 0;
    this.gestureName = 'idle'; this.gestureUntil = 0; this.nextAutoGesture = 0;
    this.lookAtSlide = 0;

    this._lights();
    this._buildProcedural();
    this._resize();
    new ResizeObserver(() => this._resize()).observe(canvas);
    this.renderer.setAnimationLoop(() => this._tick());
  }

  // ---------- scene ----------
  _lights() {
    const s = this.scene;
    // Editorial studio lighting: soft neutral key, warm gold rim, cool white back rim
    s.add(new THREE.HemisphereLight(0xffffff, 0x2b2622, 1.0));
    const key = new THREE.DirectionalLight(0xfff6ee, 2.4);
    key.position.set(1.6, 3, 3); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    s.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.6); fill.position.set(-2, 1.5, 2.5); s.add(fill);
    const rim = new THREE.DirectionalLight(0xffd59a, 2.2); rim.position.set(-2.5, 2.4, -2); s.add(rim);
    const rim2 = new THREE.DirectionalLight(0xe9eeff, 1.6); rim2.position.set(2.5, 2, -2); s.add(rim2);
  }

  _mat(color, opts = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.02, ...opts });
  }

  /** Show a brand name on the lectern nameplate (e.g. 'VOGUE', 'allure'). */
  setNameplate(word) {
    this.plateWord = word || 'VOGUE';
    if (this.plate) this._paintNameplate(this.plate);
  }

  /** Draws the brand nameplate (serif wordmark + PHILIPPINES) once the page fonts are ready. */
  async _paintNameplate(plate) {
    const word = this.plateWord || 'VOGUE';
    const c = document.createElement('canvas'); c.width = 1040; c.height = 400;
    const ctx = c.getContext('2d');
    try { await document.fonts.load('600 210px "Bodoni Moda"'); } catch { /* fall back to system serif */ }
    ctx.fillStyle = '#0b0b0b'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const size = word === word.toUpperCase() ? 210 : 230;      // lowercase wordmarks read better a bit larger
    ctx.font = `700 ${size}px "Bodoni Moda", Didot, "Bodoni 72", Georgia, serif`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    let w = ctx.measureText(word).width;
    if (w > c.width * 0.9) ctx.font = `700 ${Math.floor(size * (c.width * 0.9) / w)}px "Bodoni Moda", Didot, Georgia, serif`;
    ctx.fillText(word, c.width / 2, 245);
    ctx.font = '500 44px Jost, Futura, sans-serif';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '22px';
    ctx.fillStyle = '#d8b04a';
    ctx.fillText('PHILIPPINES', c.width / 2 + 11, 330);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    plate.material = new THREE.MeshBasicMaterial({ map: tex });
  }

  _resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // keep the waist-up framing whatever the aspect
    this.camera.fov = w / h < 0.7 ? 32 : 26;
    this.camera.updateProjectionMatrix();
  }

  // ---------- public API ----------
  /** Queue lip shapes for a word; durationMs = estimated time to say it. */
  speakWord(word, durationMs = 300) {
    const letters = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!letters) return;
    const now = performance.now();
    const step = durationMs / letters.length;
    this.visemeQueue = this.visemeQueue.filter((v) => v.t < now); // drop stale
    let t = now;
    for (const ch of letters) { const [o, w] = visemeFor(ch); this.visemeQueue.push({ t, o, w }); t += step; }
    this.visemeQueue.push({ t, o: 0.05, w: 0.6 });
    this.lastWordAt = now;
  }
  setTalking(on) { this.talking = on; if (!on) this.visemeQueue = []; }
  setMood(m) { this.mood = m; }

  /** gestures: wave | point | open | explain | count | cheer | think | shake | nod | idle */
  gesture(name, ms = 1800) {
    this.gestureName = name;
    this.gestureUntil = performance.now() + ms;
  }

  // ---------- animation ----------
  _updateMouth(dt, now) {
    const m = this.mouth;
    // consume viseme queue
    while (this.visemeQueue.length && this.visemeQueue[0].t <= now) {
      const v = this.visemeQueue.shift(); m.tOpen = v.o; m.tWidth = v.w;
    }
    if (!this.visemeQueue.length && this.talking && now - (this.lastWordAt || 0) > 450) {
      // fallback chatter when no word timing is available
      const n = Math.sin(now * 0.021) * 0.5 + Math.sin(now * 0.037) * 0.35 + Math.sin(now * 0.011) * 0.25;
      m.tOpen = Math.max(0, n) * 0.8; m.tWidth = 0.55 + Math.sin(now * 0.013) * 0.2;
    } else if (!this.visemeQueue.length && now - (this.lastWordAt || 0) > 350) {
      m.tOpen = 0; m.tWidth = this.mood === 'happy' ? 0.95 : 0.6;
    }
    m.open = damp(m.open, m.tOpen, 28, dt);
    m.width = damp(m.width, m.tWidth, 20, dt);
  }

  _poseArms(dt, t, now) {
    let name = now < this.gestureUntil ? this.gestureName : 'idle';
    if (name === 'idle' && this.talking && now > this.nextAutoGesture) {
      const pool = ['explain', 'open', 'explain', 'count', 'point'];
      this.gesture(pool[Math.floor(Math.random() * pool.length)], 1500 + Math.random() * 1200);
      this.nextAutoGesture = now + 2600 + Math.random() * 2500;
      name = this.gestureName;
    }
    // targets: shoulder X (forward raise -), Z (sideways), Y (twist), elbow bend (-)
    const rest = this.restPose || { L: { sx: -0.15, sz: 0.12, sy: 0, e: -1.25 }, R: { sx: -0.15, sz: -0.12, sy: 0, e: -1.25 } };
    const T = { L: { ...rest.L }, R: { ...rest.R } };
    const w = Math.sin(t * 9);
    switch (name) {
      case 'wave': T.R = { sx: -0.3, sz: -2.5, sy: 0, e: -0.5 + w * 0.35 }; break;
      case 'point': T.L = { sx: -1.25, sz: 0.7, sy: 0, e: -0.55 }; this.lookAtSlide = 1; break;
      case 'open': T.L = { sx: -0.75, sz: 0.55, sy: 0, e: -0.7 + Math.sin(t * 2) * 0.1 }; T.R = { sx: -0.75, sz: -0.55, sy: 0, e: -0.7 + Math.sin(t * 2 + 1) * 0.1 }; break;
      case 'explain': T.R = { sx: -0.9 + Math.sin(t * 3.2) * 0.12, sz: -0.3, sy: 0, e: -1.5 + Math.sin(t * 4.1) * 0.2 }; break;
      case 'count': T.L = { sx: -1.0, sz: 0.25, sy: 0, e: -1.7 + Math.sin(t * 5) * 0.12 }; break;
      case 'cheer': T.L = { sx: -0.2, sz: 2.4, sy: 0, e: -0.3 }; T.R = { sx: -0.2, sz: -2.4, sy: 0, e: -0.3 }; break;
      case 'think': T.R = { sx: -1.2, sz: -0.15, sy: 0, e: -2.35 }; break;
      default: break;
    }
    if (name !== 'point') this.lookAtSlide = damp(this.lookAtSlide, 0, 2, dt);
    for (const side of ['L', 'R']) {
      const a = this.arms[side], tg = T[side], c = a.cur;
      c.sx = damp(c.sx, tg.sx, 7, dt); c.sz = damp(c.sz, tg.sz, 7, dt); c.sy = damp(c.sy, tg.sy, 7, dt); c.e = damp(c.e, tg.e, 8, dt);
      a.shoulder.rotation.set(c.sx, c.sy, c.sz + Math.sin(t * 1.3 + a.sx) * 0.015);
      a.elbow.rotation.set(c.e, 0, 0);
    }
  }

  _tick() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    const now = performance.now();
    this._updateMouth(dt, now);

    // blink
    this.blinkT -= dt;
    if (this.blinkT <= 0) { this.blink = 1; this.blinkT = 2 + Math.random() * 3.5; }
    this.blink = Math.max(0, this.blink - dt * 7);
    const lid = this.blink > 0.5 ? (1 - this.blink) * 2 : this.blink * 2; // 0→1→0

    const nodName = now < this.gestureUntil ? this.gestureName : '';
    const talkBob = this.talking ? Math.sin(t * 3.1) * 0.03 + Math.sin(t * 5.3) * 0.015 : 0;
    const shake = nodName === 'shake' ? Math.sin(t * 14) * 0.18 : 0;
    const nod = nodName === 'nod' || nodName === 'cheer' ? Math.sin(t * 10) * 0.12 : 0;

      // breathing + sway
      this.torso.position.y = (this.torsoBaseY ?? 1.0) + Math.sin(t * 1.6) * 0.006;
      this.torso.rotation.z = Math.sin(t * 0.7) * 0.012;
      this.torso.rotation.y = Math.sin(t * 0.45) * 0.04 + this.lookAtSlide * 0.15;
      // head
      this.head.rotation.x = -0.04 + talkBob + nod;
      this.head.rotation.y = Math.sin(t * 0.6) * 0.1 + shake + this.lookAtSlide * 0.45;
      this.head.rotation.z = 0.05 + Math.sin(t * 0.8) * 0.03;
      this._updateFace(lid, t, nodName);
      this._poseArms(dt, t, now);
      this._updateBody?.(dt, t, now);

    this.camera.lookAt(this.camTarget);
    this.renderer.render(this.scene, this.camera);
  }
}

// ============================================================
//  Stylized "toy" lecturer: big glossy head, black bob with bangs,
//  oval eyes, rosy cheeks, simple smile, pearl necklace, rose satin
//  top — in the course's Vogue palette. Same animation as Avatar.
// ============================================================
// Brand looks for the lecturer. Add a new entry and reference it from BRANDS[].look in content.js.
const LOOKS = {
  vogue: { skin: 0xf4cdbd, hair: 0x17141a, top: 0xd6336c, topSheen: 0xff9cc0, blush: 0xf27ea0, lip: null, hairStyle: 'bob', necklace: 'pearl', earrings: false, skirt: 0x141414, shoes: 0x0d0d0d },
  allure: { skin: 0xebbc9f, hair: 0x4a2a1c, top: 0xc41e3a, topSheen: 0xff8f8f, blush: 0xf2937c, lip: 0xc41e3a, hairStyle: 'bun', necklace: 'gold', earrings: true, skirt: 0x1a1a1a, shoes: 0xc41e3a },
};

export class Avatar extends LecturerBase {
  /** Switch the lecturer's look (e.g. 'vogue', 'allure') and rebuild her in place. */
  setLook(name) {
    const next = LOOKS[name] ? name : 'vogue';
    if (next === (this.lookName || 'vogue') && this.root) return;
    this.lookName = next;
    if (this.root) {
      for (const grp of [this.root, this.stageGroup]) {
        if (!grp) continue;
        this.scene.remove(grp);
        grp.traverse((o) => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach((m) => { m.map?.dispose?.(); m.dispose?.(); }); });
      }
      this._buildProcedural();
    }
  }

  _buildProcedural() {
    const L = LOOKS[this.lookName] || LOOKS.vogue;
    const g = new THREE.Group();
    this.root = g;
    const P = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, ...o });
    const skin = P(L.skin, { roughness: 0.62, clearcoat: 0.15, sheen: 0.4, sheenColor: new THREE.Color(0xffd9cc) });
    const hairM = P(L.hair, { roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.25 });
    const satin = P(L.top, { roughness: 0.35, clearcoat: 0.6, sheen: 0.6, sheenColor: new THREE.Color(L.topSheen) });
    const eyeM = P(0x0c0a0f, { roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 });
    const browM = P(L.hairStyle === 'bun' ? 0x2e1a12 : L.hair, { roughness: 0.4 });
    const lipM = L.lip ? P(L.lip, { roughness: 0.25, clearcoat: 0.8 }) : hairM;
    const blushM = P(L.blush, { roughness: 0.7, clearcoat: 0 });
    const pearl = P(0xfbf6ee, { roughness: 0.18, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color(0xffe9f2) });
    const gold = this._mat(0xd8b04a, { roughness: 0.18, metalness: 1 });
    const dark = new THREE.MeshBasicMaterial({ color: 0x2a0b12 });

    // --- torso: small rose satin top ---
    const torso = new THREE.Group(); this.torsoBaseY = 1.0; torso.position.y = 1.0; g.add(torso); this.torso = torso;
    const profile = [[0.15, -0.06], [0.14, 0.1], [0.15, 0.2], [0.15, 0.26], [0.12, 0.31], [0.05, 0.335], [0.045, 0.34]]
      .map(([r, y]) => new THREE.Vector2(r, y));
    const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 48), satin);
    body.scale.set(1.2, 1, 0.78); body.castShadow = true; torso.add(body);
    // neckline (skin) and straps
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), skin);
    chest.scale.set(1.3, 0.8, 0.5); chest.position.set(0, 0.3, 0.075); torso.add(chest);
    for (const sx of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.06, 4, 8), satin);
      strap.position.set(sx * 0.1, 0.31, 0.02); strap.rotation.z = sx * 0.35; torso.add(strap);
    }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.12, 20), skin);
    neck.position.y = 0.38; torso.add(neck);
    if (L.necklace === 'pearl') {
      // pearl necklace
      for (let k = 0; k < 17; k++) {
        const a = Math.PI * (0.12 + 0.76 * (k / 16));
        const pe = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 12, 10), pearl);
        pe.position.set(Math.cos(a) * 0.072, 0.335 - Math.sin(a) * 0.022, Math.sin(a) * 0.062 + 0.004);
        torso.add(pe);
      }
    } else {
      // fine gold chain with a small pendant
      for (let k = 0; k < 34; k++) {
        const a = Math.PI * (0.1 + 0.8 * (k / 33));
        const link = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 6), gold);
        link.position.set(Math.cos(a) * 0.074, 0.335 - Math.sin(a) * 0.03, Math.sin(a) * 0.062 + 0.004);
        torso.add(link);
      }
      const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), gold);
      pendant.scale.y = 1.5; pendant.position.set(0, 0.288, 0.072); torso.add(pendant);
    }

    // --- head ---
    const head = new THREE.Group(); head.position.y = 0.66; torso.add(head); this.head = head;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 64, 48), skin);
    skull.scale.set(1.04, 0.96, 0.94); skull.castShadow = true; head.add(skull);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), skin);
      ear.scale.set(0.6, 1, 0.8); ear.position.set(sx * 0.305, -0.03, 0.0); head.add(ear);
    }
    // hair
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.325, 64, 40, 0, Math.PI * 2, 0, Math.PI * 0.56), hairM);
    crown.scale.set(1.07, 1.0, 1.02); crown.position.set(0, 0.012, -0.01); crown.rotation.x = -0.38; head.add(crown);
    if (L.hairStyle === 'bun') {
      // sleek pulled-back hair, high top bun, soft side-swept fringe, short face-framing strands
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.3, 48, 32), hairM);
      back.scale.set(1.04, 1.0, 0.84); back.position.set(0, -0.01, -0.07); head.add(back);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.135, 40, 30), hairM);
      bun.scale.set(1.05, 0.92, 1.0); bun.position.set(0, 0.33, -0.05); head.add(bun);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 10, 40), P(L.top, { roughness: 0.3, clearcoat: 0.8 }));
      tie.rotation.x = Math.PI / 2 - 0.25; tie.position.set(0, 0.245, -0.04); head.add(tie);
      [[-0.12, 0.17, 0.22, 0.55, 1.5], [0.02, 0.2, 0.245, 0.25, 1.35], [0.15, 0.17, 0.215, -0.15, 1.1]].forEach(([x, y, z, rz, sx]) => {
        const swept = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 24), hairM);
        swept.scale.set(sx, 0.62, 0.6); swept.position.set(x, y, z); swept.rotation.z = rz; head.add(swept);
      });
      for (const sx of [-1, 1]) {
        const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.16, 6, 12), hairM);
        strand.position.set(sx * 0.255, -0.02, 0.12); strand.rotation.z = sx * 0.12; head.add(strand);
      }
    } else {
      // black bob: back, chunky bangs, rounded side lengths with a flick
      const back = new THREE.Mesh(new THREE.SphereGeometry(0.3, 48, 32), hairM);
      back.scale.set(1.06, 1.08, 0.86); back.position.set(0, -0.06, -0.07); head.add(back);
      [[-0.17, 0.16, 0.2, 0.35], [-0.06, 0.18, 0.235, 0.1], [0.07, 0.18, 0.235, -0.1], [0.18, 0.16, 0.2, -0.35]].forEach(([x, y, z, rz]) => {
        const bang = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 24), hairM);
        bang.scale.set(1.25, 0.72, 0.62); bang.position.set(x, y, z); bang.rotation.z = rz; head.add(bang);
      });
      for (const sx of [-1, 1]) {
        const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.22, 10, 20), hairM);
        side.scale.set(1, 1, 0.85); side.position.set(sx * 0.27, -0.1, 0.03); side.rotation.z = sx * 0.06; head.add(side);
        const flick = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 18), hairM);
        flick.scale.set(1.15, 0.8, 0.9); flick.position.set(sx * 0.3, -0.3, 0.02); head.add(flick);
      }
    }
    if (L.earrings) {
      for (const sx of [-1, 1]) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 10, 36), gold);
        hoop.position.set(sx * 0.318, -0.1, 0.01); hoop.rotation.y = Math.PI / 2; head.add(hoop);
      }
    }
    // eyes: glossy black ovals with a highlight
    this.eyes = []; this.lids = []; this.brows = []; this.browBaseY = 0.1;
    for (const sx of [-1, 1]) {
      const eye = new THREE.Group(); eye.position.set(sx * 0.108, 0.005, 0.258); head.add(eye);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.052, 32, 24), eyeM);
      ball.scale.set(0.74, 1, 0.42); eye.add(ball);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      hl.position.set(0.014, 0.024, 0.02); eye.add(hl);
      const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      hl2.position.set(-0.012, -0.02, 0.021); eye.add(hl2);
      eye.userData.baseX = eye.position.x;
      this.eyes.push(eye);
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.05, 4, 10), browM);
      brow.rotation.z = Math.PI / 2 + sx * 0.12; brow.position.set(sx * 0.108, this.browBaseY, 0.272); head.add(brow); this.brows.push(brow);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.045, 24, 16), blushM);
      cheek.scale.set(1.25, 0.72, 0.3); cheek.position.set(sx * 0.17, -0.075, 0.232); cheek.rotation.y = sx * 0.55; head.add(cheek);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), P(0xefbfae, { roughness: 0.6, clearcoat: 0.1 }));
    nose.scale.set(1, 0.85, 0.8); nose.position.set(0, -0.045, 0.283); head.add(nose);
    // mouth: a smile line when closed, a rounded opening while talking
    const mouth = new THREE.Group(); mouth.position.set(0, -0.125, 0.268); mouth.rotation.x = -0.18; head.add(mouth); this.mouthG = mouth;
    const arc = Math.PI * 0.7;
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.042, L.lip ? 0.011 : 0.0085, 10, 32, arc), lipM);
    smile.rotation.z = -Math.PI / 2 - arc / 2; smile.position.y = 0.03; mouth.add(smile); this.smile = smile;
    const open = new THREE.Mesh(new THREE.SphereGeometry(0.04, 32, 20), dark);
    open.scale.set(1, 0.3, 0.3); mouth.add(open); this.openMouth = open;
    const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe0607a }));
    tongue.scale.set(1.2, 0.5, 0.4); tongue.position.set(0, -0.012, 0.006); open.add(tongue);

    // --- arms: short, rounded, with a gold bangle ---
    this.arms = {};
    for (const side of ['L', 'R']) {
      const sx = side === 'L' ? 1 : -1;
      const shoulder = new THREE.Group(); shoulder.position.set(sx * 0.17, 0.27, 0); torso.add(shoulder);
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.15, 8, 14), skin);
      upper.position.y = -0.1; upper.castShadow = true; shoulder.add(upper);
      const elbow = new THREE.Group(); elbow.position.y = -0.2; shoulder.add(elbow);
      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.13, 8, 14), skin);
      fore.position.y = -0.09; fore.castShadow = true; elbow.add(fore);
      const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.007, 8, 28), gold);
      bangle.rotation.x = Math.PI / 2; bangle.position.y = -0.16; elbow.add(bangle);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 16), skin);
      hand.scale.set(0.9, 1.05, 0.7); hand.position.y = -0.21; elbow.add(hand);
      this.arms[side] = { shoulder, elbow, sx, cur: { sx: 0, sz: 0, sy: 0, e: 0 } };
    }

    // --- lower body: A-line skirt, legs on hip pivots, heels ---
    const skirtM = P(L.skirt, { roughness: 0.55, clearcoat: 0.2 });
    const shoeM = P(L.shoes, { roughness: 0.2, clearcoat: 1 });
    const skirtProfile = [[0.14, 0.97], [0.155, 0.9], [0.2, 0.75], [0.24, 0.6], [0.235, 0.585], [0.0, 0.585]].map(([r, y]) => new THREE.Vector2(r, y));
    const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtProfile, 48), skirtM);
    skirt.scale.set(1.1, 1, 0.8); skirt.castShadow = true; g.add(skirt); this.skirt = skirt;
    this.legs = [];
    for (const sx of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(sx * 0.075, 0.74, 0); g.add(hip);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.56, 8, 14), skin);
      leg.position.y = -0.36; leg.castShadow = true; hip.add(leg);
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), shoeM);
      shoe.scale.set(0.85, 0.55, 1.5); shoe.position.set(0, -0.7, 0.03); shoe.castShadow = true; hip.add(shoe);
      const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.06, 10), shoeM);
      heel.position.set(0, -0.72, -0.05); hip.add(heel);
      this.legs.push(hip);
    }
    // soft contact shadow that travels with her
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.32, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.003; shadow.scale.set(1, 0.6, 1); g.add(shadow);

    // relaxed standing pose: arms down at her sides
    this.restPose = { L: { sx: 0.06, sz: 0.14, sy: 0, e: -0.22 }, R: { sx: 0.06, sz: -0.14, sy: 0, e: -0.22 } };

    // --- static stage: brand sign stand + floor glow (does not move when she walks) ---
    const stage = new THREE.Group(); this.stageGroup = stage;
    const metal = this._mat(0x0b0b0b, { roughness: 0.2, metalness: 0.5 });
    const sign = new THREE.Group(); sign.position.set(-0.72, 0, -0.35); sign.rotation.y = 0.35; stage.add(sign);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.86, 12), metal); pole.position.y = 0.43; sign.add(pole);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.02, 32), metal); base.position.y = 0.01; sign.add(base);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.02), metal); board.position.y = 0.98; sign.add(board);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.2), new THREE.MeshBasicMaterial({ color: 0x0b0b0b }));
    plate.position.set(0, 0.98, 0.0115); sign.add(plate);
    const roseLine = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.01, 0.022), new THREE.MeshBasicMaterial({ color: 0xd6336c }));
    roseLine.position.y = 0.855; sign.add(roseLine);
    this.plate = plate;
    this._paintNameplate(plate);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), new THREE.MeshBasicMaterial({ color: 0xffe3ec, transparent: true, opacity: 0.08 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.001; stage.add(floor);
    this.scene.add(stage);

    this.baseYaw = 0.15;           // turned slightly toward the slide
    g.rotation.y = this.baseYaw;
    g.position.x = this.walk ? this.walk.x : 0;
    this.scene.add(g);
    // frame the whole figure
    this.camTarget.set(-0.05, 1.0, 0);
    this.camera.position.set(-0.05, 1.12, 5.9);
  }

  /** Full-body motion: occasional short walks while talking, steps, arm swing, bob and turning. */
  _updateBody(dt, t, now) {
    const w = this.walk || (this.walk = { x: 0, target: 0, nextAt: now + 10000, amt: 0, phase: 0, dir: 0 });
    const busy = now < this.gestureUntil && ['wave', 'point', 'cheer', 'think'].includes(this.gestureName);
    // decide on a new short walk now and then, only while she is talking and not mid-gesture
    if (Math.abs(w.target - w.x) < 0.005 && this.talking && !busy && now > w.nextAt) {
      let nt = w.x;
      for (let i = 0; i < 6 && Math.abs(nt - w.x) < 0.2; i++) nt = (Math.random() * 2 - 1) * 0.34;
      w.target = nt;
    }
    const d = w.target - w.x;
    const moving = Math.abs(d) > 0.005;
    if (moving) {
      w.dir = Math.sign(d);
      const step = Math.min(Math.abs(d), 0.3 * dt * Math.max(0.25, w.amt));   // ease in/out with walk amount
      w.x += w.dir * step;
      // after a walk, stand still for 15–25 s before the next one
      if (Math.abs(w.target - w.x) <= 0.005) { w.x = w.target; w.nextAt = now + 15000 + Math.random() * 10000; }
    }
    w.amt += ((moving ? 1 : 0) - w.amt) * (1 - Math.exp(-6 * dt));
    w.phase += dt * 7.2 * w.amt;
    const a = w.amt, sw = Math.sin(w.phase);
    // legs step, body bobs, she turns toward where she walks
    this.legs[0].rotation.x = sw * 0.42 * a;
    this.legs[1].rotation.x = -sw * 0.42 * a;
    this.root.position.x = w.x;
    this.root.position.y = Math.abs(Math.cos(w.phase)) * 0.022 * a;
    const yaw = this.baseYaw + w.dir * 0.75 * a;
    this.root.rotation.y += (yaw - this.root.rotation.y) * (1 - Math.exp(-5 * dt));
    this.root.rotation.z = Math.sin(w.phase) * 0.02 * a + Math.sin(t * 0.6) * 0.008 * (1 - a);   // gentle weight shift when standing
    this.skirt.rotation.y = Math.sin(w.phase) * 0.05 * a;
    // natural arm swing (opposite to legs) unless she is gesturing
    if (!(now < this.gestureUntil)) {
      this.arms.L.shoulder.rotation.x += sw * 0.32 * a;
      this.arms.R.shoulder.rotation.x -= sw * 0.32 * a;
    }
  }

  _updateFace(lid, t, nodName) {
    // eyes glance around and squash closed to blink
    const ex = Math.sin(t * 0.37) * 0.006 + this.lookAtSlide * 0.01;
    this.eyes.forEach((e) => { e.position.x = e.userData.baseX + ex; e.scale.y = 1 - lid * 0.9; });
    const browUp = (this.mood === 'happy' ? 0.01 : 0) + (this.talking ? Math.max(0, Math.sin(t * 2.3)) * 0.008 : 0) + (nodName === 'think' ? 0.014 : 0);
    this.brows.forEach((b, i) => (b.position.y = this.browBaseY + browUp + (nodName === 'shake' ? (i ? -0.006 : 0.006) : 0)));
    // mouth: smile ↔ rounded opening
    const o = this.mouth.open, w = this.mouth.width, happy = this.mood === 'happy' ? 1 : 0;
    const talking = o > 0.08;
    this.smile.visible = !talking;
    this.smile.scale.set(1 + happy * 0.25, 1 + happy * 0.25, 1);
    this.openMouth.visible = talking;
    this.openMouth.scale.set(0.55 + w * 0.6, 0.25 + o * 0.95, 0.3);
  }
}
