import { useEffect, useRef } from "react";

// Horizontal scrolling for an overflowing row: drag with the pointer, or use
// the mouse wheel. `drag.moved` lets callers ignore the click that ends a drag.
export function useDragScroll<T extends HTMLElement = HTMLElement>() {
  const ref = useRef<T>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startScroll: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const endDrag = () => (drag.current.active = false);

  const handlers = {
    onPointerDown: (e: React.PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      drag.current = { active: true, moved: false, startX: e.clientX, startScroll: el.scrollLeft };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const el = ref.current;
      if (!el || !drag.current.active) return;
      const dx = e.clientX - drag.current.startX;
      if (Math.abs(dx) > 5) drag.current.moved = true;
      el.scrollLeft = drag.current.startScroll - dx;
    },
    onPointerUp: endDrag,
    onPointerLeave: endDrag,
    onPointerCancel: endDrag,
  };

  return { ref, drag, handlers };
}
