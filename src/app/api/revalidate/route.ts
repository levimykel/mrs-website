import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { PRISMIC_CACHE_TAG } from "@/lib/data";

export async function POST(request: Request) {
	const body = await request.json();
	if (body.type === "api-update") revalidateTag(PRISMIC_CACHE_TAG, { expire: 0 });

	return NextResponse.json({ revalidated: true, now: Date.now() });
}
