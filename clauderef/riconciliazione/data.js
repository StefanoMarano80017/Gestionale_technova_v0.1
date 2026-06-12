/* ============================================================
   DATA — Matrice di Riconciliazione OdS ↔ Timesheet
   Deterministic mock for an R&D project. Two OdS versions,
   per-employee monthly budget (planned) vs actual (consuntivato),
   plus timesheet entries per cell for the slide-over detail.
   ============================================================ */
(function () {
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = mulberry32(20260611);
  const ri = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];

  const MONTHS = ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"];
  const MONTHS_FULL = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];

  /* Work packages = OdS budget lines (R&D flavour) */
  const WPS = [
    { code: "WP1.2", name: "Studio di fattibilità", color: "#4b54d6" },
    { code: "WP2.1", name: "Sviluppo prototipo", color: "#1f9d8f" },
    { code: "WP2.3", name: "Integrazione moduli", color: "#5a8de0" },
    { code: "WP3.1", name: "Sperimentazione", color: "#d39200" },
    { code: "WP4.2", name: "Validazione & QA", color: "#c0556e" },
    { code: "WP1.4", name: "Documentazione tecnica", color: "#8a7bd8" },
  ];

  const TASKS = {
    "WP1.2": ["Analisi stato dell'arte", "Definizione requisiti", "Studio architetturale"],
    "WP2.1": ["Implementazione core", "Refactor pipeline", "Setup ambiente", "Sviluppo API"],
    "WP2.3": ["Integrazione servizio auth", "Bus eventi", "Adapter legacy"],
    "WP3.1": ["Campagna sperimentale", "Raccolta metriche", "Tuning parametri"],
    "WP4.2": ["Test di regressione", "Audit qualità", "Collaudo end-to-end"],
    "WP1.4": ["Deliverable D1.4", "Stesura report", "Manuale tecnico"],
  };

  const ROLES = [
    {
      id: "ric", label: "Ricercatori", wps: ["WP1.2", "WP3.1", "WP1.4"],
      people: [
        { id: "ec", in: "EC", nm: "Elena Conti", title: "Senior Researcher" },
        { id: "mf", in: "MF", nm: "Marco Ferri", title: "Researcher" },
        { id: "sg", in: "SG", nm: "Sara Greco", title: "Research Fellow" },
      ],
    },
    {
      id: "dev", label: "Developer", wps: ["WP2.1", "WP2.3", "WP1.4"],
      people: [
        { id: "mr", in: "MR", nm: "Mario Rossi", title: "Tech Lead" },
        { id: "pb", in: "PB", nm: "Paolo Blu", title: "Backend Dev" },
        { id: "lv", in: "LV", nm: "Luigi Verdi", title: "Frontend Dev" },
      ],
    },
    {
      id: "qa", label: "QA & Design", wps: ["WP4.2", "WP2.3"],
      people: [
        { id: "fn", in: "FN", nm: "Francesca Neri", title: "Product Designer" },
        { id: "me", in: "ME", nm: "Marco Esposito", title: "QA Engineer" },
      ],
    },
  ];

  /* build one month cell for a person */
  function buildCell(roleWps, monthIdx) {
    const active = rng() > 0.10;
    if (!active) return { b: 0, b0: 0, a: 0, lines: [], entries: [] };

    // chosen WPs this month (1-2)
    const n = rng() > 0.45 ? 2 : 1;
    const chosen = [];
    while (chosen.length < n) { const w = pick(roleWps); if (!chosen.includes(w)) chosen.push(w); }

    // planned budget v2.1 (current) per line
    let b = 0; const lines = [];
    chosen.forEach((wp) => {
      const lb = ri(40, 95);
      lines.push({ wp, budget: lb });
      b += lb;
    });
    // v2.0 (alternate) — some lines differ
    let b0 = 0;
    lines.forEach((l) => {
      const changed = rng() > 0.62;
      l.budget0 = changed ? Math.max(20, l.budget + ri(-30, 30)) : l.budget;
      b0 += l.budget0;
    });

    // actual: around budget, with some overruns
    const factor = 0.78 + rng() * 0.5; // 0.78 – 1.28
    let a = Math.round(b * factor);

    // timesheet entries summing to actual, distributed over chosen WPs
    const entries = [];
    let remaining = a;
    const per = chosen.map(() => rng());
    const sum = per.reduce((x, y) => x + y, 0) || 1;
    chosen.forEach((wp, i) => {
      let portion = i === chosen.length - 1 ? remaining : Math.round((a * per[i]) / sum);
      portion = Math.max(0, portion); remaining -= portion;
      let left = portion; const k = ri(1, 3);
      for (let j = 0; j < k && left > 0; j++) {
        const h = j === k - 1 ? left : Math.max(2, Math.round(left / (k - j) + ri(-3, 3)));
        const hh = Math.min(left, Math.max(2, h)); left -= hh;
        const dd = ri(1, 27);
        entries.push({
          date: (monthIdx + 1) + "/" + ("0" + dd).slice(-2),
          day: dd,
          wp, task: pick(TASKS[wp]), hours: hh,
        });
      }
      if (left > 0 && entries.length) entries[entries.length - 1].hours += left;
    });
    entries.sort((x, y) => x.day - y.day);

    return { b, b0, a, lines, entries };
  }

  // assemble matrix
  const MATRIX = {}; // personId -> [12 cells]
  ROLES.forEach((role) => {
    role.people.forEach((p) => {
      MATRIX[p.id] = MONTHS.map((_, mi) => buildCell(role.wps, mi));
    });
  });

  /* status logic (audit traffic light): green in linea, amber lieve, red sforamento */
  function statusOf(actual, budget) {
    if (budget === 0 && actual === 0) return "none";
    if (budget === 0) return "extra"; // worked with no plan
    const r = actual / budget;
    if (r <= 1.001) return "ok";
    if (r <= 1.10) return "warn";
    return "hot";
  }

  /* split a monthly cell into 4 weeks (for "Mese" horizon) */
  function weekCells(cell) {
    if (cell.a === 0 && cell.b === 0) return [0, 1, 2, 3].map(() => ({ b: 0, b0: 0, a: 0, lines: [], entries: [] }));
    const weeks = [0, 1, 2, 3].map(() => ({ b: 0, b0: 0, a: 0, lines: [], entries: [] }));
    const splitB = (total, key) => {
      const w = [0.28, 0.27, 0.25, 0.20]; let rem = total;
      weeks.forEach((wk, i) => { const v = i === 3 ? rem : Math.round(total * w[i]); rem -= v; wk[key] += v; });
    };
    splitB(cell.b, "b"); splitB(cell.b0, "b0"); splitB(cell.a, "a");
    cell.entries.forEach((e) => { const wi = Math.min(3, Math.floor((e.day - 1) / 7)); weeks[wi].entries.push(e); });
    // per-week lines (proportional budget)
    weeks.forEach((wk, i) => {
      wk.lines = cell.lines.map((l) => ({ wp: l.wp, budget: Math.round(l.budget * [0.28, 0.27, 0.25, 0.20][i]), budget0: Math.round(l.budget0 * [0.28, 0.27, 0.25, 0.20][i]) }));
    });
    return weeks;
  }

  const VERSIONS = [
    { id: "v21", label: "v2.1", state: "Vigente", date: "12/03/2026" },
    { id: "v20", label: "v2.0", state: "Superata", date: "04/11/2025" },
    { id: "v13", label: "v1.3", state: "Archiviata", date: "18/06/2025" },
  ];

  const PROJECTS = [
    { code: "AX-12", name: "Piattaforma Nordpoint", active: true },
    { code: "RT-04", name: "Refactor Core Engine" },
    { code: "BN-21", name: "Onboarding Suite" },
  ];

  window.RECON = {
    MONTHS, MONTHS_FULL, WPS, ROLES, MATRIX, VERSIONS, PROJECTS,
    statusOf, weekCells, year: 2026,
  };
})();
