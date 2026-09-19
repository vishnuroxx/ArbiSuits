import { useEffect, useRef, useState } from "react";
import { categoryColor } from "../../portfolio/categoryColor";

export interface CategoryPickerProps {
  categories: string[];
  value: string;
  onChange: (category: string) => void;
}

export default function CategoryPicker({ categories, value, onChange }: CategoryPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setIsOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isOpen]);

  function select(category: string) {
    onChange(category);
    setIsOpen(false);
  }

  function createCategory() {
    const name = newCategory.trim();
    if (!name) return;
    const existing = categories.find((c) => c.toLowerCase() === name.toLowerCase());
    select(existing ?? name);
    setNewCategory("");
  }

  return (
    <div className="category-picker" ref={rootRef}>
      <button
        type="button"
        className="category-picker-trigger"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="cat-dot" style={{ background: categoryColor(value, categories) }} />
        {value || "Select category"}
      </button>

      {isOpen && (
        <div className="category-picker-menu" role="listbox">
          {categories.map((category) => (
            <div
              key={category}
              className={`cat-option${category === value ? " selected" : ""}`}
              role="option"
              aria-selected={category === value}
              onClick={() => select(category)}
            >
              <span className="cat-dot" style={{ background: categoryColor(category, categories) }} />
              {category}
            </div>
          ))}
          <div className="cat-new">
            <input
              type="text"
              placeholder="New category…"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createCategory()}
            />
            <button type="button" className="btn btn-ghost" onClick={createCategory}>
              Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
