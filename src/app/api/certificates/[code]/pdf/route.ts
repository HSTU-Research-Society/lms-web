import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const cleanCode = decodeURIComponent(code).trim().toUpperCase();

  const admin = createAdminClient();
  const { data: cert } = await admin
    .from("certificates")
    .select("certificate_code, student_name, course_title, instructor, issued_at")
    .ilike("certificate_code", cleanCode)
    .maybeSingle();

  if (!cert) {
    return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
  }

  // Build formal Landscape A4 Certificate PDF (841.89 x 595.28 pt)
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([841.89, 595.28]);
  const { width, height } = page.getSize();

  const fontSerifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontSerifItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);
  const fontSans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  // Palette (60-30-10 HSTURS system)
  const canvasColor = rgb(0.98, 0.984, 0.992); // #FAFBFD
  const voidColor = rgb(0.027, 0.043, 0.078); // #070B14
  const cobaltColor = rgb(0, 0.337, 0.824); // #0056D2
  const goldColor = rgb(0.831, 0.659, 0.325); // #D4A853
  const mutedColor = rgb(0.322, 0.376, 0.459); // #526075
  const lineColor = rgb(0.84, 0.87, 0.91);

  // Background
  page.drawRectangle({ x: 0, y: 0, width, height, color: canvasColor });

  // Outer Obsidian Frame
  page.drawRectangle({
    x: 28,
    y: 28,
    width: width - 56,
    height: height - 56,
    borderColor: voidColor,
    borderWidth: 2.2
  });

  // Inner Gold Accent Frame
  page.drawRectangle({
    x: 38,
    y: 38,
    width: width - 76,
    height: height - 76,
    borderColor: goldColor,
    borderWidth: 1
  });

  // Top Cobalt Accent Bar
  page.drawRectangle({
    x: 38,
    y: height - 46,
    width: width - 76,
    height: 8,
    color: cobaltColor
  });

  const drawCentered = (
    text: string,
    y: number,
    font: typeof fontSans,
    size: number,
    color: ReturnType<typeof rgb>
  ) => {
    const textWidth = font.widthOfTextAtSize(text, size);
    page.drawText(text, {
      x: (width - textWidth) / 2,
      y,
      size,
      font,
      color
    });
  };

  // Organization Header
  drawCentered("HSTU RESEARCH SOCIETY", height - 102, fontSansBold, 14, voidColor);
  drawCentered("AD ASTRA PER SCIENTIAM", height - 120, fontMono, 9, goldColor);

  // Certificate Title
  drawCentered("Certificate of Completion", height - 186, fontSerifBold, 40, voidColor);

  drawCentered(
    "THIS CERTIFIES THAT",
    height - 228,
    fontSansBold,
    10,
    mutedColor
  );

  // Student Name
  const safeName = cert.student_name.slice(0, 60);
  drawCentered(safeName, height - 282, fontSerifBold, 34, cobaltColor);

  // Divider below name
  page.drawLine({
    start: { x: width / 2 - 170, y: height - 296 },
    end: { x: width / 2 + 170, y: height - 296 },
    thickness: 1,
    color: goldColor
  });

  drawCentered(
    "has successfully completed all required modules and assessments for",
    height - 328,
    fontSerifItalic,
    15,
    mutedColor
  );

  // Course Title (wrap cleanly if long)
  const courseTitle = cert.course_title.slice(0, 90);
  drawCentered(courseTitle, height - 372, fontSansBold, 21, voidColor);

  // Signature & Issue Date Row
  const sigY = 128;
  const formattedDate = new Date(cert.issued_at).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  // Left: Lead Mentor / Instructor
  page.drawLine({
    start: { x: 110, y: sigY + 18 },
    end: { x: 310, y: sigY + 18 },
    thickness: 0.8,
    color: lineColor
  });
  const mentorLabel = (cert.instructor || "HSTU Research Society").slice(0, 36);
  const mentorW = fontSansBold.widthOfTextAtSize(mentorLabel, 11);
  page.drawText(mentorLabel, {
    x: 210 - mentorW / 2,
    y: sigY + 26,
    size: 11,
    font: fontSansBold,
    color: voidColor
  });
  const mentorSub = "Lead Mentor / Cohort Chair";
  const mentorSubW = fontSans.widthOfTextAtSize(mentorSub, 9);
  page.drawText(mentorSub, {
    x: 210 - mentorSubW / 2,
    y: sigY + 2,
    size: 9,
    font: fontSans,
    color: mutedColor
  });

  // Right: Issue Date
  page.drawLine({
    start: { x: width - 310, y: sigY + 18 },
    end: { x: width - 110, y: sigY + 18 },
    thickness: 0.8,
    color: lineColor
  });
  const dateW = fontSansBold.widthOfTextAtSize(formattedDate, 11);
  page.drawText(formattedDate, {
    x: width - 210 - dateW / 2,
    y: sigY + 26,
    size: 11,
    font: fontSansBold,
    color: voidColor
  });
  const dateSub = "Date of Issuance";
  const dateSubW = fontSans.widthOfTextAtSize(dateSub, 9);
  page.drawText(dateSub, {
    x: width - 210 - dateSubW / 2,
    y: sigY + 2,
    size: 9,
    font: fontSans,
    color: mutedColor
  });

  // Footer Verification Metadata
  const origin = new URL(request.url).origin;
  drawCentered(
    `Certificate ID: ${cert.certificate_code}   |   Verify at: ${origin}/verify?code=${cert.certificate_code}`,
    66,
    fontMono,
    8.5,
    mutedColor
  );

  const pdfBytes = await pdfDoc.save();

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="HSTURS-Certificate-${cert.certificate_code}.pdf"`,
      "Cache-Control": "public, max-age=3600, s-maxage=86400"
    }
  });
}
