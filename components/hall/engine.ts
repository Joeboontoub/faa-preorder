import * as THREE from "three";
import { SMALL_QUERY } from "./query";

// A first-person walk around a ring-shaped gallery corridor. Menu photos hang
// as framed prints on both walls; only the camera moves.

export type HallItem = { name: string; price: number; tag: string; src: string };

export type HallEvents = {
  /** Item index of the print the camera is gliding to or looking at, or null when walking. */
  onFocus(index: number | null): void;
  /** The focused print was clicked: open its page, flying from its on-screen rectangle. */
  onOpen(index: number, from: DOMRect): void;
  /** Pointer moved over the canvas. `over` says what is under it. */
  onPointer(x: number, y: number, over: "none" | "print" | "focused"): void;
  /** Textures and fonts are ready (or the failsafe fired): run the entrance. */
  onReady(): void;
};

type Pose = { th: number; r: number; yaw: number; y: number; pitch: number };
type Wall = "outer" | "inner";

const R = 18;
const RIN = 12.2;
const H = 6.2;
const PW = 1.36;
const PH = (PW * 4) / 3;
const PY = 1.95;
const OUTER = 36;
const INNER = 24;
const TAU = Math.PI * 2;
const STEP = TAU / OUTER;
const GLIDE_MS = 950;
const INTRO_MS = 1400;

const easeQuart = (t: number) => 1 - (1 - t) ** 4;
const easeQuad = (t: number) => 1 - (1 - t) ** 2;
const easeCubic = (t: number) => 1 - (1 - t) ** 3;
const easeExpo = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function verticalGradient(stops: [number, string][]) {
  return canvasTexture(4, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
  });
}

/** Candle-warm light that pours down from just above the frame. */
function glowTexture() {
  return canvasTexture(256, 512, (ctx) => {
    ctx.save();
    ctx.translate(128, 186);
    ctx.scale(1, 1.3);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 128);
    g.addColorStop(0, "rgba(255,196,120,0.95)");
    g.addColorStop(0.32, "rgba(255,196,120,0.59)");
    g.addColorStop(0.66, "rgba(255,196,120,0.19)");
    g.addColorStop(1, "rgba(255,196,120,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-128, -186 / 1.3, 256, 512 / 1.3);
    ctx.restore();
    ctx.globalCompositeOperation = "destination-in";
    const m = ctx.createLinearGradient(0, 0, 0, 512);
    m.addColorStop(0, "#000");
    m.addColorStop(0.4, "#000");
    m.addColorStop(0.7, "rgba(0,0,0,0.16)");
    m.addColorStop(0.9, "rgba(0,0,0,0)");
    m.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = m;
    ctx.fillRect(0, 0, 256, 512);
  });
}

