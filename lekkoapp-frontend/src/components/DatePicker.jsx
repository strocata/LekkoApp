import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { pad2, toDateInput } from "../taskUtils.js";
import { usePopover } from "./usePopover.js";

// Calendar drop-down in the app's style (the native date popup can't be styled).
//
//   <DatePicker id="due" value="2026-12-20" onChange={setDue} min="2026-12-14" />
//
// value / min / onChange all use "YYYY-MM-DD" strings ("" = no date), same as <input type="date">.
// Keyboard: ←/→ day, ↑/↓ week, PageUp/PageDown month, Enter pick, Esc close.

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const parse = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
const addMonths = (date, n) => {
  // Keep the day, but clamp it (Jan 31 + 1 month -> Feb 28, not Mar 3).
  const last = new Date(date.getFullYear(), date.getMonth() + n + 1, 0).getDate();
  return new Date(date.getFullYear(), date.getMonth() + n, Math.min(date.getDate(), last));
};
const today = () => {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
};

// 6 weeks x 7 days, starting on the Monday on/before the 1st of the month.
function monthGrid(month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = addDays(first, -((first.getDay() + 6) % 7));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export default function DatePicker({ id, value, onChange, min, placeholder = "No date" }) {
  const buttonRef = useRef(null);
  const popupRef = useRef(null);
  const popover = usePopover(buttonRef, popupRef);
  // Two separate things:
  // `cursor` = the highlighted day (mouse hover or keyboard)
  // `view`   = which month is on screen. Hovering never changes it, otherwise pointing at
  //            a grey next-month day would flip the month under the mouse again and again.
  const [cursor, setCursor] = useState(today);
  const [view, setView] = useState(today);

  // Keyboard moves can leave the month, so the view follows the cursor there.
  function moveCursor(date) {
    setCursor(date);
    setView(date);
  }

  const selected = value ? parse(value) : null;
  const minDate = min ? parse(min) : null;
  const isDisabled = (d) => minDate && d < minDate;

  function openCalendar() {
    moveCursor(selected ?? today());
    popover.show({ height: 340, width: 304 });
  }

  function pick(date) {
    if (date && isDisabled(date)) return;
    onChange(date ? toDateInput(date) : "");
    popover.hide();
    buttonRef.current.focus();
  }

  function handleKeyDown(e) {
    if (!popover.open) {
      if (["ArrowDown", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openCalendar();
      }
      return;
    }
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (moves[e.key]) {
      e.preventDefault();
      moveCursor(addDays(cursor, moves[e.key]));
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      moveCursor(addMonths(cursor, e.key === "PageUp" ? -1 : 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(cursor);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation(); // close only the calendar, not the modal
      popover.hide();
    } else if (e.key === "Tab") {
      popover.hide();
    }
  }

  const t = today();
  const same = (a, b) => a && b && a.getTime() === b.getTime();
  const label = selected
    ? selected.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })
    : placeholder;

  // Quick picks under the grid.
  const shortcuts = [
    ["Today", t],
    ["Tomorrow", addDays(t, 1)],
    ["+1 week", addDays(t, 7)],
  ];

  // Buttons inside the popup must not steal focus from the main button (keyboard keeps working).
  const keepFocus = (e) => e.preventDefault();

  return (
    <>
      <button
        id={id}
        ref={buttonRef}
        type="button"
        className={`select date-btn ${popover.open ? "open" : ""} ${selected ? "" : "empty"}`}
        aria-haspopup="dialog"
        aria-expanded={popover.open}
        onClick={() => (popover.open ? popover.hide() : openCalendar())}
        onKeyDown={handleKeyDown}
      >
        <span className="opt-text">{label}</span>
        <CalendarGlyph />
      </button>

      {popover.open &&
        createPortal(
          <div ref={popupRef} className="cal" role="dialog" aria-label="Choose date" style={popover.pos} onMouseDown={keepFocus}>
            <div className="cal-head">
              <button type="button" className="iconbtn" title="Previous month (PageUp)" onClick={() => moveCursor(addMonths(view, -1))}>‹</button>
              <span className="cap" style={{ color: "var(--fg-0)" }}>
                {view.toLocaleDateString(undefined, { month: "long" })} <span className="dim">{view.getFullYear()}</span>
              </span>
              <button type="button" className="iconbtn" title="Next month (PageDown)" onClick={() => moveCursor(addMonths(view, 1))}>›</button>
            </div>

            <div className="cal-grid">
              {WEEKDAYS.map((w) => (
                <span key={w} className="cal-wd">{w}</span>
              ))}
              {monthGrid(view).map((d) => {
                const classes = [
                  "cal-day",
                  d.getMonth() !== view.getMonth() && "out",
                  same(d, t) && "today",
                  same(d, selected) && "sel",
                  same(d, cursor) && "cursor",
                  isDisabled(d) && "disabled",
                ].filter(Boolean).join(" ");
                return (
                  <button
                    key={d.getTime()}
                    type="button"
                    tabIndex={-1}
                    className={classes}
                    disabled={isDisabled(d)}
                    onMouseEnter={() => setCursor(d)}
                    onClick={() => pick(d)}
                  >
                    {pad2(d.getDate())}
                  </button>
                );
              })}
            </div>

            <div className="cal-foot">
              {shortcuts.map(([text, date]) => (
                <button key={text} type="button" className="btn sm ghost" disabled={isDisabled(date)} onClick={() => pick(date)}>
                  {text}
                </button>
              ))}
              <div style={{ flex: 1 }} />
              {selected && (
                <button type="button" className="btn sm ghost" onClick={() => pick(null)}>Clear</button>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

function CalendarGlyph() {
  return (
    <svg className="date-glyph" width="12" height="12" viewBox="0 0 8 8" fill="currentColor" aria-hidden="true">
      <rect x="0" y="1" width="8" height="1" />
      <rect x="0" y="3" width="8" height="5" />
      <rect x="2" y="0" width="1" height="2" />
      <rect x="5" y="0" width="1" height="2" />
    </svg>
  );
}
