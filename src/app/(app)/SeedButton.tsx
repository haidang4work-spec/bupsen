"use client";

import { seedInitialData } from "../actions";
import { useRun } from "@/components/ui";

export function SeedButton() {
  const { pending, run } = useRun();
  return (
    <button className="btn-primary" disabled={pending} onClick={() => run(() => seedInitialData())}>
      {pending ? "Đang nạp…" : "Nạp dữ liệu từ bảng Excel 2026"}
    </button>
  );
}
