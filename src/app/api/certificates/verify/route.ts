import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawCode = (searchParams.get("code") ?? "").trim().toUpperCase();

  if (!rawCode) {
    return NextResponse.json({ valid: false, error: "Certificate code is required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("certificates")
    .select("certificate_code, student_name, course_title, instructor, issued_at")
    .ilike("certificate_code", rawCode)
    .maybeSingle();

  if (!data) {
    return NextResponse.json({ valid: false });
  }

  return NextResponse.json({
    valid: true,
    certificate: data
  });
}
