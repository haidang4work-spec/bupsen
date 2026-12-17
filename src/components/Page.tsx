export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold md:text-2xl">{title}</h1>
        {sub && <p className="text-sm text-stone-500">{sub}</p>}
      </div>
      {children && <div className="no-print flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Stat({ label, value, tone = "stone", sub }: { label: string; value: React.ReactNode; tone?: "stone" | "lotus" | "leaf" | "red" | "amber"; sub?: React.ReactNode }) {
  const tones = {
    stone: "text-stone-800",
    lotus: "text-lotus-700",
    leaf: "text-leaf-700",
    red: "text-red-600",
    amber: "text-amber-600",
  };
  return (
    <div className="card p-4">
      <div className="text-xs font-semibold text-stone-500">{label}</div>
      <div className={`num mt-1 text-xl font-bold md:text-2xl ${tones[tone]}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-stone-500">{sub}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">{children}</div>;
}
