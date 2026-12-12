"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

export interface DrugOption {
  id: string;
  label: string;
  stock: number;
  price: string;
}

export function ItemsEditor({
  drugs,
  labels,
}: {
  drugs: DrugOption[];
  labels: { drug: string; dosage: string; frequency: string; duration: string; quantity: string; add: string };
}) {
  const [rows, setRows] = useState<number[]>([0]);
  const nextId = () => (rows.length ? Math.max(...rows) + 1 : 0);

  return (
    <div className="space-y-2">
      {rows.map((rowId) => (
        <div key={rowId} className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_0.8fr_0.8fr_auto]">
          <select name="drugId" required className="h-9 rounded-lg border border-input bg-background px-2 text-sm">
            <option value="">{labels.drug}</option>
            {drugs.map((d) => (
              <option key={d.id} value={d.id}>{d.label} · {d.stock}</option>
            ))}
          </select>
          <input name="dosage" defaultValue="1 tab" className="h-9 rounded-lg border border-input bg-background px-2 text-sm" placeholder={labels.dosage} />
          <input name="frequency" defaultValue="2x" className="h-9 rounded-lg border border-input bg-background px-2 text-sm" placeholder={labels.frequency} />
          <input name="durationDays" type="number" min={1} defaultValue={5} className="h-9 rounded-lg border border-input bg-background px-2 text-sm" dir="ltr" />
          <input name="quantity" type="number" min={1} defaultValue={10} className="h-9 rounded-lg border border-input bg-background px-2 text-sm" dir="ltr" />
          <button
            type="button"
            onClick={() => setRows((r) => (r.length > 1 ? r.filter((x) => x !== rowId) : r))}
            className="flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => setRows((r) => [...r, nextId()])}
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:border-primary/40 hover:text-primary"
      >
        <Plus className="size-3.5" /> {labels.add}
      </button>
    </div>
  );
}
