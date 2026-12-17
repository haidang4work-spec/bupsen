"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type ToastMsg = { id: number; text: string; kind: "ok" | "err" };

export function toast(text: string, kind: "ok" | "err" = "ok") {
  window.dispatchEvent(new CustomEvent("bupsen-toast", { detail: { text, kind } }));
}

export function Toaster() {
  const [list, setList] = useState<ToastMsg[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail;
      const id = Date.now() + Math.random();
      setList((l) => [...l, { id, ...d }]);
      setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 3000);
    };
    window.addEventListener("bupsen-toast", on);
    return () => window.removeEventListener("bupsen-toast", on);
  }, []);
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-4">
      {list.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto rounded-xl px-4 py-2.5 text-sm font-semibold shadow-lg ${t.kind === "ok" ? "bg-leaf-600 text-white" : "bg-red-600 text-white"}`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

type R = { ok: true; message?: string; id?: string } | { ok: false; error: string };

/** Chạy server action, hiện thông báo, làm mới trang */
export function useRun() {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<R>, opts?: { success?: string; confirm?: string; then?: (r: R) => void }) => {
    if (opts?.confirm && !window.confirm(opts.confirm)) return;
    start(async () => {
      const r = await fn();
      if (r.ok) {
        const m = r.message ?? opts?.success;
        if (m) toast(m);
        router.refresh();
      } else toast(r.error, "err");
      opts?.then?.(r);
    });
  };
  return { pending, run };
}

export function CopyButton({ text, label = "Copy", className = "btn-ghost" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setDone(true);
        toast("Đã copy");
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? "✓ Đã copy" : label}
    </button>
  );
}

export function PrintButton({ label = "In / Lưu PDF" }: { label?: string }) {
  return (
    <button type="button" className="btn-ghost no-print" onClick={() => window.print()}>
      {label}
    </button>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 md:items-center" onClick={onClose}>
      <div
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:max-w-lg md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button className="rounded-full p-1 text-stone-400 hover:bg-stone-100" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
