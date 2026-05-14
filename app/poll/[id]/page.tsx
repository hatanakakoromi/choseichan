"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DAYS_JP, Status, STATUS_LABEL, STATUS_COLOR, nextStatus, getMonths, buildCells, toDateStr } from "../../components/CalendarGrid";

type PollDate = { id: string; date: string };
type ResponseItem = { poll_date_id: string; status: string };
type PollResponse = { id: string; respondent_name: string; response_items: ResponseItem[] };
type Poll = { id: string; title: string; expected_participants: number };

const STATUS_BG: Record<Status, string> = { available: "rgba(16,185,129,0.22)", maybe: "rgba(245,158,11,0.2)", unavailable: "rgba(239,68,68,0.18)" };
const STATUS_BORDER: Record<Status, string> = { available: "rgba(16,185,129,0.55)", maybe: "rgba(245,158,11,0.5)", unavailable: "rgba(239,68,68,0.45)" };

const DAYS_SHORT = ["日","月","火","水","木","金","土"];
function fmtDate(d: string) {
  const dt = new Date(d + "T00:00:00");
  return `${dt.getMonth()+1}/${dt.getDate()}(${DAYS_SHORT[dt.getDay()]})`;
}

export default function PollPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [pollId, setPollId] = useState("");
  const [poll, setPoll] = useState<Poll | null>(null);
  const [dates, setDates] = useState<PollDate[]>([]);
  const [responses, setResponses] = useState<PollResponse[]>([]);
  const [name, setName] = useState("");
  const [selections, setSelections] = useState<Record<string, Status>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    params.then(({ id }) => {
      setPollId(id);
      fetch(`/api/polls/${id}`).then(r => r.json()).then(data => {
        if (data.error) { setError("調整ちゃまが見つかりませんでした"); return; }
        setPoll(data.poll); setDates(data.dates); setResponses(data.responses ?? []);
        const init: Record<string, Status> = {};
        data.dates.forEach((d: PollDate) => { init[d.id] = "available"; });
        setSelections(init);
      }).catch(() => setError("読み込みに失敗しました")).finally(() => setLoading(false));
    });
  }, [params]);

  async function submit() {
    if (!name.trim()) { setError("お名前を入力してください"); return; }
    setSubmitting(true); setError("");
    try {
      const res = await fetch(`/api/polls/${pollId}/respond`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, items: dates.map(d => ({ pollDateId: d.id, status: selections[d.id] ?? "available" })) }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setDone(true);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "エラー"); }
    finally { setSubmitting(false); }
  }

  if (loading) return <div className="page-bg" style={{ justifyContent: "center" }}><p style={{ color: "#6B7280" }}>よみこみちゅう…</p></div>;
  if (error && !poll) return <div className="page-bg" style={{ justifyContent: "center" }}><p style={{ color: "#EF4444" }}>{error}</p></div>;

  if (done) return (
    <div className="page-bg" style={{ justifyContent: "center" }}>
      <div className="card" style={{ maxWidth: "400px", padding: "40px 28px", textAlign: "center" }}>
        <div style={{ fontSize: "48px", marginBottom: "16px" }}>🎊</div>
        <h2 style={{ fontSize: "20px", fontWeight: "700", marginBottom: "6px", color: "#F9FAFB" }}>回答したよ〜！</h2>
        <p style={{ fontSize: "13px", color: "#6B7280", marginBottom: "24px" }}>ありがとうございました ♪</p>
        <button onClick={() => router.push(`/poll/${pollId}/results`)}
          style={{ width: "100%", background: "linear-gradient(135deg, #6366F1, #8B5CF6)", color: "white", border: "none", borderRadius: "12px", padding: "13px", fontSize: "14px", fontWeight: "700", cursor: "pointer", boxShadow: "0 4px 16px rgba(99,102,241,0.4)" }}>
          結果を見る
        </button>
      </div>
    </div>
  );

  const candidateDateMap = new Map(dates.map(d => [d.date, d.id]));
  const months = getMonths(dates.map(d => d.date));

  // Compute top dates from existing responses
  function cnt(id: string, s: string) { return responses.filter(r => r.response_items.some(i => i.poll_date_id === id && i.status === s)).length; }
  function score(id: string) { return cnt(id, "available") * 2 + cnt(id, "maybe"); }
  const topDates = [...dates].sort((a, b) => score(b.id) - score(a.id)).slice(0, 5);

  return (
    <div className="page-bg">
      {/* Wide layout: side panel + form */}
      <div style={{ width: "100%", maxWidth: "900px", display: "flex", gap: "16px", alignItems: "flex-start" }}>

        {/* ── Left panel: current votes (desktop only) ── */}
        {responses.length > 0 && (
          <div className="card" style={{ width: "240px", flexShrink: 0, padding: "20px", display: "none" }}
            ref={el => { if (el) { el.style.display = window.innerWidth >= 768 ? "block" : "none"; } }}>
            <p style={{ fontSize: "11px", fontWeight: "700", color: "#9CA3AF", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "12px" }}>
              みんなの状況
            </p>
            <p style={{ fontSize: "12px", color: "#6B7280", marginBottom: "14px" }}>
              {responses.length}人が回答済み
            </p>
            <p style={{ fontSize: "11px", fontWeight: "600", color: "#9CA3AF", marginBottom: "8px" }}>人気の候補日</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {topDates.map(d => {
                const a = cnt(d.id, "available");
                const m = cnt(d.id, "maybe");
                const s = score(d.id);
                if (s === 0) return null;
                return (
                  <div key={d.id} style={{ background: "#0B0F1A", border: "1px solid #1F2937", borderRadius: "8px", padding: "8px 10px" }}>
                    <p style={{ fontSize: "12px", fontWeight: "600", color: "#E5E7EB", marginBottom: "3px" }}>{fmtDate(d.date)}</p>
                    <div style={{ display: "flex", gap: "8px", fontSize: "11px" }}>
                      <span style={{ color: "#10B981" }}>○ {a}</span>
                      <span style={{ color: "#F59E0B" }}>△ {m}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Right: form ── */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
            <div style={{ width: "30px", height: "30px", background: "linear-gradient(135deg, #6366F1, #8B5CF6)", borderRadius: "9px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 0 14px rgba(99,102,241,0.45)", fontSize: "15px" }}>
              📅
            </div>
            <div>
              <p style={{ fontSize: "11px", color: "#4B5563" }}>調整ちゃま</p>
              <h1 style={{ fontSize: "17px", fontWeight: "700", color: "#F9FAFB", letterSpacing: "-0.01em" }}>{poll?.title}</h1>
            </div>
          </div>

          <div className="card">
            <div style={{ padding: "20px 22px 16px" }}>
              <p style={{ fontSize: "11px", fontWeight: "600", color: "#9CA3AF", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "6px" }}>お名前</p>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="例：田中" className="input"
                onFocus={e => { e.target.style.borderColor = "#6366F1"; e.target.style.boxShadow = "0 0 0 3px rgba(99,102,241,0.15)"; }}
                onBlur={e => { e.target.style.borderColor = "#1F2937"; e.target.style.boxShadow = "none"; }} />
            </div>
            <div style={{ height: "1px", background: "#1F2937" }} />
            <div style={{ padding: "16px 22px" }}>
              {/* Legend + bulk select */}
              <div style={{ display: "flex", gap: "16px", marginBottom: "8px", fontSize: "12px" }}>
                <span style={{ color: "#10B981", fontWeight: "600" }}>○ 参加できる</span>
                <span style={{ color: "#F59E0B" }}>△ たぶん</span>
                <span style={{ color: "#EF4444" }}>× 難しい</span>
                <span style={{ color: "#6B7280", marginLeft: "auto", fontSize: "11px" }}>タップで切り替え</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "14px" }}>
                <span style={{ fontSize: "11px", color: "#6B7280" }}>一括：</span>
                {([
                  { s: "available" as Status, label: "すべて○", color: "#10B981", bd: "rgba(16,185,129,0.35)", bg: "rgba(16,185,129,0.1)" },
                  { s: "maybe"     as Status, label: "すべて△", color: "#F59E0B", bd: "rgba(245,158,11,0.35)",  bg: "rgba(245,158,11,0.1)"  },
                  { s: "unavailable" as Status, label: "すべて×", color: "#EF4444", bd: "rgba(239,68,68,0.35)",   bg: "rgba(239,68,68,0.1)"   },
                ] as const).map(({ s, label, color, bd, bg }) => (
                  <button key={s}
                    onClick={() => {
                      const all: Record<string, Status> = {};
                      dates.forEach(d => { all[d.id] = s; });
                      setSelections(all);
                    }}
                    style={{ fontSize: "11px", fontWeight: "600", color, background: bg, border: `1px solid ${bd}`, borderRadius: "20px", padding: "3px 10px", cursor: "pointer" }}>
                    {label}
                  </button>
                ))}
              </div>

              {/* Calendar */}
              <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                {months.map(({ year, month }) => {
                  const cells = buildCells(year, month);
                  const firstDay = new Date(year, month, 1).getDay();
                  return (
                    <div key={`${year}-${month}`}>
                      <p style={{ fontSize: "11px", fontWeight: "600", color: "#6B7280", marginBottom: "7px", letterSpacing: "0.06em", textTransform: "uppercase" }}>{year}年{month + 1}月</p>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "3px" }}>
                        {DAYS_JP.map((d, i) => (
                          <div key={d} style={{ textAlign: "center", fontSize: "11px", fontWeight: "600", padding: "3px 0", color: i === 0 ? "#EF4444" : i === 6 ? "#60A5FA" : "#9CA3AF" }}>{d}</div>
                        ))}
                        {cells.map((day, idx) => {
                          if (!day) return <div key={idx} />;
                          const dateStr = toDateStr(year, month, day);
                          const id = candidateDateMap.get(dateStr);
                          const dow = (firstDay + day - 1) % 7;
                          if (!id) return <div key={idx} style={{ textAlign: "center", fontSize: "13px", padding: "8px 0", borderRadius: "7px", color: dow === 0 ? "rgba(239,68,68,0.4)" : dow === 6 ? "rgba(96,165,250,0.4)" : "#6B7280" }}>{day}</div>;
                          const status = selections[id] ?? "available";
                          return (
                            <button key={idx} onClick={() => setSelections(p => ({ ...p, [id]: nextStatus(p[id] ?? "available") }))}
                              style={{ background: STATUS_BG[status], border: `1.5px solid ${STATUS_BORDER[status]}`, borderRadius: "8px", padding: "6px 2px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", transition: "all 0.12s" }}>
                              <span style={{ fontSize: "13px", fontWeight: "600", color: STATUS_COLOR[status], lineHeight: 1 }}>{day}</span>
                              <span style={{ fontSize: "13px", fontWeight: "800", color: STATUS_COLOR[status], lineHeight: 1 }}>{STATUS_LABEL[status]}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ height: "1px", background: "#1F2937" }} />
            <div style={{ padding: "16px 22px" }}>
              {error && <p style={{ fontSize: "13px", color: "#EF4444", background: "rgba(239,68,68,0.08)", padding: "10px 12px", borderRadius: "8px", border: "1px solid rgba(239,68,68,0.2)", marginBottom: "12px" }}>{error}</p>}
              <button onClick={submit} disabled={submitting || !name.trim()}
                style={{
                  width: "100%", background: submitting || !name.trim() ? "#1F2937" : "linear-gradient(135deg, #6366F1, #8B5CF6)",
                  color: submitting || !name.trim() ? "#4B5563" : "white", border: "none", borderRadius: "12px",
                  padding: "14px", fontSize: "15px", fontWeight: "700", cursor: submitting || !name.trim() ? "not-allowed" : "pointer",
                  transition: "all 0.15s", boxShadow: submitting || !name.trim() ? "none" : "0 4px 20px rgba(99,102,241,0.4)",
                }}>
                {submitting ? "送信中…" : "回答を送信する →"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
