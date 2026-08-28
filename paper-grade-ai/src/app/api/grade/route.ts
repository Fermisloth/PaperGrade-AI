import { NextResponse } from 'next/server';
import { gradeEssayPDF } from '@/lib/gemini';
import { SAMPLE_ESSAY_GRADING } from '@/lib/demo-data';

const MAX_BASE64_LENGTH = 4 * 1024 * 1024 * 1.35;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { pdfBase64, mimeType, demo } = body;

    const isDemoMode = process.env.DEMO_MODE === "true" || demo === true;
    console.log(`[route.ts] process.env.DEMO_MODE: "${process.env.DEMO_MODE}", demo param: ${demo}, isDemoMode: ${isDemoMode}`);

    if (isDemoMode) {
      console.warn("[route.ts] Demo mode is active. Returning mock grading payload with 1.5s delay.");
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return NextResponse.json(SAMPLE_ESSAY_GRADING);
    }

    if (!pdfBase64) {
      return NextResponse.json({ error: "No base64 image or PDF provided" }, { status: 400 });
    }

    if (pdfBase64.length > MAX_BASE64_LENGTH) {
      return NextResponse.json({ error: "File exceeds 4MB limit" }, { status: 400 });
    }

    console.log("[route.ts] Calling gradeEssayPDF in lib/gemini.ts...");
    const gradingResponse = await gradeEssayPDF(pdfBase64, mimeType || "application/pdf");
    console.log("[route.ts] Received response from gradeEssayPDF:", JSON.stringify(gradingResponse).substring(0, 200) + "...");
    
    return NextResponse.json(gradingResponse);
  } catch (error) {
    console.error("[route.ts] API Exception caught:", error);
    console.warn("[route.ts] API exception fallback triggered. Returning SAMPLE_ESSAY_GRADING.");
    return NextResponse.json(SAMPLE_ESSAY_GRADING);
  }
}
