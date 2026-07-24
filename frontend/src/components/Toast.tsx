import { useEffect, useState } from "react";

type Kind = "error" | "success" | "info";
type ToastItem = { id: number; kind: Kind; message: string };

const TTL = 4000;
let dispatch: ((t: ToastItem) => void) | null = null;
let nextId = 0;

export function toast(message: string, kind: Kind = "error") {
  dispatch?.({ id: nextId++, kind, message });
}

export default function Toast() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const remove = (id: number) => setItems((prev) => prev.filter((t) => t.id !== id));

  useEffect(() => {
    dispatch = (t) => {
      setItems((prev) => [...prev, t]);
      setTimeout(() => remove(t.id), TTL);
    };
    return () => {
      dispatch = null;
    };
  }, []);

  return (
    <div className="toast-stack">
      {items.map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}`} onClick={() => remove(t.id)}>
          {t.message}
        </div>
      ))}
    </div>
  );
}
