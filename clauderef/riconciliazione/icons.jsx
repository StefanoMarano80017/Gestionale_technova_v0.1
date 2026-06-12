/* ============================================================
   ICONS — inline SVG (Lucide-style), no icon-font dependency.
   Sized at 1em so font-size on the wrapper drives icon size.
   ============================================================ */
const RICONS = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5.5 9.5V20h13V9.5" /></>,
  "angle-right": <path d="M9 5l7 7-7 7" />,
  "chevron-down": <path d="M5 9l7 7 7-7" />,
  "chevron-right": <path d="M9 5l7 7-7 7" />,
  "chevron-left": <path d="M15 5l-7 7 7 7" />,
  folder: <path d="M3.5 7a1.8 1.8 0 0 1 1.8-1.8h3.1a1.8 1.8 0 0 1 1.3.6L11.8 7h6.9A1.8 1.8 0 0 1 20.5 8.8v8.4a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8z" />,
  calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /></>,
  layers: <><path d="M12 3 3 7.5l9 4.5 9-4.5z" /><path d="M3 12.5 12 17l9-4.5M3 16.5 12 21l9-4.5" /></>,
  swap: <><path d="M16 3l4 4-4 4" /><path d="M20 7H8" /><path d="M8 21l-4-4 4-4" /><path d="M4 17h12" /></>,
  times: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M5 12.5l4.5 4.5L19 6.5" />,
  alert: <><path d="M12 3.5 21.5 20H2.5z" /><path d="M12 10v4.5M12 17.4v.1" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  "file-text": <><path d="M6 3h7l5 5v13H6z" /><path d="M13 3v5h5M9 13h6M9 16.5h6" /></>,
  "arrow-up": <path d="M12 19V5M6 11l6-6 6 6" />,
  "arrow-down": <path d="M12 5v14M6 13l6 6 6-6" />,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 8v.1" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-3.7-3.7" /></>,
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M3.6 19a5.4 5.4 0 0 1 10.8 0" /><path d="M16 5.2a3 3 0 0 1 0 5.6M20.4 19a5 5 0 0 0-3.4-4.7" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8" /></>,
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z" />,
  download: <><path d="M12 3v12M7 10l5 5 5-5" /><path d="M4 20h16" /></>,
  filter: <path d="M3.5 5h17l-6.5 7.5V20l-4-2v-5.5z" />,
  "ellipsis-v": <><circle cx="12" cy="5" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="12" cy="19" r="1.5" /></>,
  equals: <path d="M5 9h14M5 15h14" />,
  pin: <path d="M9 3h6l-1 6 3 3v2h-5v5l-1 2-1-2v-5H4v-2l3-3z" />,
};
const RFILLED = new Set(["ellipsis-v"]);

function Ico({ name, className, style }) {
  const filled = RFILLED.has(name);
  return (
    <i className={"ic" + (className ? " " + className : "")} style={style} aria-hidden="true">
      <svg viewBox="0 0 24 24"
        fill={filled ? "currentColor" : "none"}
        stroke={filled ? "none" : "currentColor"}
        strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        {RICONS[name] || null}
      </svg>
    </i>
  );
}

Object.assign(window, { Ico });
