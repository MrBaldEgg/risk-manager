import { useState } from 'react';
import type { MatrixCategory, MatrixItem } from '../types/api';

export interface QuadrantConfig {
  key: MatrixCategory;
  label: string;
  color: string;
}

interface Props {
  title: string;
  quadrants: QuadrantConfig[];
  items: MatrixItem[];
  onMove: (itemId: string, newCategory: MatrixCategory) => Promise<void>;
  onEditText: (itemId: string, newText: string) => Promise<void>;
  onAdd: (category: MatrixCategory, label: string) => void;
  onDelete: (itemId: string) => void;
}

export default function MatrixBoard({
  title,
  quadrants,
  items,
  onMove,
  onEditText,
  onAdd,
  onDelete,
}: Props) {
  const [dragOver, setDragOver] = useState<MatrixCategory | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const itemsFor = (cat: MatrixCategory) =>
    items.filter((i) => i.category === cat);

  const handleDrop = async (targetCat: MatrixCategory) => {
    setDragOver(null);
    if (!draggingId) return;
    const item = items.find((i) => i.id === draggingId);
    setDraggingId(null);
    if (!item || item.category === targetCat) return;
    await onMove(item.id, targetCat);
  };

  const startEdit = (item: MatrixItem) => {
    setEditingId(item.id);
    setEditText(item.text);
  };

  const commitEdit = async () => {
    if (!editingId || !editText.trim()) {
      setEditingId(null);
      return;
    }
    const id = editingId;
    setEditingId(null);
    await onEditText(id, editText.trim());
  };

  return (
    <div className="matrix-board">
      {title && <h3 className="matrix-board-title">{title}</h3>}
      <div className="matrix-grid">
        {quadrants.map((q) => {
          const qItems = itemsFor(q.key);
          const isOver = dragOver === q.key;
          return (
            <div
              key={q.key}
              className={`matrix-quadrant ${isOver ? 'matrix-quadrant-over' : ''}`}
              style={{ borderColor: q.color, background: `${q.color}10` }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(q.key);
              }}
              onDragLeave={() => setDragOver(null)}
              onDrop={() => handleDrop(q.key)}
            >
              <div
                className="matrix-quadrant-header"
                style={{ background: q.color }}
              >
                <span>{q.label}</span>
                <button
                  type="button"
                  className="matrix-add-btn"
                  onClick={() => onAdd(q.key, q.label)}
                  title="Добавить пункт"
                >
                  +
                </button>
              </div>
              <div className="matrix-quadrant-body">
                {qItems.length === 0 && (
                  <p className="matrix-empty">Нет пунктов</p>
                )}
                {qItems.map((item) => (
                  <div
                    key={item.id}
                    className="matrix-item"
                    draggable={editingId !== item.id}
                    onDragStart={() => setDraggingId(item.id)}
                    onDragEnd={() => setDraggingId(null)}
                    onDoubleClick={() => startEdit(item)}
                  >
                    {editingId === item.id ? (
                      <input
                        autoFocus
                        type="text"
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onBlur={commitEdit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                      />
                    ) : (
                      <>
                        <span className="matrix-item-text">{item.text}</span>
                        <button
                          type="button"
                          className="matrix-delete-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(item.id);
                          }}
                          title="Удалить"
                        >
                          ×
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <p className="matrix-hint">
        Перетащите — сменить категорию. Двойной клик — редактировать.
        «+» в углу ячейки — добавить пункт. «×» — удалить.
      </p>
    </div>
  );
}