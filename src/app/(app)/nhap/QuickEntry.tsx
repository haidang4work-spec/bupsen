"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { addContribution, deleteContribution } from "../../actions";
import { toast, useRun } from "@/components/ui";
import { fold, parseMoney, vnd, vndd } from "@/lib/format";
import { describeMonths, labelIdx } from "@/lib/months";

type M = {
  id: string;
  name: string;
  active: boolean;
  rate: number;
  paidThrough: number;
  start: number;
  remainder: number;
  owedMonths: number[];
  owedAmount: number;
};

export function QuickEntry(props: {
  members: M[];
  accounts: { id: string; label: string }[];
  defaultAccountId: string | null;
  initialMemberId: string | null;
  today: string;
  currentIdx: number;
}) {
  const { members, currentIdx } = props;
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(props.initialMemberId);
  const [amountText, setAmountText] = useState("");
  const [date, setDate] = useState(props.today);
  const [accountId, setAccountId] = useState(props.defaultAccountId ?? "");
  const [kind, setKind] = useState<"MONTHLY" | "EXTRA">("MONTHLY");
  const [note, setNote] = useState("");
  const [recent, setRecent] = useState<{ id: string; text: string }[]>([]);
  const [showMore, setShowMore] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const { pending, run } = useRun();

  const member = members.find((m) => m.id === sel) ?? null;
  const amount = parseMoney(amountText);

  const list = useMemo(() => {
    const f = fold(q);
    const words = f.split(/\s+/).filter(Boolean);
    return members
      .filter((m) => m.active || f)
      .filter((m) => words.every((w) => fold(m.name).includes(w)))
      .slice(0, 60);
  }, [q, members]);

  useEffect(() => {
    if (member) amountRef.current?.focus();
  }, [member]);

  function pick(m: M) {
    setSel(m.id);
    setAmountText(m.owedAmount > 0 ? vnd(m.owedAmount) : vnd(m.rate));
    setKind("MONTHLY");
    setNote("");
  }

  function reset() {
    setSel(null);
    setQ("");
    setAmountText("");
    setNote("");
    setTimeout(() => searchRef.current?.focus(), 50);
  }

  function save() {
    if (!member) return;
    if (amount <= 0) return toast("Nhập số tiền", "err");
    const name = member.name;
    run(
      () =>
        addContribution({ memberId: member.id, amount, date, kind, accountId: accountId || null, note }),
      {
        then: (r) => {
          if (r.ok && r.id) {
            setRecent((x) => [{ id: r.id!, text: `${name} · ${vndd(amount)}` }, ...x].slice(0, 8));
            reset();
          }
        },
      },
    );
  }

  const coversTo =
    member && kind === "MONTHLY" && member.rate > 0
      ? member.paidThrough + Math.floor((member.remainder + amount) / member.rate)
      : null;

  const chips = member
    ? [
        ...(member.owedAmount > 0 ? [{ label: `Đủ nợ ${vnd(member.owedAmount)}`, v: member.owedAmount }] : []),
        { label: "1 tháng", v: member.rate },
        { label: "3 tháng", v: member.rate * 3 },
        { label: "6 tháng", v: member.rate * 6 },
        { label: "12 tháng", v: member.rate * 12 },
      ]
    : [];

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-xl font-bold">Ghi nhận cúng dường</h1>

      {!member && (
        <div className="space-y-3">
          <input
            ref={searchRef}
            className="input text-lg"
            placeholder="🔍 Gõ tên (không cần dấu)…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && list[0] && pick(list[0])}
            autoFocus
          />
          <ul className="card divide-y divide-stone-100 overflow-hidden">
            {list.map((m) => (
              <li key={m.id}>
                <button className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-lotus-50 active:bg-lotus-100" onClick={() => pick(m)}>
                  <span className="font-medium">{m.name}{!m.active && <span className="ml-1 text-xs text-stone-400">(ngưng)</span>}</span>
                  {m.owedMonths.length > 0 ? (
                    <span className="chip bg-red-50 text-red-600">thiếu {m.owedMonths.length} th</span>
                  ) : (
                    <span className="chip bg-leaf-50 text-leaf-700">đến {labelIdx(m.paidThrough, true)}</span>
                  )}
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="px-4 py-6 text-center text-sm text-stone-500">Không tìm thấy. Thêm người mới ở mục Thành viên.</li>}
          </ul>
        </div>
      )}

      {member && (
        <div className="card space-y-4 p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-lg font-bold">{member.name}</div>
              {member.owedMonths.length > 0 ? (
                <div className="text-sm text-red-600">
                  Thiếu {member.owedMonths.length} tháng ({describeMonths(member.owedMonths)}) · {vndd(member.owedAmount)}
                </div>
              ) : (
                <div className="text-sm text-leaf-700">
                  {member.paidThrough >= member.start ? `Đã đóng đến ${labelIdx(member.paidThrough)}` : "Chưa có khoản nào"}
                </div>
              )}
            </div>
            <button className="btn-ghost px-3 py-1.5" onClick={reset}>Đổi người</button>
          </div>

          <div>
            <label className="label">Số tiền</label>
            <input
              ref={amountRef}
              className="input num text-2xl font-bold"
              inputMode="numeric"
              value={amountText}
              onChange={(e) => setAmountText(e.target.value)}
              onFocus={(e) => e.target.select()}
              onKeyDown={(e) => e.key === "Enter" && save()}
              placeholder="50.000"
            />
            <div className="mt-1 text-xs text-stone-500">
              Gõ được: 50k, 600000, 1tr2… {amount > 0 && <b className="text-stone-700">= {vndd(amount)}</b>}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {chips.map((c) => (
                <button key={c.label} type="button" className={`chip px-3 py-1.5 text-sm ${amount === c.v ? "bg-lotus-600 text-white" : "bg-lotus-50 text-lotus-700"}`} onClick={() => setAmountText(vnd(c.v))}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex rounded-xl bg-stone-100 p-1 text-sm font-semibold">
            {(["MONTHLY", "EXTRA"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setKind(k)} className={`flex-1 rounded-lg py-2 ${kind === k ? "bg-white shadow text-lotus-700" : "text-stone-500"}`}>
                {k === "MONTHLY" ? "Cúng dường hằng tháng" : "Cúng dường thêm"}
              </button>
            ))}
          </div>

          {coversTo !== null && amount > 0 && (
            <div className="rounded-xl bg-leaf-50 p-3 text-sm text-leaf-700">
              ✓ Sau khi ghi: đã đóng đến <b>{labelIdx(coversTo)}</b>
              {coversTo > currentIdx && ` (trả trước ${coversTo - currentIdx} tháng)`}
              {coversTo < currentIdx && ` · còn thiếu ${currentIdx - coversTo} tháng`}
            </div>
          )}

          <button type="button" className="text-sm text-lotus-600" onClick={() => setShowMore(!showMore)}>
            {showMore ? "Ẩn tuỳ chọn" : "Ngày, tài khoản, ghi chú…"}
          </button>
          {showMore && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Ngày đóng</label>
                <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div>
                <label className="label">Vào tài khoản</label>
                <select className="input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                  <option value="">Tiền mặt / không rõ</option>
                  {props.accounts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label">Ghi chú</label>
                <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="tuỳ chọn" />
              </div>
            </div>
          )}

          <button className="btn-primary w-full py-3.5 text-base" disabled={pending || amount <= 0} onClick={save}>
            {pending ? "Đang lưu…" : `Lưu ${amount > 0 ? vndd(amount) : ""}`}
          </button>
        </div>
      )}

      {recent.length > 0 && (
        <div className="card p-4">
          <h2 className="mb-2 text-sm font-semibold text-stone-500">Vừa ghi</h2>
          <ul className="divide-y divide-stone-100 text-sm">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2">
                <span>✓ {r.text}</span>
                <button
                  className="text-xs font-semibold text-red-600"
                  onClick={() =>
                    run(() => deleteContribution(r.id), {
                      success: "Đã huỷ",
                      then: (x) => x.ok && setRecent((l) => l.filter((y) => y.id !== r.id)),
                    })
                  }
                >
                  Hoàn tác
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
