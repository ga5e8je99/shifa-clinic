"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

export function InvoiceItemsEditor({
  labels,
  initial,
}: {
  labels: { description: string; descriptionAr: string; quantity: string; price: string; add: string };
  initial: { description: string; descriptionAr: string; quantity: number; unitPrice: number }[];
}) {
  const [rows, setRows] = useState(initial);

  const update = (index: number, patch: Partial<(typeof initial)[number]>) =>
    setRows((r) => r.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const total = rows.reduce((acc, r) => acc + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0), 0);

  return (
    <div className="space-y-2">
      {rows.map((row, index) => (
        <div key={index} className="grid gap-2 sm:grid-cols-[2fr_2fr_0.6fr_0.8fr_auto]">
          <input
            name="description"
            value={row.description}
            onChange={(e) => update(index, { description: e.target.value })}
            className="h-9 rounded-lg border border-input bg-background px-2 text-sm"
            placeholder={labels.description}
            dir="ltr"
            required
          />
          <input
            name="descriptionAr"
            value={row.descriptionAr}
            onChange={(e) => update(index, { descriptionAr: e.target.value })}
            className="h-9 rounded-lg border border-input bg-background px-2 text-sm"
            placeholder={labels.descriptionAr}
            dir="rtl"
          />
          <input
            name="quantity"
            type="number"
            min={1}
            value={row.quantity}
            onChange={(e) => update(index, { quantity: Number(e.target.value) })}
            className="h-9 rounded-lg border border-input bg-background px-2 text-sm"
            dir="ltr"
            title={labels.quantity}
          />
          <input
            name="unitPrice"
            type="number"
            min={0}
            step="0.01"
            value={row.unitPrice}
            onChange={(e) => update(index, { unitPrice: Number(e.target.value) })}
            className="h-9 rounded-lg border border-input bg-background px-2 text-sm"
            dir="ltr"
            title={labels.price}
          />
          <button
            type="button"
            onClick={() => setRows((r) => (r.length > 1 ? r.filter((_, i) => i !== index) : r))}
            className="flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ))}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setRows((r) => [...r, { description: "", descriptionAr: "", quantity: 1, unitPrice: 0 }])}
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:border-primary/40 hover:text-primary"
        >
          <Plus className="size-3.5" /> {labels.add}
        </button>
        <p className="text-sm font-semibold tabular-nums">{total.toFixed(2)}</p>
      </div>
    </div>
  );
}
