import { fail, ok } from "@/lib/api";
import { dbConnect } from "@/lib/db";
import { SERVICE_PLATFORMS, getServicePlatformFilter } from "@/lib/service-platforms";
import { Service } from "@/models";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await dbConnect();
    const facets = Object.fromEntries(
      SERVICE_PLATFORMS.map((platform) => [
        platform.id,
        [
          { $match: getServicePlatformFilter(platform) },
          { $count: "serviceCount" },
        ],
      ]),
    );
    const [summary] = await Service.aggregate([
      { $match: { active: true } },
      { $facet: facets },
    ]);

    const platforms = SERVICE_PLATFORMS.flatMap((platform) => {
      const serviceCount = summary?.[platform.id]?.[0]?.serviceCount ?? 0;
      return serviceCount > 0 ? [{ id: platform.id, serviceCount }] : [];
    });

    return ok({ platforms });
  } catch (error) {
    console.error("Unable to load the public service summary.", error);
    return fail("Unable to load public service summary.", 500);
  }
}
