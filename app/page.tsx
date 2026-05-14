"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DAYS_JP, getMonths, buildCells, toDateStr } from "./components/CalendarGrid";

type Step = "input" | "confirm" | "done";

function parseManualDate(text: string): string | null {
  const t = text.trim();
  const year = new Date().getFullYear();
  const m1 = t.match(/^(\d{1,2})[\/\-](\d{1,2})$/);
  const m2 = t.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  const m3 = t.match(/^(\d{1,2})月(\d{1,2})日?$/);
  if (m1) {
    const mo = parseInt(m1[1]), d = parseInt(m1[2]);
    const y = mo < new Date().getMonth() + 1 ? year + 1 : year;
    return `${y}-${String(mo).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
  }
  if (m2) return `${m2[1]}-${String(m2[2]).padStart(2,"0")}-${String(m2[3]).padStart(2,"0")}`;
  if (m3) {
    const mo = parseInt(m3[1]), d = parseInt(m3[2]);
    const y = mo < new Date().getMonth() + 1 ? year + 1 : year;
    return `${y}-${String(mo).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
  }
  return null;
}

function CalendarConfirm({ dates, onToggle, onAdd }: { dates: string[]; onToggle: (d: string) => void; onAdd: (d: string) => void }) {
  const [addText, setAddText] = useState("");
  const [addError, setAddError] = useState("");
  const months = getMonths(dates);
  const selected = new Set(dates);

  // Extend range to show months adjacent to selected dates for adding
  function tryAdd() {
    const parsed = parseManualDate(addText);
    if (!parsed) { setAddError("「6/15」「6月15日」などで入力してください"); return; }
    if (selected.has(parsed)) { setAddError("すでに追加されています"); return; }
    setAddError("");
    setAddText("");
    onAdd(parsed);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {months.map(({ year, month }) => {
        const cells = buildCells(year, month);
        const firstDay = new Date(year, month, 1).getDay();
        return (
          <div key={`${year}-${month}`}>
            <p style={{ fontSize: "11px", fontWeight: "600", color: "#6B7280", marginBottom: "8px", letterSpacing: "0.06em", textTransform: "uppercase" }}>
              {year}年{month + 1}月
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "3px" }}>
              {DAYS_JP.map((d, i) => (
                <div key={d} style={{ textAlign: "center", fontSize: "11px", fontWeight: "600", padding: "3px 0", color: i === 0 ? "#EF4444" : i === 6 ? "#60A5FA" : "#4B5563" }}>{d}</div>
              ))}
              {cells.map((day, idx) => {
                if (!day) return <div key={idx} />;
                const dateStr = toDateStr(year, month, day);
                const isSel = selected.has(dateStr);
                const dow = (firstDay + day - 1) % 7;
                if (!isSel) return (
                  <div key={idx} style={{ textAlign: "center", fontSize: "13px", padding: "8px 0", borderRadius: "7px", color: dow === 0 || dow === 6 ? "#1F2937" : "#374151", cursor: "default" }}>{day}</div>
                );
                return (
                  <button key={idx} onClick={() => onToggle(dateStr)}
                    style={{ background: "rgba(99,102,241,0.18)", border: "1.5px solid rgba(99,102,241,0.45)", borderRadius: "8px", padding: "7px 3px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", transition: "all 0.12s" }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(239,68,68,0.15)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(239,68,68,0.5)"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(99,102,241,0.18)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(99,102,241,0.45)"; }}>
                    <span style={{ fontSize: "13px", fontWeight: "700", color: "#E5E7EB", lineHeight: 1 }}>{day}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Add date */}
      <div style={{ borderTop: "1px solid #1F2937", paddingTop: "14px" }}>
        <p style={{ fontSize: "11px", color: "#6B7280", marginBottom: "8px" }}>日付を追加する</p>
        <div style={{ display: "flex", gap: "8px" }}>
          <input value={addText} onChange={e => { setAddText(e.target.value); setAddError(""); }} placeholder="例：6/15　　6月15日" className="input" style={{ flex: 1 }}
            onKeyDown={e => e.key === "Enter" && tryAdd()}
            onFocus={e => { e.target.style.borderColor = "#6366F1"; e.target.style.boxShadow = "0 0 0 3px rgba(99,102,241,0.15)"; }}
            onBlur={e => { e.target.style.borderColor = "#1F2937"; e.target.style.boxShadow = "none"; }} />
          <button onClick={tryAdd} style={{ background: "#1F2937", color: "#E5E7EB", border: "1px solid #374151", borderRadius: "10px", padding: "10px 14px", fontSize: "13px", fontWeight: "600", cursor: "pointer", flexShrink: 0, whiteSpace: "nowrap", transition: "background 0.15s" }}
            onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.background = "#374151"}
            onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.background = "#1F2937"}>
            ＋ 追加
          </button>
        </div>
        {addError && <p style={{ fontSize: "11px", color: "#EF4444", marginTop: "5px" }}>{addError}</p>}
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <p style={{ fontSize: "11px", fontWeight: "600", color: "#9CA3AF", marginBottom: "6px", letterSpacing: "0.06em", textTransform: "uppercase" }}>{children}</p>;
}

export default function Home() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("input");
  const [title, setTitle] = useState("");
  const [dateText, setDateText] = useState("");
  const [dates, setDates] = useState<string[]>([]);
  const [participants, setParticipants] = useState(5);
  const [loading, setLoading] = useState(false);
  const [pollUrl, setPollUrl] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function parseDates() {
    if (!dateText.trim()) return;
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/parse-dates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: dateText }) });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      if (!data.dates?.length) throw new Error("候補日が見つかりませんでした");
      setDates(data.dates); setStep("confirm");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "エラー"); }
    finally { setLoading(false); }
  }

  async function createPoll() {
    if (!title.trim() || dates.length === 0) return;
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/polls", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, dates, expectedParticipants: participants }) });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setPollUrl(`${window.location.origin}/poll/${data.id}`); setStep("done");
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "エラー"); }
    finally { setLoading(false); }
  }

  function copyUrl() { navigator.clipboard.writeText(pollUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); }

  return (
    <div className="page-bg" style={{ justifyContent: "center" }}>

      {/* ちゃまロゴ */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px", marginBottom: "32px" }}>
        <div style={{ position: "relative" }}>
          <div style={{ width: "52px", height: "52px", background: "linear-gradient(135deg, #6366F1, #8B5CF6, #A78BFA)", borderRadius: "16px", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 32px rgba(99,102,241,0.6), 0 8px 24px rgba(0,0,0,0.3)", fontSize: "24px" }}>
            📅
          </div>
          <div style={{ position: "absolute", top: "-8px", right: "-8px", background: "linear-gradient(135deg, #F59E0B, #FBBF24)", borderRadius: "8px", padding: "2px 6px", fontSize: "10px", fontWeight: "800", color: "#0B0F1A", lineHeight: 1.4, boxShadow: "0 2px 8px rgba(245,158,11,0.5)" }}>
            ちゃま
          </div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#F9FAFB", letterSpacing: "-0.03em" }}>調整ちゃま</div>
          <div style={{ fontSize: "12px", color: "#6B7280", marginTop: "2px" }}>日程、決めちゃいましょ ♪</div>
        </div>
      </div>

      {/* ── STEP 1: INPUT ── */}
      {step === "input" && (
        <div className="card" style={{ maxWidth: "500px" }}>
          <div style={{ padding: "28px 28px 20px" }}>
            <h1 style={{ fontSize: "22px", fontWeight: "700", color: "#F9FAFB", letterSpacing: "-0.02em", marginBottom: "4px" }}>新しい調整を作成</h1>
            <p style={{ fontSize: "13px", color: "#6B7280" }}>イベント名と候補日程を入力してください</p>
          </div>
          <div style={{ height: "1px", background: "#1F2937" }} />
          <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: "18px" }}>
            <div>
              <Label>イベント名</Label>
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="例：キックオフMTG" className="input"
                onKeyDown={e => e.key === "Enter" && document.getElementById("date-input")?.focus()}
                onFocus={e => { e.target.style.borderColor = "#6366F1"; e.target.style.boxShadow = "0 0 0 3px rgba(99,102,241,0.15)"; }}
                onBlur={e => { e.target.style.borderColor = "#1F2937"; e.target.style.boxShadow = "none"; }} />
            </div>
            <div>
              <Label>候補日程</Label>
              <div style={{ display: "flex", gap: "8px" }}>
                <input id="date-input" value={dateText} onChange={e => setDateText(e.target.value)} placeholder="例：6月の平日　/　来週　/　7/1〜7/5" className="input" style={{ flex: 1, width: "auto" }}
                  onKeyDown={e => e.key === "Enter" && parseDates()}
                  onFocus={e => { e.target.style.borderColor = "#6366F1"; e.target.style.boxShadow = "0 0 0 3px rgba(99,102,241,0.15)"; }}
                  onBlur={e => { e.target.style.borderColor = "#1F2937"; e.target.style.boxShadow = "none"; }} />
                <button onClick={parseDates} disabled={loading || !dateText.trim() || !title.trim()} className="btn-primary" style={{ flexShrink: 0, whiteSpace: "nowrap", padding: "11px 18px" }}>
                  {loading ? "解析中…" : "✦ AI変換"}
                </button>
              </div>
              <p style={{ fontSize: "11px", color: "#4B5563", marginTop: "5px" }}>自然言語で入力できます — 「6月の平日」「来週」など</p>
            </div>
            {error && <p style={{ fontSize: "13px", color: "#EF4444", background: "rgba(239,68,68,0.08)", padding: "10px 12px", borderRadius: "8px", border: "1px solid rgba(239,68,68,0.2)" }}>{error}</p>}
          </div>
        </div>
      )}

      {/* ── STEP 2: CONFIRM ── */}
      {step === "confirm" && (
        <div className="card" style={{ maxWidth: "560px" }}>
          <div style={{ padding: "22px 28px 16px" }}>
            <button onClick={() => setStep("input")} style={{ background: "none", border: "none", cursor: "pointer", color: "#6B7280", fontSize: "12px", display: "flex", alignItems: "center", gap: "4px", marginBottom: "10px", padding: 0 }}
              onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.color = "#E5E7EB"}
              onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.color = "#6B7280"}>
              ← 戻る
            </button>
            <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#F9FAFB", letterSpacing: "-0.02em", marginBottom: "3px" }}>{title}</h2>
            <p style={{ fontSize: "13px", color: "#6B7280" }}>{dates.length}件の候補日 — 除外はクリック、追加は下のフォームから</p>
          </div>
          <div style={{ height: "1px", background: "#1F2937" }} />
          <div style={{ padding: "20px 28px" }}>
            {dates.length > 0
              ? <CalendarConfirm dates={dates} onToggle={d => setDates(p => p.filter(x => x !== d))} onAdd={d => setDates(p => [...p, d].sort())} />
              : <p style={{ color: "#4B5563", fontSize: "13px", textAlign: "center", padding: "16px 0" }}>候補日がなくなりました</p>}
          </div>
          <div style={{ height: "1px", background: "#1F2937" }} />
          <div style={{ padding: "20px 28px", display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <Label>参加予定人数</Label>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <input type="number" value={participants} onChange={e => setParticipants(Math.max(1, Number(e.target.value)))} min={1} className="input" style={{ width: "80px", textAlign: "center" }}
                  onFocus={e => { e.target.style.borderColor = "#6366F1"; e.target.style.boxShadow = "0 0 0 3px rgba(99,102,241,0.15)"; }}
                  onBlur={e => { e.target.style.borderColor = "#1F2937"; e.target.style.boxShadow = "none"; }} />
                <span style={{ fontSize: "13px", color: "#6B7280" }}>人</span>
              </div>
            </div>
            {error && <p style={{ fontSize: "13px", color: "#EF4444", background: "rgba(239,68,68,0.08)", padding: "10px 12px", borderRadius: "8px", border: "1px solid rgba(239,68,68,0.2)" }}>{error}</p>}
            <button onClick={createPoll} disabled={loading || dates.length === 0}
              style={{
                width: "100%", background: loading || dates.length === 0 ? "#1F2937" : "linear-gradient(135deg, #6366F1, #8B5CF6)",
                color: loading || dates.length === 0 ? "#4B5563" : "white", border: "none", borderRadius: "12px",
                padding: "14px", fontSize: "15px", fontWeight: "700", cursor: loading || dates.length === 0 ? "not-allowed" : "pointer",
                transition: "all 0.15s", letterSpacing: "-0.01em",
                boxShadow: loading || dates.length === 0 ? "none" : "0 4px 20px rgba(99,102,241,0.45)",
              }}
              onMouseEnter={e => { if (!loading && dates.length > 0) { (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-1px)"; (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 8px 28px rgba(99,102,241,0.55)"; } }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = "none"; (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 4px 20px rgba(99,102,241,0.45)"; }}>
              {loading ? "作成中…" : "調整ちゃまを作成する →"}
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 3: DONE ── */}
      {step === "done" && (
        <div className="card" style={{ maxWidth: "500px" }}>
          <div style={{ padding: "36px 28px 28px", textAlign: "center" }}>
            <div style={{ fontSize: "48px", marginBottom: "16px" }}>🎉</div>
            <h2 style={{ fontSize: "22px", fontWeight: "700", color: "#F9FAFB", marginBottom: "6px", letterSpacing: "-0.02em" }}>できたよ〜！</h2>
            <p style={{ fontSize: "13px", color: "#6B7280", marginBottom: "24px" }}>URLを共有してみんなに回答してもらいましょ ♪</p>
            <div style={{ background: "#0B0F1A", border: "1.5px solid #1F2937", borderRadius: "10px", padding: "12px 14px", marginBottom: "14px", wordBreak: "break-all", fontSize: "12px", color: "#6B7280", fontFamily: "monospace", textAlign: "left" }}>
              {pollUrl}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <button onClick={copyUrl}
                style={{ width: "100%", background: copied ? "#1F2937" : "linear-gradient(135deg, #6366F1, #8B5CF6)", color: copied ? "#10B981" : "white", border: copied ? "1px solid rgba(16,185,129,0.3)" : "none", borderRadius: "12px", padding: "14px", fontSize: "15px", fontWeight: "700", cursor: "pointer", transition: "all 0.2s", boxShadow: copied ? "none" : "0 4px 20px rgba(99,102,241,0.45)" }}>
                {copied ? "✓ コピーしました" : "URLをコピー"}
              </button>
              <button onClick={() => router.push(`/poll/${pollUrl.split("/poll/")[1]}/results`)} className="btn-secondary" style={{ width: "100%", padding: "13px" }}>
                結果を見る
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
