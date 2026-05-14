import { supabase } from "@/lib/supabase";
import { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: pollId } = await params;
  const { name, items } = await request.json();

  const { data: existing } = await supabase
    .from("responses")
    .select("id")
    .eq("poll_id", pollId)
    .eq("respondent_name", name)
    .maybeSingle();

  if (existing) {
    return Response.json({ error: "同じ名前で既に回答済みです" }, { status: 400 });
  }

  const { data: response, error: responseError } = await supabase
    .from("responses")
    .insert({ poll_id: pollId, respondent_name: name })
    .select()
    .single();

  if (responseError) return Response.json({ error: responseError.message }, { status: 500 });

  const { error: itemsError } = await supabase.from("response_items").insert(
    items.map((item: { pollDateId: string; status: string }) => ({
      response_id: response.id,
      poll_date_id: item.pollDateId,
      status: item.status,
    }))
  );

  if (itemsError) return Response.json({ error: itemsError.message }, { status: 500 });

  return Response.json({ success: true });
}