function shadowTexture() {
  return canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(0,0,0,0.5)");
    g.addColorStop(0.25, "rgba(0,0,0,0.5)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, style: string, size: number, family: string, maxW: number) {
  let s = size;
  do {
    ctx.font = `${style} ${s}px ${family}`;
    s -= 2;
  } while (ctx.measureText(text).width > maxW && s > 20);
}

export class HallEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(56, 1, 0.05, 100);
  private raycaster = new THREE.Raycaster();
  private prints: THREE.Mesh[] = [];
  private labels: THREE.CanvasTexture[] = [];
  private disposables: { dispose(): void }[] = [];

  private small = false;
  private portrait = false;
  private D = 0.14;
  private target = 0.14;
  private pose: Pose;
  private glide: { from: Pose; to: Pose; start: number; dur: number; intro: boolean; end: "walk" | "focus" } | null =
    null;
  private mode: "walk" | "focus" = "walk";
  private focused: THREE.Mesh | null = null;
  private drag: { x: number; y: number; t0: number; moved: boolean } | null = null;
  private active = true;
  private started = false;
  private raf = 0;
  private last = 0;
  keysEnabled = true;

  constructor(
    private host: HTMLElement,
    private items: HallItem[],
    private fonts: { serif: string; mono: string },
    private reduced: boolean,
    private ev: HallEvents,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    host.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color("#26232C");
    this.scene.fog = new THREE.Fog("#26232C", 10, 46);

    this.measure();
    this.D = this.portrait ? 0.14 + 0.9 * STEP : 0.14;
    this.target = this.D;
    this.pose = this.walkPose(this.D);
    this.buildRoom();
    this.buildPrints();
    this.resize();
    this.applyPose(this.pose);

    this.bind();
    this.raf = requestAnimationFrame(this.loop);
  }

  // ---------- scene ----------

  private buildRoom() {
    const add = <T extends THREE.Object3D>(o: T) => {
      this.scene.add(o);
      return o;
    };

    const outerTex = verticalGradient([
      [0, "#1C1A21"],
      [0.2, "#2A2730"],
      [0.6, "#2A2730"],
      [0.86, "#25222B"],
      [1, "#18161C"],
    ]);
    const outer = add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(R, R, H, 160, 1, true),
        new THREE.MeshBasicMaterial({ map: outerTex, side: THREE.BackSide }),
      ),
    );
    outer.position.y = H / 2;

    const innerTex = verticalGradient([
      [0, "#1E1C23"],
      [0.3, "#2E2B35"],
      [0.8, "#2A2730"],
      [1, "#1A181F"],
    ]);
    const inner = add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(RIN, RIN, H, 120, 1, true),
        new THREE.MeshBasicMaterial({ map: innerTex, side: THREE.FrontSide }),
      ),
    );
    inner.position.y = H / 2;

    const floorTex = canvasTexture(1024, 1024, (ctx) => {
      const g = ctx.createRadialGradient(512, 512, (512 * RIN) / R, 512, 512, 512);
      g.addColorStop(0, "#16141A");
      g.addColorStop(0.55, "#1F1D24");
      g.addColorStop(1, "#18161C");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1024, 1024);
    });
    const floor = add(new THREE.Mesh(new THREE.CircleGeometry(R, 160), new THREE.MeshBasicMaterial({ map: floorTex })));
    floor.rotation.x = -Math.PI / 2;

    const ceiling = add(
      new THREE.Mesh(
        new THREE.CircleGeometry(R, 160),
        new THREE.MeshBasicMaterial({ color: "#211E26", side: THREE.BackSide }),
      ),
    );
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = H;

    this.disposables.push(outerTex, innerTex, floorTex);
  }

  private buildPrints() {
    const loader = new THREE.TextureLoader();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    let pending = this.items.length;
    let fontsReady = false;
    const maybeReady = () => {
      if (pending <= 0 && fontsReady) this.start();
    };

    const printTex = this.items.map((it) => {
      const t = loader.load(
        it.src,
        () => {
          pending--;
          maybeReady();
        },
        undefined,
        () => {
          pending--;
          maybeReady();
        },
      );
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = maxAniso;
      this.disposables.push(t);
      return t;
    });

    this.labels = this.items.map(() => canvasTexture(640, 260, () => {}));
    this.disposables.push(...this.labels);
    document.fonts.ready.then(() => {
      this.drawLabels();
      fontsReady = true;
      maybeReady();
    });
    // Failsafe: start the entrance after 4 s even if something is slow.
    setTimeout(() => this.start(), 4000);

    const glow = glowTexture();
    const shadow = shadowTexture();
    const glowMat = new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false });
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false });
    const frameMat = new THREE.MeshBasicMaterial({ color: "#B8893E" });
    const frameGeo = new THREE.BoxGeometry(PW + 0.07, PH + 0.07, 0.06);
    const printGeo = new THREE.PlaneGeometry(PW, PH);
    const shadowGeo = new THREE.PlaneGeometry(1.25 * PW, 1.18 * PH);
    const labelGeo = new THREE.PlaneGeometry(0.92, (0.92 * 260) / 640);
    const glowGeo = (rr: number, sign: number) => {
      // Bend the glow to the wall's own curve so it sits flush on it.
      const g = new THREE.PlaneGeometry(1.75 * PW, 1.6 * PH, 32, 1);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        p.setZ(i, sign * (rr - Math.sqrt(rr * rr - x * x)));
      }
      return g;
    };
    const outerGlow = glowGeo(17.98, 1);
    const innerGlow = glowGeo(12.22, -1);
    const printMats = printTex.map((map) => new THREE.MeshBasicMaterial({ map }));
    const labelMats = this.labels.map((map) => new THREE.MeshBasicMaterial({ map, transparent: true }));
    this.disposables.push(glow, shadow, glowMat, shadowMat, frameMat, frameGeo, printGeo, shadowGeo, labelGeo);
    this.disposables.push(outerGlow, innerGlow, ...printMats, ...labelMats);

    const addGroup = (angle: number, wall: Wall, index: number) => {
      const g = new THREE.Group();
      const rr = wall === "outer" ? 17.98 : 12.22;
      g.position.set(rr * Math.cos(angle), 0, rr * Math.sin(angle));
      if (wall === "outer") g.lookAt(0, 0, 0);
      else g.lookAt(g.position.x * 2, 0, g.position.z * 2);

      const glowMesh = new THREE.Mesh(wall === "outer" ? outerGlow : innerGlow, glowMat);
      glowMesh.position.set(0, PY + 0.276 * PH, 0.005);
      const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.position.set(0.05, PY - 0.06, 0.01);
      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.set(0, PY, 0.045);
      const print = new THREE.Mesh(printGeo, printMats[index]);
      print.position.set(0, PY, 0.077);
      print.userData = { index, angle, wall };
      const label = new THREE.Mesh(labelGeo, labelMats[index]);
      label.position.set(-PW / 2 + 0.46, PY - PH / 2 - 0.42, 0.02);

      g.add(glowMesh, shadowMesh, frame, print, label);
      this.scene.add(g);
      this.prints.push(print);
    };

    const n = this.items.length;
    for (let s = 0; s < OUTER; s++) addGroup(s * STEP, "outer", s % n);
    for (let k = 0; k < INNER; k++) addGroup(((k + 0.5) * TAU) / INNER, "inner", (k + Math.floor(n / 2)) % n);
  }

  private drawLabels() {
    const { serif, mono } = this.fonts;
    this.items.forEach((it, i) => {
      const tex = this.labels[i];
      const ctx = (tex.image as HTMLCanvasElement).getContext("2d")!;
      ctx.clearRect(0, 0, 640, 260);
      ctx.fillStyle = "#F2ECE2";
      fitFont(ctx, it.name, "500", 54, serif, 590);
      ctx.fillText(it.name, 30, 82);
      ctx.font = `italic 400 50px ${serif}`;
      ctx.fillText(`฿${it.price}`, 30, 150);
      ctx.globalAlpha = 0.7;
      ctx.font = `400 30px ${mono}`;
      ctx.fillText(`${it.tag} · PRE-ORDER`, 30, 215);
      ctx.globalAlpha = 1;
      tex.needsUpdate = true;
    });
  }

  // ---------- poses ----------

  private walkPose(th: number): Pose {
    return this.portrait
      ? { th, r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 }
      : { th, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
  }

  private focusPose(th: number, wall: Wall): Pose {
    const d = this.portrait ? 5.2 : 4.26;
    const y = this.portrait ? PY - 1.05 : PY - 0.52;
    return wall === "outer"
      ? { th, r: R - d, yaw: Math.PI / 2, y, pitch: 0 }
      : { th, r: RIN + d, yaw: -Math.PI / 2, y, pitch: 0 };
  }

  private applyPose({ th, r, yaw, y, pitch }: Pose) {
    const pos = new THREE.Vector3(r * Math.cos(th), y, r * Math.sin(th));
    const tangent = new THREE.Vector3(Math.sin(th), 0, -Math.cos(th));
    const normal = new THREE.Vector3(Math.cos(th), 0, Math.sin(th));
    const dir = tangent.multiplyScalar(Math.cos(yaw)).add(normal.multiplyScalar(Math.sin(yaw)));
    this.camera.position.copy(pos);
    this.camera.lookAt(pos.add(dir).add(new THREE.Vector3(0, pitch, 0)));
  }

  private startGlide(to: Pose, end: "walk" | "focus", dur = GLIDE_MS, intro = false, from = { ...this.pose }) {
    this.glide = { from, to, start: performance.now(), dur: this.reduced ? 0 : dur, intro, end };
  }

  private start() {
    if (this.started) return;
    this.started = true;
    const to = this.walkPose(this.target);
    const from = { ...to, th: to.th + 0.16, r: to.r - 0.35 };
    this.pose = from;
    this.startGlide(to, "walk", INTRO_MS, true, from);
    this.ev.onReady();
  }

  // ---------- actions ----------

  /** Step along the passage to the next (d = 1) or previous (d = -1) slot. */
  step(d: 1 | -1) {
    if (this.mode === "focus") return this.stepBack();
    this.target = (Math.round((this.target - this.D) / STEP) - d) * STEP + this.D;
  }

  stepBack() {
    if (this.mode !== "focus" && !(this.glide && this.glide.end === "focus")) return;
    this.focused = null;
    this.mode = "walk";
    this.target = this.pose.th + this.D;
    this.startGlide(this.walkPose(this.target), "walk");
    this.ev.onFocus(null);
  }

  private focusOn(mesh: THREE.Mesh) {
    const { angle, wall, index } = mesh.userData as { angle: number; wall: Wall; index: number };
    const a = angle + TAU * Math.round((this.pose.th - angle) / TAU);
    this.focused = mesh;
    this.mode = "focus";
    this.startGlide(this.focusPose(a, wall), "focus");
    this.ev.onFocus(index);
  }

  /** Coming back from a page: stand in front of the outer-wall copy nearest the camera. */
  focusItem(index: number) {
    let best: THREE.Mesh | null = null;
    let bestD = Infinity;
    for (const m of this.prints) {
      const u = m.userData as { angle: number; wall: Wall; index: number };
      if (u.index !== index || u.wall !== "outer") continue;
      const d = Math.abs(u.angle + TAU * Math.round((this.pose.th - u.angle) / TAU) - this.pose.th);
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    if (best) this.focusOn(best);
  }

  setActive(active: boolean) {
    this.active = active;
    if (active) this.last = performance.now();
  }

  private open() {
    const m = this.focused;
    if (!m) return;
    this.ev.onOpen(m.userData.index, this.screenRect(m));
  }

  private screenRect(m: THREE.Mesh) {
    const el = this.renderer.domElement.getBoundingClientRect();
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    for (const [x, y] of [
      [-PW / 2, -PH / 2],
      [PW / 2, -PH / 2],
      [-PW / 2, PH / 2],
      [PW / 2, PH / 2],
    ]) {
      const v = m.localToWorld(new THREE.Vector3(x, y, 0)).project(this.camera);
      const sx = el.left + ((v.x + 1) / 2) * el.width;
      const sy = el.top + ((1 - v.y) / 2) * el.height;
      x0 = Math.min(x0, sx);
      x1 = Math.max(x1, sx);
      y0 = Math.min(y0, sy);
      y1 = Math.max(y1, sy);
    }
    return new DOMRect(x0, y0, x1 - x0, y1 - y0);
  }

  /** Centre of the focused print on screen, for the mobile "open" pill. */
  focusedCentre() {
    if (!this.focused) return null;
    const r = this.screenRect(this.focused);
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.55 };
  }

  // ---------- input ----------

  private pick(clientX: number, clientY: number) {
    const el = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - el.left) / el.width) * 2 - 1, -((clientY - el.top) / el.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    return (this.raycaster.intersectObjects(this.prints, false)[0]?.object as THREE.Mesh | undefined) ?? null;
  }

  private onWheel = (e: WheelEvent) => {
    if (!this.active) return;
    e.preventDefault();
    if (this.mode === "focus") return this.stepBack();
    const dy = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
    this.target -= dy * 0.0016;
  };

  private onDown = (e: PointerEvent) => {
    if (!this.active) return;
    this.drag = { x: e.clientX, y: e.clientY, t0: this.target, moved: false };
    this.renderer.domElement.setPointerCapture(e.pointerId);
  };

  private onMove = (e: PointerEvent) => {
    if (!this.active) return;
    const d = this.drag;
    if (d) {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) > 6) {
        d.moved = true;
        if (this.mode === "focus") {
          this.stepBack();
          d.t0 = this.target;
        }
      }
      if (d.moved && !(this.glide && this.glide.end === "focus")) {
        // Dragging pulls the corridor toward the hand, so the walk moves
        // against the pointer delta (same feel on mouse and touch).
        const k = this.small ? 0.0042 : 0.0022;
        this.target = d.t0 - (Math.abs(dx) > Math.abs(dy) ? dx : dy) * k;
      }
      this.ev.onPointer(e.clientX, e.clientY, "none");
      return;
    }
    const hit = this.pick(e.clientX, e.clientY);
    this.ev.onPointer(e.clientX, e.clientY, !hit ? "none" : hit === this.focused && this.mode === "focus" ? "focused" : "print");
  };

  private onUp = (e: PointerEvent) => {
    const d = this.drag;
    this.drag = null;
    if (!d || d.moved || !this.active) return;
    const hit = this.pick(e.clientX, e.clientY);
    if (this.mode === "focus") {
      if (hit && hit === this.focused) this.open();
      else if (hit) this.focusOn(hit);
      else this.stepBack();
    } else if (hit) this.focusOn(hit);
  };

  private onLeave = () => this.ev.onPointer(0, 0, "none");

  private onKey = (e: KeyboardEvent) => {
    if (!this.active || !this.keysEnabled) return;
    if (e.key === "Escape") this.stepBack();
    else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      this.step(1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      this.step(-1);
    }
  };

  private onResize = () => this.resize();

  private bind() {
    const c = this.renderer.domElement;
    c.addEventListener("wheel", this.onWheel, { passive: false });
    c.addEventListener("pointerdown", this.onDown);
    c.addEventListener("pointermove", this.onMove);
    c.addEventListener("pointerup", this.onUp);
    c.addEventListener("pointerleave", this.onLeave);
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("resize", this.onResize);
  }

  private measure() {
    this.small = window.matchMedia(SMALL_QUERY).matches;
    this.portrait = this.small && window.innerWidth < window.innerHeight;
  }

  private resize() {
    this.measure();
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = w >= h ? 56 : 70;
    this.camera.updateProjectionMatrix();
  }

  // ---------- loop ----------

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.1, (now - (this.last || now)) / 1000);
    this.last = now;
    if (!this.active) return;

    const g = this.glide;
    if (g) {
      const t = g.dur <= 0 ? 1 : Math.min(1, (now - g.start) / g.dur);
      const lerp = (k: keyof Pose, e: number) => g.from[k] + (g.to[k] - g.from[k]) * e;
      if (g.intro) {
        const e = easeExpo(t);
        this.pose = { th: lerp("th", e), r: lerp("r", e), yaw: lerp("yaw", e), y: lerp("y", e), pitch: lerp("pitch", e) };
      } else {
        const c = easeCubic(t);
        this.pose = {
          th: lerp("th", easeQuart(t)),
          yaw: lerp("yaw", easeQuad(t)),
          r: lerp("r", c),
          y: lerp("y", c),
          pitch: lerp("pitch", c),
        };
      }
      if (t >= 1) this.glide = null;
    } else if (this.mode === "walk") {
      const th = this.reduced
        ? this.target
        : this.pose.th + (this.target - this.pose.th) * (1 - Math.exp(-dt / 0.36));
      this.pose = this.walkPose(th);
    }
    this.applyPose(this.pose);
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    const c = this.renderer.domElement;
    c.removeEventListener("wheel", this.onWheel);
    c.removeEventListener("pointerdown", this.onDown);
    c.removeEventListener("pointermove", this.onMove);
    c.removeEventListener("pointerup", this.onUp);
    c.removeEventListener("pointerleave", this.onLeave);
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("resize", this.onResize);
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh && o.geometry) o.geometry.dispose();
    });
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    c.remove();
  }
}
