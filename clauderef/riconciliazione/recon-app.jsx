/* ============================================================
   APP — Matrice di Riconciliazione OdS ↔ Timesheet
   Pivot: dipendenti per ruolo (righe) × periodo (colonne).
   Budget (OdS) vs Actual (timesheet) con delta a semaforo.
   Click cella → CellDetail slide-over. Toggle simulazione versioni.
   ============================================================ */
const { useState: uS, useMemo: uM, useRef: uR, useEffect: uE, useCallback: uC } = React;
const R = window.RECON;
const CUR_MONTH = 5; // Giugno 2026 (oggi)

function useOutside(onClose) {
  const ref = uR(null);
  uE(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onClose]);
  return ref;
}

/* normalize a raw cell for the active OdS version */
function normCell(raw, activeV) {
  const useAlt = activeV !== "v21";
  const b = useAlt ? raw.b0 : raw.b;
  const bOther = useAlt ? raw.b : raw.b0;
  const lines = raw.lines.map((l) => ({ wp: l.wp, budget: useAlt ? l.budget0 : l.budget, budget0: useAlt ? l.budget : l.budget0 }));
  return { b, b0: bOther, a: raw.a, lines, entries: raw.entries };
}

/* ---------- toolbar selects ---------- */
function ProjectSelect({ value, onChange }) {
  const [open, setOpen] = uS(false);
  const ref = useOutside(() => setOpen(false));
  return (
    <div className="ctrl-field">
      <span className="lab">Progetto</span>
      <div className="rel" ref={ref}>
        <button className={"select" + (open ? " active" : "")} onClick={() => setOpen((v) => !v)}>
          <Ico name="folder" className="lead" />
          <span className="code">{value.code}</span>
          <span className="nm">{value.name}</span>
          <Ico name="chevron-down" className="chev" />
        </button>
        {open && (
          <div className="pop">
            <div className="pop-head">Progetti</div>
            <div className="pop-list">
              {R.PROJECTS.map((p) => (
                <div key={p.code} className={"opt" + (p.code === value.code ? " sel" : "")} onClick={() => { onChange(p); setOpen(false); }}>
                  <span className="code">{p.code}</span>
                  <span className="nm">{p.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function VersionSelect({ value, onChange }) {
  const [open, setOpen] = uS(false);
  const ref = useOutside(() => setOpen(false));
  return (
    <div className="ctrl-field">
      <span className="lab">Versione OdS</span>
      <div className="rel" ref={ref}>
        <button className={"select" + (open ? " active" : "")} onClick={() => setOpen((v) => !v)}>
          <Ico name="layers" className="lead" />
          <span className="vbadge">{value.label}</span>
          <span className="vstate">{value.state}</span>
          <Ico name="chevron-down" className="chev" />
        </button>
        {open && (
          <div className="pop">
            <div className="pop-head">Ordine di Servizio</div>
            <div className="pop-list">
              {R.VERSIONS.map((v) => (
                <div key={v.id} className={"opt" + (v.id === value.id ? " sel" : "")} onClick={() => { onChange(v); setOpen(false); }}>
                  <span className="vbadge">{v.label}</span>
                  <span className="nm">{v.state}</span>
                  <span className="vstate tnum">{v.date}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- delta chip ---------- */
function deltaChip(status, delta, a) {
  if (status === "extra") return <span className="delta"><Ico name="arrow-up" />+{a}h</span>;
  if (status === "ok") return <span className="delta">{delta === 0 ? <Ico name="check" /> : null}{delta !== 0 ? (delta > 0 ? "+" : "") + delta + "h" : "in linea"}</span>;
  return <span className="delta"><Ico name="arrow-up" />+{delta}h</span>;
}

/* ---------- pivot cell ---------- */
function PCell({ raw, activeV, sim, isCur, selected, onClick }) {
  const c = normCell(raw, activeV);
  if (c.a === 0 && c.b === 0) return <div className={"pcell none" + (isCur ? " cur" : "")}><span className="dash">·</span></div>;
  const status = R.statusOf(c.a, c.b);
  const delta = c.a - c.b;
  const budgetChanged = sim && c.b !== c.b0;
  return (
    <div className={"pcell " + status + (isCur ? " cur" : "") + (selected ? " sel" : "")} onClick={onClick}>
      <span className="accent" />
      {budgetChanged && <span className="simtag">Δ</span>}
      <div className="row1">
        <span className="a tnum">{c.a}</span>
        <span className="sl">/</span>
        {budgetChanged ? <span className="bwas tnum">{c.b0}</span> : null}
        <span className="b tnum">{c.b}h</span>
      </div>
      {deltaChip(status, delta, c.a)}
    </div>
  );
}

/* ---------- aggregate helper ---------- */
function aggCells(cells) {
  let a = 0, b = 0;
  cells.forEach((c) => { a += c.a; b += c.b; });
  return { a, b };
}
function statusClass(a, b) { const s = R.statusOf(a, b); return s === "ok" ? "c-ok" : s === "warn" ? "c-warn" : s === "hot" ? "c-hot" : "c-muted"; }

function App() {
  const [theme, setTheme] = uS("light");
  const [project, setProject] = uS(R.PROJECTS[0]);
  const [version, setVersion] = uS(R.VERSIONS[0]);
  const [horizon, setHorizon] = uS("anno"); // anno | mese
  const [selMonth, setSelMonth] = uS(CUR_MONTH);
  const [sim, setSim] = uS(false);
  const [collapsed, setCollapsed] = uS(new Set());
  const [sel, setSel] = uS(null);       // {personId, colKey}
  const [detail, setDetail] = uS(null);

  uE(() => { document.documentElement.setAttribute("data-theme", theme); document.querySelector(".recon").setAttribute("data-theme", theme); }, [theme]);

  const activeV = version.id;
  const fromVersion = activeV === "v21" ? R.VERSIONS[1] : R.VERSIONS[0];

  /* columns */
  const cols = uM(() => {
    if (horizon === "anno") {
      return R.MONTHS.map((m, i) => ({ key: "m" + i, label: m, sub: String(R.year).slice(2), monthIdx: i, cur: i === CUR_MONTH }));
    }
    return [0, 1, 2, 3].map((w) => ({ key: "w" + w, label: "S" + (w + 1), sub: "sett", week: w, cur: false }));
  }, [horizon]);

  /* raw cell getter for a person + column */
  const getRaw = uC((personId, col) => {
    if (horizon === "anno") return R.MATRIX[personId][col.monthIdx];
    return R.weekCells(R.MATRIX[personId][selMonth])[col.week];
  }, [horizon, selMonth]);

  const periodLabelFor = (col) => horizon === "anno"
    ? R.MONTHS_FULL[col.monthIdx] + " " + R.year
    : "Settimana " + (col.week + 1) + " · " + R.MONTHS_FULL[selMonth] + " " + R.year;

  const toggleGrp = (id) => setCollapsed((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const openCell = (person, role, col) => {
    const raw = getRaw(person.id, col);
    const c = normCell(raw, activeV);
    if (c.a === 0 && c.b === 0) return;
    setSel({ personId: person.id, colKey: col.key });
    setDetail({ person, role, periodLabel: periodLabelFor(col), periodKind: horizon, project, version, cell: c, sim, fromVersion });
  };
  const closeDetail = () => { setDetail(null); setSel(null); };

  /* grand totals per column */
  const colTotals = cols.map((col) => {
    let a = 0, b = 0;
    R.ROLES.forEach((role) => role.people.forEach((p) => { const c = normCell(getRaw(p.id, col), activeV); a += c.a; b += c.b; }));
    return { a, b };
  });
  const grand = colTotals.reduce((acc, t) => ({ a: acc.a + t.a, b: acc.b + t.b }), { a: 0, b: 0 });

  const peopleCount = R.ROLES.reduce((n, r) => n + r.people.length, 0);

  return (
    <div className="app">
      <div className="page-head">
        <span className="home"><Ico name="home" /></span>
        <Ico name="angle-right" className="sep" />
        <span className="seg">Controllo di gestione</span>
        <Ico name="angle-right" className="sep" />
        <span className="crumb">Matrice di Riconciliazione</span>
        <span className="spacer" />
        <span className="hint"><Ico name="info" style={{ fontSize: 13 }} />Clicca una cella per il dettaglio timesheet</span>
      </div>

      <div className="frame">
        <div className="strip">
          <span className="title">Riconciliazione OdS ↔ Timesheet</span>
          <span className="spacer" />
          <div className="legend">
            <span className="lg"><span className="sw" style={{ background: "var(--ok)" }} />In linea</span>
            <span className="lg"><span className="sw" style={{ background: "var(--warn)" }} />Lieve</span>
            <span className="lg"><span className="sw" style={{ background: "var(--hot)" }} />Sforamento</span>
          </div>
        </div>

        {/* ---------- control header ---------- */}
        <div className="ctrl">
          <ProjectSelect value={project} onChange={setProject} />
          <VersionSelect value={version} onChange={setVersion} />
          <div className="ctrl-field">
            <span className="lab">Orizzonte</span>
            <div className="seg">
              <button className={horizon === "mese" ? "on" : ""} onClick={() => setHorizon("mese")}><Ico name="calendar" />Mese</button>
              <button className={horizon === "anno" ? "on" : ""} onClick={() => setHorizon("anno")}>Anno</button>
            </div>
          </div>
          {horizon === "mese" && (
            <div className="ctrl-field">
              <span className="lab">Mese</span>
              <div className="stepper">
                <button onClick={() => setSelMonth((m) => (m + 11) % 12)}><Ico name="chevron-left" /></button>
                <span className="mlabel">{R.MONTHS_FULL[selMonth]} {R.year}</span>
                <button onClick={() => setSelMonth((m) => (m + 1) % 12)}><Ico name="chevron-right" /></button>
              </div>
            </div>
          )}

          <span className="spacer" />

          <div className="ctrl-field">
            <span className="lab" style={{ opacity: 0 }}>·</span>
            <button className={"sim-toggle" + (sim ? " on" : "")} onClick={() => setSim((s) => !s)}>
              <Ico name="swap" className="lead" />
              <span className="ttx">
                <span className="t1">Modalità Simulazione</span>
                <span className="t2">{sim ? version.label + " vs " + fromVersion.label : "Confronta versioni OdS"}</span>
              </span>
              <span className="switch"><span className="knob" /></span>
            </button>
          </div>
          <div className="ctrl-field">
            <span className="lab" style={{ opacity: 0 }}>·</span>
            <button className="ibtn" title="Esporta riconciliazione"><Ico name="download" /></button>
          </div>
          <div className="ctrl-field">
            <span className="lab" style={{ opacity: 0 }}>·</span>
            <div className="theme-toggle">
              <button className={theme === "light" ? "on" : ""} onClick={() => setTheme("light")}><Ico name="sun" /></button>
              <button className={theme === "dark" ? "on" : ""} onClick={() => setTheme("dark")}><Ico name="moon" /></button>
            </div>
          </div>
        </div>

        {sim && (
          <div className="sim-banner">
            <Ico name="swap" />
            <span>Simulazione attiva — budget mostrato per <span className="vchip">{version.label}</span> <span className="arrow">confrontato con</span> <span className="vchip" style={{ background: "var(--muted)" }}>{fromVersion.label}</span>. Le celle con <b>Δ</b> hanno un budget OdS modificato tra le due versioni.</span>
          </div>
        )}

        {/* ---------- pivot ---------- */}
        <div className="mtx-wrap">
          <div className="scroller">
            <div className="grid" style={{ "--col-w": "236px", "--cell-w": (horizon === "anno" ? 110 : 150) + "px", "--tot-w": "118px" }}>
              {/* header */}
              <div className="head-row">
                <div className="corner">
                  <span className="rl">Risorsa / Ruolo</span>
                  <span className="rc tnum">{peopleCount}</span>
                </div>
                {cols.map((col) => (
                  <div key={col.key} className={"mhead" + (col.cur ? " cur" : "")}>
                    <span className="mn">{col.label}</span>
                    <span className="my">{col.sub}</span>
                  </div>
                ))}
                <div className="thead">Totale</div>
              </div>

              {/* role groups */}
              {R.ROLES.map((role) => {
                const isColl = collapsed.has(role.id);
                // group totals per column
                const gTot = cols.map((col) => {
                  let a = 0, b = 0;
                  role.people.forEach((p) => { const c = normCell(getRaw(p.id, col), activeV); a += c.a; b += c.b; });
                  return { a, b };
                });
                const gGrand = gTot.reduce((acc, t) => ({ a: acc.a + t.a, b: acc.b + t.b }), { a: 0, b: 0 });
                const roleColor = R.WPS.find((w) => w.code === role.wps[0]).color;
                return (
                  <React.Fragment key={role.id}>
                    <div className={"grp-row" + (isColl ? " collapsed" : "")} onClick={() => toggleGrp(role.id)}>
                      <div className="grp-name">
                        <Ico name="chevron-down" className="chev" />
                        <span className="dot" style={{ background: roleColor }} />
                        <span className="gl">{role.label}</span>
                        <span className="gc tnum">{role.people.length}</span>
                      </div>
                      {gTot.map((t, i) => (
                        <div key={i} className="gcell">
                          <span className={"gv " + statusClass(t.a, t.b)}>{t.a}<span style={{ color: "var(--faint)" }}>/{t.b}</span></span>
                        </div>
                      ))}
                      <div className="gtot">
                        <span className={"gv " + statusClass(gGrand.a, gGrand.b)}>{gGrand.a}<span style={{ color: "var(--faint)", fontWeight: 400 }}> / {gGrand.b}h</span></span>
                      </div>
                    </div>

                    {!isColl && role.people.map((p) => {
                      const rowCells = cols.map((col) => normCell(getRaw(p.id, col), activeV));
                      const rt = aggCells(rowCells);
                      const rStatus = R.statusOf(rt.a, rt.b);
                      const barColor = rStatus === "ok" ? "var(--ok)" : rStatus === "warn" ? "var(--warn)" : rStatus === "hot" ? "var(--hot)" : "var(--primary)";
                      const fillPct = rt.b > 0 ? Math.min(100, Math.round((rt.a / rt.b) * 100)) : 100;
                      return (
                        <div className="prow" key={p.id}>
                          <div className="res-cell">
                            <span className="av">{p.in}</span>
                            <span className="who">
                              <span className="nm">{p.nm}</span>
                              <span className="ti">{p.title}</span>
                            </span>
                          </div>
                          {cols.map((col) => (
                            <PCell key={col.key} raw={getRaw(p.id, col)} activeV={activeV} sim={sim}
                              isCur={col.cur}
                              selected={sel && sel.personId === p.id && sel.colKey === col.key}
                              onClick={() => openCell(p, role, col)} />
                          ))}
                          <div className="tot-cell">
                            <div className="trow">
                              <span className={"a tnum c-" + (rStatus === "ok" ? "ok" : rStatus === "warn" ? "warn" : rStatus === "hot" ? "hot" : "muted")}>{rt.a}</span>
                              <span className="b tnum">/ {rt.b}h</span>
                            </div>
                            <div className="pbar"><i style={{ width: fillPct + "%", background: barColor }} /></div>
                          </div>
                        </div>
                      );
                    })}
                  </React.Fragment>
                );
              })}

              {/* grand total footer */}
              <div className="foot-row">
                <div className="foot-name">Totale progetto</div>
                {colTotals.map((t, i) => (
                  <div key={i} className="fcell">
                    <span className={"fv " + statusClass(t.a, t.b)}>{t.a}</span>
                    <span className="fd" style={{ color: "var(--faint)" }}>/ {t.b}</span>
                  </div>
                ))}
                <div className="ftot">
                  <span className={statusClass(grand.a, grand.b)}>{grand.a}</span>
                  <span style={{ color: "var(--faint)", fontWeight: 400 }}>/ {grand.b}h</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {detail && <CellDetail detail={detail} onClose={closeDetail} />}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
