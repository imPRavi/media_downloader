import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { providers } from "@/lib/providers";

const schema = z.object({
  source: z.enum(["pinterest", "instagram"]).default("pinterest"),
  query: z.string().optional(),
  handle: z.string().optional(),
  type: z.enum(["images", "videos", "both"]).default("both"),
  limit: z.coerce.number().int().min(1).max(30).default(15),
  imageCursor: z.string().optional(),
  videoCursor: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const parsed = schema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const params = parsed.data;
  const provider = providers[params.source];
  if (!provider) {
    return NextResponse.json({ error: "Unknown source" }, { status: 400 });
  }

  try {
    const result = await provider.search(params);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("[search]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Search failed" },
      { status: 502 }
    );
  }
}
