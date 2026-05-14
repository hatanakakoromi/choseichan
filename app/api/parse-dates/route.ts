import { NextRequest } from "next/server";

const MODELS = ["gemini-2.5-flash-lite", "gemini-2.0-flash-lite", "gemini-2.0-flash", "gemini-2.5-flash"];

async function callGemini(model: string, prompt: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`${res.status} ${JSON.stringify(err?.error?.message ?? err)}`);
  }
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
}

export async function POST(request: NextRequest) {
  const { text } = await request.json();

  const today = new Date().toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const prompt = `今日は${today}です。
以下の日程表現を解析して、具体的な日付のリストをJSON配列で返してください。

ルール:
- 日本の祝日は除外する
- 「平日」指定の場合は土日を除外する
- 日付フォーマットは "YYYY-MM-DD"
- 最大20日まで
- 過去の日付は含めない
- JSONのみ返す（説明文は不要）

日程表現: "${text}"

例の出力: ["2026-06-02", "2026-06-03", "2026-06-04"]`;

  let lastError = "";
  for (const model of MODELS) {
    try {
      const responseText = await callGemini(model, prompt);
      const jsonMatch = responseText.trim().match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error("JSONが見つかりませんでした");
      const dates: string[] = JSON.parse(jsonMatch[0]);
      return Response.json({ dates, model });
    } catch (e: unknown) {
      lastError = e instanceof Error ? e.message : String(e);
    }
  }

  return Response.json({ error: lastError }, { status: 500 });
}
