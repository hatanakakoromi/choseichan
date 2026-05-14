"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DAYS_JP, getMonths, buildCells, toDateStr } from "../../../components/CalendarGrid";

type PollDate = { id: string; date: string };
type ResponseItem = { poll_date_id: string; status: string };
type PollResponse = { id: string; respondent_name: string; response_items: ResponseItem[] };
type Poll = { id: string; title: string; expected_participants: number };

const DAYS_SHORT = ["日","月","火","水","木","金","土"];
function fmtDate(d: string) {
  const dt = new Date(d + "T00:00:00");
  return `${dt.getMonth()+1}月${dt.getDate()}日(${DAYS_SHORT[dt.getDay()]})`;
}

export default function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [pollId, setPollId] = useState("");
  const [poll, setPoll] = useState<Poll | null>(null);
  const [dates, setDates] = useState<PollDate[]>([]);
  const [responses, setResponses] = useState<PollResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [selectedDateId, setSelectedDateId] = useState<string | null>(null);

  function load(id: string) {
    setLoading(true);
    fetch(`/api/polls/${id}`).then(r => r.json()).then(data => {
      if (data.error) { setError("見つかりませんでした"); return; }
      setPoll(data.poll); setDates(data.dates); setResponses(data.responses);
    }).catch(() => setError("読み込みに失敗しました")).finally(() => setLoading(false));
  }

  useEffect(() => { params.then(({ id }) => { setPollId(id); load(id); }); }, [params]);

  if (loading) return <div className="page-bg" style={{ justifyContent: "center" }}><p style={{ color: "#6B7280" }}>読み込み中...</p></div>;
  if (error || !poll) return <div className="page-bg" style={{ justifyContent: "center" }}><p style={{ color: "#EF4444" }}>{error}</p></div>;

  const responded = responses.length;
  const expected = poll.expected_participants;
  const remaining = Math.max(0, expected - responded);
  const dateMap = new Map(dates.map(d => [d.date, d]));
  const dateById = new Map(dates.map(d => [d.id, d]));
  const months = getMonths(dates.map(d => d.date));

  function cnt(dateId: string, status: string) {
    return responses.filter(r => r.response_items.some(i => i.poll_date_id === dateId && i.status === status)).length;
  }
  function score(dateId: string) { return cnt(dateId, "available") * 2 + cnt(dateId, "maybe"); }
  const maxScore = dates.reduce((m, d) => Math.max(m, score(d.id)), 0);

  function copyShare() {
    navigator.clipboard.writeText(`${window.location.origin}/poll/${pollId}`);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }

  function cellStyle(dateId: string) {
    const isSelected = selectedDateId === dateId;
    if (isSelected) return { bg: "rgba(99,102,241,0.35)", border: "rgba(99,102,241,0.8)", text: "#C7D2FE" };
    const a = cnt(dateId, "available");
    const total = responses.length;
    const rate = total > 0 ? a / total : 0;
    if (rate === 1) return { bg: "rgba(244,114,182,0.18)", border: "rgba(244,114,182,0.45)", text: "#F9A8D4" };  // 100% pink
    if (rate >= 0.8) return { bg: "rgba(245,158,11,0.15)", border: "rgba(245,158,11,0.4)", text: "#FBBF24" };   // 80%+ amber
    return { bg: "transparent", border: "#374151", text: "#6B7280" };                                            // others neutral
  }

  const selectedDate = selectedDateId ? dateById.get(selectedDateId) : null;

  // ── Left panel content ──
  // Top candidate dates sorted by available count then maybe count
  const topDates = [...dates]
    .filter(d => cnt(d.id, "available") + cnt(d.id, "maybe") > 0)
    .sort((a, b) => {
      const da = cnt(a.id, "available"), db = cnt(b.id, "available");
      if (db !== da) return db - da;
      return cnt(b.id, "maybe") - cnt(a.id, "maybe");
    })
    .slice(0, 3);

  const topDatesSection = topDates.length > 0 ? (
    <>
      <p style={{ fontSize: "11px", fontWeight: "700", color: "#9CA3AF", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "10px" }}>最有力候補日</p>
      <div style={{ display: "flex", flexDirection: "column", gap: "5px", marginBottom: "16px" }}>
        {topDates.map((d, i) => {
          const a = cnt(d.id, "available");
          const total = responses.length;
          const rate = total > 0 ? a / total : 0;
          const isTop = i === 0;
          const accent = rate === 1 ? { color: "#F9A8D4", bg: "rgba(244,114,182,0.12)", bd: "rgba(244,114,182,0.35)" }
            : rate >= 0.8 ? { color: "#FBBF24", bg: "rgba(245,158,11,0.12)", bd: "rgba(245,158,11,0.3)" }
            : { color: "#9CA3AF", bg: "#0B0F1A", bd: "#1F2937" };
          return (
            <div key={d.id} style={{ background: accent.bg, border: `1px solid ${accent.bd}`, borderRadius: "8px", padding: "8px 10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "5px", marginBottom: "3px" }}>
                {isTop && <span style={{ fontSize: "10px" }}>✦</span>}
                <p style={{ fontSize: "12px", fontWeight: "700", color: isTop ? accent.color : "#E5E7EB" }}>{fmtDate(d.date)}</p>
              </div>
              <div style={{ display: "flex", gap: "8px", fontSize: "11px" }}>
                <span style={{ color: "#10B981" }}>○ {a}</span>
                <span style={{ color: "#F59E0B" }}>△ {cnt(d.id, "maybe")}</span>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ height: "1px", background: "#1F2937", marginBottom: "16px" }} />
    </>
  ) : null;

  const leftPanelContent = (
    <>
      {topDatesSection}
      {selectedDate ? (
        <>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "14px" }}>
            <div>
              <p style={{ fontSize: "10px", color: "#6B7280", marginBottom: "2px" }}>選択中の候補日</p>
              <p style={{ fontSize: "13px", fontWeight: "700", color: "#E5E7EB" }}>{fmtDate(selectedDate.date)}</p>
            </div>
            <button onClick={() => setSelectedDateId(null)} style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", fontSize: "18px", lineHeight: 1, padding: "2px 4px", flexShrink: 0 }}>✕</button>
          </div>
          {[
            { status: "available", label: "○ 参加できる", color: "#10B981", bg: "rgba(16,185,129,0.08)", bd: "rgba(16,185,129,0.2)" },
            { status: "maybe",     label: "△ たぶん",     color: "#F59E0B", bg: "rgba(245,158,11,0.08)",  bd: "rgba(245,158,11,0.2)"  },
            { status: "unavailable", label: "× 難しい",   color: "#EF4444", bg: "rgba(239,68,68,0.08)",   bd: "rgba(239,68,68,0.2)"   },
          ].map(({ status, label, color, bg, bd }) => {
            const names = responses
              .filter(r => r.response_items.some(i => i.poll_date_id === selectedDate.id && i.status === status))
              .map(r => r.respondent_name);
            if (names.length === 0) return null;
            return (
              <div key={status} style={{ marginBottom: "12px" }}>
                <p style={{ fontSize: "11px", fontWeight: "700", color, marginBottom: "6px", letterSpacing: "0.04em" }}>{label} · {names.length}</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                  {names.map(name => (
                    <span key={name} style={{ fontSize: "11px", color: "#C4C9D4", background: bg, border: `1px solid ${bd}`, borderRadius: "20px", padding: "2px 8px" }}>{name}</span>
                  ))}
                </div>
              </div>
            );
          })}
          {cnt(selectedDate.id, "available") === 0 && cnt(selectedDate.id, "maybe") === 0 && cnt(selectedDate.id, "unavailable") === 0 && (
            <p style={{ fontSize: "12px", color: "#4B5563" }}>まだ回答なし</p>
          )}
        </>
      ) : (
        <>
          <p style={{ fontSize: "11px", fontWeight: "700", color: "#9CA3AF", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "12px" }}>回答一覧</p>
          <p style={{ fontSize: "12px", color: "#6B7280", marginBottom: "12px" }}>{responded}人が回答済み</p>
          {responded === 0 ? (
            <p style={{ fontSize: "12px", color: "#4B5563" }}>まだ回答なし</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {responses.map(r => {
                const a = r.response_items.filter(x => x.status === "available").length;
                const m = r.response_items.filter(x => x.status === "maybe").length;
                const u = r.response_items.filter(x => x.status === "unavailable").length;
                return (
                  <div key={r.id} style={{ background: "#0B0F1A", border: "1px solid #1F2937", borderRadius: "8px", padding: "8px 10px" }}>
                    <p style={{ fontSize: "12px", fontWeight: "600", color: "#E5E7EB", marginBottom: "3px" }}>{r.respondent_name}</p>
                    <div style={{ display: "flex", gap: "8px", fontSize: "11px" }}>
                      <span style={{ color: "#10B981" }}>○ {a}</span>
                      <span style={{ color: "#F59E0B" }}>△ {m}</span>
                      <span style={{ color: "#4B5563" }}>× {u}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );

  return (
    <div className="page-bg">
      <div style={{ width: "100%", maxWidth: "900px", display: "flex", gap: "16px", alignItems: "flex-start" }}>

        {/* ── Left panel (desktop only) ── */}
        {responded > 0 && (
          <div className="card" style={{ width: "240px", flexShrink: 0, padding: "20px", display: "none" }}
            ref={el => { if (el) { el.style.display = window.innerWidth >= 768 ? "block" : "none"; } }}>
            {leftPanelContent}
          </div>
        )}

        {/* ── Right: main content ── */}
        <div style={{ flex: 1, minWidth: 0 }}>

          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", gap: "12px", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{ width: "30px", height: "30px", background: "linear-gradient(135deg, #6366F1, #8B5CF6)", borderRadius: "9px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 0 14px rgba(99,102,241,0.45)", fontSize: "15px" }}>
                📅
              </div>
              <div>
                <p style={{ fontSize: "11px", color: "#4B5563" }}>調整ちゃま</p>
                <h1 style={{ fontSize: "17px", fontWeight: "700", color: "#F9FAFB", letterSpacing: "-0.01em" }}>{poll.title}</h1>
              </div>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button onClick={() => load(pollId)} className="btn-secondary" style={{ padding: "8px 14px", fontSize: "12px" }}>更新</button>
              <button onClick={() => router.push(`/poll/${pollId}`)}
                style={{ background: "linear-gradient(135deg, #6366F1, #8B5CF6)", color: "white", border: "none", borderRadius: "10px", padding: "8px 14px", fontSize: "12px", fontWeight: "600", cursor: "pointer", boxShadow: "0 2px 10px rgba(99,102,241,0.35)" }}>
                回答する
              </button>
            </div>
          </div>

          {/* Progress */}
          <div className="card" style={{ marginBottom: "12px" }}>
            <div style={{ padding: "18px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
                <span style={{ fontSize: "32px", fontWeight: "800", color: "#F9FAFB", letterSpacing: "-0.04em" }}>{responded}</span>
                <span style={{ fontSize: "14px", color: "#6B7280" }}>/ {expected} 人回答</span>
              </div>
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                {remaining > 0
                  ? <span className="badge badge-waiting">あと {remaining} 人待ち</span>
                  : <span className="badge badge-done">✓ 全員回答済み</span>}
                <button onClick={copyShare} className="btn-secondary" style={{ padding: "6px 12px", fontSize: "12px" }}>
                  {copied ? "✓ コピー済み" : "共有"}
                </button>
              </div>
            </div>
          </div>

          {/* Calendar */}
          <div className="card">
            <div style={{ padding: "20px 24px 16px" }}>
              <p style={{ fontSize: "13px", fontWeight: "600", color: "#E5E7EB", marginBottom: "3px" }}>日程の集計</p>
              {responded > 0 && (
                <p style={{ fontSize: "11px", color: "#4B5563", marginBottom: "16px" }}>候補日をタップ → 誰が投票したか確認できます</p>
              )}

              {responded === 0 ? (
                <p style={{ color: "#4B5563", fontSize: "13px", textAlign: "center", padding: "16px 0" }}>まだ回答がありません</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                  {months.map(({ year, month }) => {
                    const cells = buildCells(year, month);
                    const firstDay = new Date(year, month, 1).getDay();
                    return (
                      <div key={`${year}-${month}`}>
                        <p style={{ fontSize: "11px", fontWeight: "600", color: "#6B7280", marginBottom: "8px", letterSpacing: "0.06em", textTransform: "uppercase" }}>{year}年{month + 1}月</p>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "3px" }}>
                          {DAYS_JP.map((d, i) => (
                            <div key={d} style={{ textAlign: "center", fontSize: "11px", fontWeight: "600", padding: "3px 0", color: i === 0 ? "#EF4444" : i === 6 ? "#60A5FA" : "#9CA3AF" }}>{d}</div>
                          ))}
                          {cells.map((day, idx) => {
                            if (!day) return <div key={idx} />;
                            const dateStr = toDateStr(year, month, day);
                            const pd = dateMap.get(dateStr);
                            const dow = (firstDay + day - 1) % 7;
                            if (!pd) return (
                              <div key={idx} style={{ textAlign: "center", fontSize: "13px", padding: "8px 0", borderRadius: "7px", color: dow === 0 ? "rgba(239,68,68,0.4)" : dow === 6 ? "rgba(96,165,250,0.4)" : "#6B7280" }}>{day}</div>
                            );
                            const a = cnt(pd.id, "available");
                            const m = cnt(pd.id, "maybe");
                            const u = cnt(pd.id, "unavailable");
                            const { bg, border, text } = cellStyle(pd.id);
                            return (
                              <button key={idx}
                                onClick={() => setSelectedDateId(prev => prev === pd.id ? null : pd.id)}
                                style={{
                                  background: bg, border: `1.5px solid ${border}`,
                                  borderRadius: "8px", padding: "5px 2px",
                                  display: "flex", flexDirection: "column", alignItems: "center", gap: "1px",
                                  cursor: "pointer", transition: "all 0.12s",
                                }}>
                                <span style={{ fontSize: "13px", fontWeight: "700", color: text, lineHeight: 1.2 }}>{day}</span>
                                <span style={{ fontSize: "9px", color: "#10B981", lineHeight: 1.1, fontWeight: "600" }}>○{a}</span>
                                <span style={{ fontSize: "9px", color: "#F59E0B", lineHeight: 1.1 }}>△{m}</span>
                                <span style={{ fontSize: "9px", color: "#6B7280", lineHeight: 1.1 }}>×{u}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Mobile: date detail bottom sheet ── */}
      {selectedDate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 50, display: "none", alignItems: "flex-end", justifyContent: "center" }}
          ref={el => { if (el) { el.style.display = window.innerWidth < 768 ? "flex" : "none"; } }}
          onClick={e => { if (e.target === e.currentTarget) setSelectedDateId(null); }}>
          <div style={{ background: "#111827", border: "1px solid #1F2937", borderTop: "1px solid rgba(99,102,241,0.35)", borderRadius: "18px 18px 0 0", padding: "24px 20px 36px", width: "100%", maxWidth: "500px", maxHeight: "70vh", overflowY: "auto" }}>
            {leftPanelContent}
          </div>
        </div>
      )}
    </div>
  );
}
