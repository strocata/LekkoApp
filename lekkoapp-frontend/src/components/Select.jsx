import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePopover } from "./usePopover.js";

// A drop-down that looks like the rest of the app (the native <select> popup can't be styled).
//
//   <Select id="x" value={v} onChange={setV}
//           options={[{ value: "a", label: "Alpha", dot: "var(--ok)" }, ...]} />
//
// `dot` is optional: a CSS color for a small status dot before the label.
// Keyboard: ↑/↓ move, Enter/Space pick, Esc closes, Home/End jump, letters jump to a match.
export default function Select({ id, value, options, onChange, disabled = false }) {
  const [active, setActive] = useState(0); // highlighted option while open
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const popover = usePopover(buttonRef, listRef); // open/close + placement
  const open = popover.open;

  const selected = options.find((o) => o.value === value) ?? options[0];

  function openList() {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    popover.show({ height: Math.min(options.length * 34 + 10, 264) });
  }

  function choose(index) {
    onChange(options[index].value);
    popover.hide();
    buttonRef.current.focus();
  }

  // Keep the highlighted option visible when moving with the keyboard.
  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function handleKeyDown(e) {
    const last = options.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); setActive((a) => Math.min(a + 1, last)); break;
      case "ArrowUp":   e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); break;
      case "Home":      e.preventDefault(); setActive(0); break;
      case "End":       e.preventDefault(); setActive(last); break;
      case "Enter":
      case " ":         e.preventDefault(); choose(active); break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation(); // close only the list, not the whole modal
        popover.hide();
        break;
      case "Tab":       popover.hide(); break;
      default:
        // Type a letter to jump to the first option starting with it.
        if (e.key.length === 1) {
          const i = options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()));
          if (i >= 0) setActive(i);
        }
    }
  }

  return (
    <>
      <button
        id={id}
        ref={buttonRef}
        type="button"
        className={`select select-btn ${open ? "open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => (open ? popover.hide() : openList())}
        onKeyDown={handleKeyDown}
      >
        <OptionLabel option={selected} />
      </button>

      {/* The list is drawn into <body> (a "portal") so the modal's scroll area can't cut it off. */}
      {open &&
        createPortal(
          <ul ref={listRef} className="select-list" role="listbox" style={popover.pos}>
            {options.map((o, i) => (
              <li
                key={o.value}
                role="option"
                aria-selected={o.value === value}
                className={`select-opt ${i === active ? "active" : ""} ${o.value === value ? "chosen" : ""}`}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()} // keep focus on the button
                onClick={() => choose(i)}
              >
                <OptionLabel option={o} />
                {o.value === value && <span className="tick">✓</span>}
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </>
  );
}

function OptionLabel({ option }) {
  return (
    <span className="opt-label">
      {option.dot && <span className="opt-dot" style={{ background: option.dot }} />}
      <span className="opt-text">{option.label}</span>
    </span>
  );
}
