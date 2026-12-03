import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";

/** سرو فونت سفارشی — با کش طولانی و بدون نیاز به لاگین (فونت عمومی است). */
export async function GET() {
  const settings = await getSettings();
  if (!settings.brandFontAssetKey) return new Response("no font", { status: 404 });

  const asset = await prisma.asset.findUnique({ where: { key: settings.brandFontAssetKey } });
  if (!asset) return new Response("no font", { status: 404 });

  return new Response(new Uint8Array(asset.data), {
    headers: {
      "Content-Type": asset.mime,
      "Content-Length": String(asset.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      "Access-Control-Allow-Origin": "*"
    }
  });
}
