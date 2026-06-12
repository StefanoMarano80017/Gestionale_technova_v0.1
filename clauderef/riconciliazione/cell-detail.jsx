/* ============================================================
   CellDetail — slide-over with the timesheet detail for one cell
   (employee × period). Audit-oriented: OdS budget lines vs the
   actual logged entries, with reconciliation total + verdict.
   ============================================================ */
const { useEffect: cdEffect } = React;

function wpInfo(code) { return window.RECON.WPS.find((w) => w.code === code) || { name: code, color: "#888" }; }

function CellDetail({ detail, onClose }) {
  cdEffect(() => {
    const k = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);

  if (!detail) return null;
  const { person, role, periodLabel, periodKind, project, version, cell, sim, fromVersion } = detail;
  const { b, b0, a, lines, entries } = cell;
  const delta = a - b;
  const status = window.RECON.statusOf(a, b);
  const pct = b > 0 ? Math.round((a / b) * 100) : null;
  const budgetDiff = b - b0; // current vs alternate version

  const statKind = status === "ok" ? "delta-ok" : status === "warn" ? "delta-warn" : status === "hot" ? "delta-hot" : "delta-extra";
  const noteKind = status === "ok" ? "ok" : status === "warn" ? "warn" : status === "hot" ? "hot" : "ok";
  const verdict =
    status === "ok" ? "Consuntivo in linea con l'OdS" :
    status === "warn" ? "Lieve sforamento (" + (pct - 100) + "% oltre piano)" :
    status === "hot" ? "Sforamento rispetto all'OdS (+" + (pct - 100) + "%)" :
    "Ore senza copertura a piano OdS";

  return (
    <React.Fragment>
      <div className="scrim" onClick={onClose} />
      <aside className="slideover" role="dialog" aria-label="Dettaglio cella">
        <div className="so-head">
          <div className="so-top">
            <span className="so-av">{person.in}</span>
            <div className="so-id">
              <div className="nm">{person.nm}</div>
              <div className="ti">{person.title} · {role.label}</div>
            </div>
            <button className="so-close" onClick={onClose} title="Chiudi (Esc)"><Ico name="times" /></button>
          </div>
          <div className="so-ctx">
            <span className="so-chip"><Ico name="folder" /><span className="code">{project.code}</span></span>
            <span className="so-chip"><Ico name="calendar" />{periodLabel}</span>
            <span className="so-chip ver"><Ico name="layers" />OdS {version.label}</span>
          </div>
        </div>

        <div className="so-body">
          <div className="so-stats">
            <div className="stat">
              <div className="k">Budget OdS</div>
              <div className="v">{b}<span className="u">h</span></div>
            </div>
            <div className="stat">
              <div className="k">Consuntivo</div>
              <div className="v">{a}<span className="u">h</span></div>
            </div>
            <div className={"stat " + statKind}>
              <div className="k">Delta</div>
              <div className="v">{delta > 0 ? "+" : ""}{delta}<span className="u">h</span></div>
            </div>
          </div>

          {sim && budgetDiff !== 0 && (
            <div style={{ marginTop: -10, marginBottom: 20, display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--primary-text)" }}>
              <Ico name="swap" style={{ fontSize: 14 }} />
              <span>In <b>{fromVersion.label}</b> il budget era <b className="mono">{b0}h</b> · variazione <b className="mono">{budgetDiff > 0 ? "+" : ""}{budgetDiff}h</b> verso {version.label}</span>
            </div>
          )}

          <div className="so-section">Righe OdS · piano <span className="ln" /></div>
          {lines.length === 0 && <div style={{ fontSize: 12, color: "var(--faint)", padding: "4px 2px 14px" }}>Nessuna riga pianificata in questo periodo.</div>}
          {lines.map((l, i) => {
            const w = wpInfo(l.wp);
            return (
              <div key={i} className="line-row">
                <span className="sw" style={{ background: w.color }} />
                <span className="lc">{l.wp}</span>
                <span className="ln2">{w.name}</span>
                {sim && l.budget0 !== l.budget && <span className="bwas mono" style={{ marginRight: 2 }}>{l.budget0}</span>}
                <span className="bh">{l.budget}<span className="un"> h</span></span>
              </div>
            );
          })}

          <div className="so-section" style={{ marginTop: 22 }}>Timesheet · consuntivo<span className="ln" /><span style={{ color: "var(--muted)", letterSpacing: 0, textTransform: "none", fontFamily: "IBM Plex Mono" }}>{entries.length} voci</span></div>
          {entries.length === 0 && <div style={{ fontSize: 12, color: "var(--faint)", padding: "4px 2px" }}>Nessuna ora rendicontata.</div>}
          {entries.map((e, i) => {
            const w = wpInfo(e.wp);
            return (
              <div key={i} className="entry">
                <span className="date tnum">{e.date}</span>
                <span className="wp" style={{ background: w.color }}>{e.wp}</span>
                <span className="tk">{e.task}</span>
                <span className="hh">{e.hours}<span className="un">h</span></span>
              </div>
            );
          })}
        </div>

        <div className="so-foot">
          <div className="tot">
            <span className="k">Tot. consuntivo</span>
            <span className={"v c-" + (status === "ok" ? "ok" : status === "warn" ? "warn" : status === "hot" ? "hot" : "muted")}>{a} h</span>
          </div>
          <span className="spacer" />
          <div className={"so-note " + noteKind}>
            <Ico name={status === "ok" ? "check" : "alert"} />
            <span>{verdict}</span>
          </div>
        </div>
      </aside>
    </React.Fragment>
  );
}

Object.assign(window, { CellDetail });
