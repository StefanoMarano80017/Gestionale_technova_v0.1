/**
 * login-orbs.shader.ts
 *
 * Canvas 2D shader premium con:
 *   • Path multi-armonica (3 frequenze irrazionali per asse, motion non-periodica)
 *   • Motion blur cinematografico (accumulo frame via overlay semi-trasparente)
 *   • Film grain (texture a pellicola anti color-banding, aggiornata a ~12fps)
 *   • Micro-interazione mouse (campo repulsivo radiale con smoothstep)
 *   • Color morphing dinamico (oscillazione lenta dei canali RGB nel tempo)
 */

// Moltiplicatori di frequenza irrazionali → path quasi-periodici non ripetuti
const PHI = 1.6180339887;  // sezione aurea
const SQ3 = 1.7320508075;  // √3
const SQ5 = 2.2360679775;  // √5

// Palette ad alta saturazione [r, g, b]
const PALETTE: [number, number, number][] = [
  [  0, 110, 255],  // 0  Blu Elettrico
  [120,   0, 255],  // 1  Viola Neon
  [  0, 215, 255],  // 2  Cyan Neon
  [255,   0, 170],  // 3  Magenta Shocking
  [ 89, 205, 144],  // 4  Verde Acqua
  [255,  86,   7],  // 5  Arancio Fiamma
  [255, 190,  11],  // 6  Oro Ambra
  [195,   0, 255],  // 7  Viola Elettrico
];

export interface ShaderOrb {
  cx: number; cy: number;
  // Armonica primaria (freq × 1)
  ax: number;  ay: number;  phaseX: number;  phaseY: number;
  // Armonica secondaria (freq × PHI ≈ 1.618)
  ax2: number; ay2: number; phaseX2: number; phaseY2: number;
  // Armonica terziaria (freq × SQ3 ≈ 1.732)
  ax3: number; ay3: number; phaseX3: number; phaseY3: number;
  speed: number;
  radius: number;
  r: number; g: number; b: number;
  alpha: number;
}

export class LoginOrbsShader {
  private ctx: CanvasRenderingContext2D | null = null;
  private animFrameId = 0;
  private orbs: ShaderOrb[] = [];

  // ── Mouse interaction ────────────────────────────────────────────────────────
  // -2 = fuori canvas → distanza sempre > raggio d'influenza → nessuna forza
  private mouseNX = -2;
  private mouseNY = -2;
  private smoothMX = -2;
  private smoothMY = -2;

  // ── Film grain ────────────────────────────────────────────────────────────────
  private grainCanvas: HTMLCanvasElement | null = null;
  private grainCtx: CanvasRenderingContext2D | null = null;
  private lastGrainTick = -1;

  // ── Public API ────────────────────────────────────────────────────────────────

