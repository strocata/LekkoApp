import { useEffect, useState } from "react";

// Shared logic for anything that pops out under a button (Select, DatePicker):
// - measures the button and places the popup below it (or above, if there's no room)
// - closes on a click outside, page scroll, or window resize
//
// A "custom hook" is just a function whose name starts with `use` and that uses other hooks.
// Each component that calls it gets its own independent copy of this state.
export function usePopover(anchorRef, popupRef) {
  const [pos, setPos] = useState(null); // null = closed
  const open = pos !== null;

  function show({ height, width }) {
    const r = anchorRef.current.getBoundingClientRect();
    const w = width ?? r.width;
    const spaceBelow = window.innerHeight - r.bottom;
    const up = spaceBelow < height + 8 && r.top > spaceBelow;
    setPos({
      left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), // keep it on screen
      width: w,
      top: up ? undefined : r.bottom + 4,
      bottom: up ? window.innerHeight - r.top + 4 : undefined,
    });
  }
  const hide = () => setPos(null);

  useEffect(() => {
    if (!open) return;
    const close = () => setPos(null);
    const isInside = (target) => anchorRef.current?.contains(target) || popupRef.current?.contains(target);
    const onMouseDown = (e) => !isInside(e.target) && close();
    const onScroll = (e) => !popupRef.current?.contains(e.target) && close();
    // `true` = capture phase: we hear the click on its way DOWN, before anything
    // (like the modal's stopPropagation) can stop it. That's what lets a click on
    // another drop-down close this one.
    document.addEventListener("mousedown", onMouseDown, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onMouseDown, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open, anchorRef, popupRef]);

  return { open, pos, show, hide };
}
