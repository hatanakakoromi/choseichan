import { supabase } from "@/lib/supabase";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const { title, dates, expectedParticipants } = await request.json();

  const { data: poll, error: pollError } = await supabase
    .from("polls")
    .insert({ title, expected_participants: expectedParticipants })
    .select()
    .single();

  if (pollError) return Response.json({ error: pollError.message }, { status: 500 });

  const { error: datesError } = await supabase
    .from("poll_dates")
    .insert(dates.map((date: string) => ({ poll_id: poll.id, date })));

  if (datesError) return Response.json({ error: datesError.message }, { status: 500 });

  return Response.json({ id: poll.id });
}