  public init(canvas: HTMLCanvasElement): boolean {
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    this.ctx = ctx;

    // Offscreen canvas 256×256 per il film grain (riutilizzato via drawImage tiling)
    this.grainCanvas = document.createElement('canvas');
    this.grainCanvas.width  = 256;
    this.grainCanvas.height = 256;
    this.grainCtx = this.grainCanvas.getContext('2d');
    this.refreshGrain();

    // Helper compatto per costruire un orb dalla palette
    const o = (
      cx: number, cy: number,
      ax: number,  ay: number,  pX: number,  pY: number,
      ax2: number, ay2: number, pX2: number, pY2: number,
      ax3: number, ay3: number, pX3: number, pY3: number,
      spd: number, rad: number, ci: number, alpha: number
    ): ShaderOrb => {
      const [r, g, b] = PALETTE[ci];
      return {
        cx, cy,
        ax, ay, phaseX: pX, phaseY: pY,
        ax2, ay2, phaseX2: pX2, phaseY2: pY2,
        ax3, ay3, phaseX3: pX3, phaseY3: pY3,
        speed: spd, radius: rad, r, g, b, alpha,
      };
    };

    this.orbs = [
      // ─── 1. MACRO LUCI ATMOSFERICHE — grandi, lente, profonde ──────────────────────────────────
      //        cx    cy    ax    ay    pX    pY    ax2   ay2   pX2   pY2   ax3   ay3   pX3   pY3   spd    rad   ci  alpha
      o( 0.28, 0.42,  0.12, 0.10, 0.00, 1.00,  0.06, 0.05, 1.62, 2.72,  0.04, 0.03, 3.14, 0.70,  0.020, 1.65,  0, 0.78 ),
      o( 0.73, 0.30,  0.10, 0.14, 2.00, 0.50,  0.05, 0.07, 0.87, 3.90,  0.03, 0.04, 1.73, 2.24,  0.016, 1.52,  1, 0.74 ),
      o( 0.50, 0.70,  0.14, 0.09, 1.00, 2.80,  0.07, 0.05, 3.62, 1.41,  0.03, 0.03, 5.06, 3.87,  0.014, 1.38,  2, 0.70 ),

      // ─── 2. ACCENTI DINAMICI — medi, fluidi, strutturali ────────────────────────────────────────
      o( 0.50, 0.50,  0.18, 0.15, 4.00, 2.50,  0.09, 0.08, 2.58, 4.05,  0.05, 0.04, 0.62, 1.19,  0.048, 0.76,  3, 0.62 ),
      o( 0.18, 0.26,  0.14, 0.18, 1.50, 3.10,  0.07, 0.09, 5.24, 1.73,  0.04, 0.05, 2.22, 4.61,  0.038, 0.66,  7, 0.68 ),
      o( 0.82, 0.74,  0.16, 0.13, 3.00, 1.50,  0.08, 0.07, 4.85, 2.58,  0.04, 0.03, 1.41, 5.18,  0.042, 0.62,  4, 0.66 ),
      o( 0.78, 0.34,  0.13, 0.17, 0.80, 4.20,  0.07, 0.09, 1.29, 0.79,  0.03, 0.05, 6.28, 3.49,  0.036, 0.56,  2, 0.62 ),
      o( 0.14, 0.67,  0.15, 0.12, 2.30, 0.90,  0.08, 0.06, 3.72, 4.97,  0.04, 0.03, 1.57, 2.09,  0.040, 0.53,  0, 0.62 ),

      // ─── 3. SCINTILLE NEON — piccole, velocissime, vivissime ────────────────────────────────────
      o( 0.42, 0.48,  0.22, 0.20, 1.00, 4.20,  0.12, 0.11, 1.62, 6.80,  0.07, 0.06, 4.34, 2.09,  0.180, 0.18,  2, 0.85 ),
      o( 0.60, 0.38,  0.20, 0.26, 5.10, 2.20,  0.11, 0.14, 8.26, 3.55,  0.06, 0.08, 2.72, 7.14,  0.220, 0.14,  6, 0.80 ),
      o( 0.50, 0.65,  0.26, 0.18, 3.30, 0.80,  0.14, 0.09, 5.35, 1.29,  0.08, 0.05, 0.90, 4.47,  0.160, 0.21,  3, 0.86 ),
      o( 0.35, 0.55,  0.24, 0.22, 2.70, 5.60,  0.12, 0.11, 4.37, 0.97,  0.07, 0.06, 7.07, 3.22,  0.195, 0.16,  4, 0.80 ),
      o( 0.65, 0.55,  0.18, 0.24, 4.80, 1.40,  0.09, 0.12, 7.78, 2.28,  0.05, 0.07, 3.88, 5.56,  0.210, 0.13,  5, 0.84 ),
    ];

    this.animFrameId = requestAnimationFrame(this.draw);
    return true;
  }

  /** Aggiorna la posizione del mouse in pixel relativi al canvas. */
  public onMouseMove(x: number, y: number): void {
    if (!this.ctx) return;
    this.mouseNX = x / this.ctx.canvas.width;
    this.mouseNY = y / this.ctx.canvas.height;
  }

  /** Disattiva la forza repulsiva quando il cursore lascia il canvas. */
  public onMouseLeave(): void {
    this.mouseNX = -2;
    this.mouseNY = -2;
  }

  public destroy(): void {
    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    this.ctx       = null;
    this.grainCanvas = null;
    this.grainCtx  = null;
  }

  // ── Private ───────────────────────────────────────────────────────────────────

