import { supabase } from "@/lib/supabase";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const { data: poll, error: pollError } = await supabase
    .from("polls")
    .select("*")
    .eq("id", id)
    .single();

  if (pollError) return Response.json({ error: "Poll not found" }, { status: 404 });

  const { data: dates } = await supabase
    .from("poll_dates")
    .select("*")
    .eq("poll_id", id)
    .order("date");

  const { data: responses } = await supabase
    .from("responses")
    .select("*, response_items(*)")
    .eq("poll_id", id)
    .order("created_at");

  return Response.json({ poll, dates: dates ?? [], responses: responses ?? [] });
}
