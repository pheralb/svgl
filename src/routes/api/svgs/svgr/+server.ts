import type { RequestEvent } from "@sveltejs/kit";

import { redirect } from "@sveltejs/kit";
import { optimizeSvg } from "@/utils/optimizeSvg";
import { getComponentCode } from "@/templates/getComponentCode";

export const GET = async () => {
  return redirect(301, "https://svgl.app/api");
};

export const POST = async ({ request }: RequestEvent) => {
  try {
    const body = await request.json();

    let svgCode = body.code;
    const shouldOptimize = body.optimize !== false;

    if (shouldOptimize) {
      svgCode = optimizeSvg({ svgCode });
    }

    const code = getComponentCode({
      svg: svgCode,
      framework: "react",
      name: body.name,
      typescript: Boolean(body.typescript),
      exportType: "directly",
    });

    return Response.json({ data: code }, { status: 200 });
  } catch (error) {
    return Response.json(
      { error: `⚠️ api/svgs/svgr - Error: ${error}` },
      { status: 500 },
    );
  }
};