  /** Genera una nuova texture di rumore monocromatico 256×256. */
  private refreshGrain(): void {
    const gc = this.grainCtx;
    if (!gc) return;
    const sz = 256;
    const id = gc.createImageData(sz, sz);
    const d  = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const v  = (Math.random() * 255) | 0;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255; // alpha pieno; l'opacità globale è gestita in draw via globalAlpha
    }
    gc.putImageData(id, 0, 0);
  }

  private readonly draw = (ts: number): void => {
    const ctx = this.ctx;
    if (!ctx) return;

    const { width: w, height: h } = ctx.canvas;
    const t = ts * 0.001;

    // ── MOTION BLUR ─────────────────────────────────────────────────────────────
    // Overlay semi-trasparente invece di clear: i frame precedenti persistono
    // depotenziati, generando scie luminose dietro gli orb veloci.
    // Alpha più basso = scie più lunghe (0.85 max), più alto = più brevi (0.96 min).
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(10, 11, 20, 0.92)';
    ctx.fillRect(0, 0, w, h);

    // ── MOUSE SMOOTH ────────────────────────────────────────────────────────────
    // Snap immediato se il mouse entra da off-screen (delta > 0.5) per evitare
    // che la forza "viaggio" lentamente dal bordo; lerp morbido in caso normale.
    const dMX = this.mouseNX - this.smoothMX;
    const dMY = this.mouseNY - this.smoothMY;
    if (Math.abs(dMX) > 0.5 || Math.abs(dMY) > 0.5) {
      this.smoothMX = this.mouseNX;
      this.smoothMY = this.mouseNY;
    } else {
      this.smoothMX += dMX * 0.10;
      this.smoothMY += dMY * 0.10;
    }

    // ── DRAW ORBS ────────────────────────────────────────────────────────────────
    ctx.globalCompositeOperation = 'screen';

    for (const orb of this.orbs) {
      // Traiettoria multi-armonica: tre componenti a frequenze irrazionali tra loro
      let nx = orb.cx
        + Math.sin(t * orb.speed               + orb.phaseX ) * orb.ax
        + Math.sin(t * orb.speed * PHI         + orb.phaseX2) * orb.ax2
        + Math.cos(t * orb.speed * SQ3         + orb.phaseX3) * orb.ax3;

      let ny = orb.cy
        + Math.cos(t * orb.speed * 1.3709      + orb.phaseY ) * orb.ay
        + Math.cos(t * orb.speed * SQ5         + orb.phaseY2) * orb.ay2
        + Math.sin(t * orb.speed * PHI * 0.618 + orb.phaseY3) * orb.ay3;

      // ── MICRO-INTERAZIONE MOUSE ──────────────────────────────────────────────
      // Campo repulsivo radiale: intensità → 0 al bordo del raggio, massima al centro.
      const INFLUENCE_R = 0.18;  // 18% della dimensione canvas
      const REPULSE_S   = 0.055; // offset massimo (5.5% del canvas)
      const mdx   = nx - this.smoothMX;
      const mdy   = ny - this.smoothMY;
      const mdist = Math.hypot(mdx, mdy);
      if (mdist < INFLUENCE_R && mdist > 0.001) {
        const u      = 1 - mdist / INFLUENCE_R;
        const smooth = u * u * (3 - 2 * u); // smoothstep C¹
        const force  = smooth * REPULSE_S;
        nx += (mdx / mdist) * force;
        ny += (mdy / mdist) * force;
      }

      const x = nx * w;
      const y = ny * h;

      // Pulsazione energetica (più marcata nelle scintille rapide)
      const isSpark = orb.radius < 0.3;
      const pulsed  = 1 + Math.sin(t * orb.speed * (isSpark ? 4.5 : 2.2) + orb.phaseX) * (isSpark ? 0.14 : 0.06);
      const rad     = Math.max(w, h) * orb.radius * pulsed;

      // ── COLOR MORPHING ───────────────────────────────────────────────────────
      // Ogni canale oscilla ±18 punti su frequenze irrazionali distinte:
      // il colore ruota lentamente verso le tinte adiacenti nella palette.
      const M  = 18;
      const cr = Math.max(0, Math.min(255, orb.r + Math.round(Math.sin(t * 0.05               + orb.phaseX ) * M)));
      const cg = Math.max(0, Math.min(255, orb.g + Math.round(Math.cos(t * 0.05 * PHI         + orb.phaseY ) * M)));
      const cb = Math.max(0, Math.min(255, orb.b + Math.round(Math.sin(t * 0.05 * SQ3         + orb.phaseX2) * M)));

      // Gradiente radiale a 5 stop per una transizione di glow omogenea
      const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0,    `rgba(${cr},${cg},${cb},${orb.alpha})`);
      grad.addColorStop(0.15, `rgba(${cr},${cg},${cb},${+(orb.alpha * 0.75).toFixed(3)})`);
      grad.addColorStop(0.40, `rgba(${cr},${cg},${cb},${+(orb.alpha * 0.30).toFixed(3)})`);
      grad.addColorStop(0.70, `rgba(${cr},${cg},${cb},${+(orb.alpha * 0.07).toFixed(3)})`);
      grad.addColorStop(1,    `rgba(${cr},${cg},${cb},0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // ── FILM GRAIN ───────────────────────────────────────────────────────────────
    // Pattern di rumore monocromatico aggiornato a ~12 fps (ogni 80 ms) tramite
    // timestamp reale: framerate-indipendente e dal look pellicola cinematografica.
    ctx.globalCompositeOperation = 'source-over';
    if (this.grainCanvas) {
      const grainTick = (ts / 80) | 0;
      if (grainTick !== this.lastGrainTick) {
        this.lastGrainTick = grainTick;
        this.refreshGrain();
      }
      ctx.globalAlpha = 0.018; // 1.8%: impercettibile ma amalgama i gradienti
      const gs = 256;
      for (let gx = 0; gx < w; gx += gs) {
        for (let gy = 0; gy < h; gy += gs) {
          ctx.drawImage(this.grainCanvas, gx, gy);
        }
      }
      ctx.globalAlpha = 1.0;
    }

    this.animFrameId = requestAnimationFrame(this.draw);
  };
}
