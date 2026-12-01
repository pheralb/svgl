import "dotenv/config";

import cors from "cors";
import express from "express";
import { createClient } from "redis";

// Data Generated:
// Use `pnpm run build:data` to regenerate the /data files.
import { svgsData } from "@/data";
import type { iSVG } from "@/data/types/svg";
import type { Category } from "@/data/types/categories";

// Utils
import { addFullUrl } from "@/utils/addFullUrl";
import { optimizeSvg } from "@/utils/optimizeSvg";
import { logger } from "@/utils/logger";
import { getComponentCode, isFramework } from "@/utils/getComponentCode";
import { paginate, PAGINATION_HEADERS } from "@/utils/paginate";
import { FRAMEWORK_IDS } from "@svgt/core/frameworks";

import { env } from "./env";
import { createRateLimiter } from "./ratelimit";

const fullRouteSvgsData = svgsData.map((svg) => ({
  ...svg,
  route: addFullUrl(svg.route),
  wordmark: svg.wordmark ? addFullUrl(svg.wordmark) : undefined,
})) as iSVG[];

const redis = createClient({
  url: env.REDIS_URL,
  socket: { tls: true, rejectUnauthorized: false },
});
redis.on("error", (err) => logger.error("Redis error:", err));
await redis.connect();
logger.info("Redis connected");

const app = express();

app.set("trust proxy", 1);
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    methods: ["GET", "OPTIONS"],
    exposedHeaders: PAGINATION_HEADERS,
  }),
);
app.use(express.json());
app.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
app.use(createRateLimiter(redis));

// 🌱 GET / — all SVGs with optional search and pagination (?page=&limit=)
app.get("/", (req, res) => {
  const search = req.query["search"];

  let results = fullRouteSvgsData;

  if (typeof search === "string" && search) {
    results = fullRouteSvgsData.filter((svg) =>
      svg.title.toLowerCase().includes(search.toLowerCase()),
    );
    if (results.length === 0) {
      res.status(404).json({ error: "❌ (SVGL - API) SVG not found" });
      return;
    }
  }

  const page = paginate(req, res, results);
  if (!page.ok) {
    res.status(400).json({ error: `❌ (SVGL - API) ${page.error}` });
    return;
  }
  res.json(page.items);
});

// 🌱 GET /categories — category list with totals
app.get("/categories", (_req, res) => {
  const totals: Record<string, number> = {};

  for (const svg of fullRouteSvgsData) {
    const cats = Array.isArray(svg.category) ? svg.category : [svg.category];
    for (const cat of cats) {
      totals[cat] = (totals[cat] ?? 0) + 1;
    }
  }

  res.json(
    Object.entries(totals).map(([category, total]) => ({ category, total })),
  );
});

// 🌱 GET /category/:category — SVGs filtered by category
app.get("/category/:category", (req, res) => {
  const raw = req.params["category"] as string;
  const target = raw.charAt(0).toUpperCase() + raw.slice(1);

  const results = fullRouteSvgsData.filter((svg) => {
    if (typeof svg.category === "string") return svg.category === target;
    if (Array.isArray(svg.category))
      return svg.category.includes(target as Category);
    return false;
  });

  if (results.length === 0) {
    res.status(404).json({ error: "❌ (SVGL - API) Category not found" });
    return;
  }

  const page = paginate(req, res, results);
  if (!page.ok) {
    res.status(400).json({ error: `❌ (SVGL - API) ${page.error}` });
    return;
  }
  res.json(page.items);
});

// 🌱 GET /svg/:filename — fetch SVG file with optional optimization
// or transform it into a framework component with ?framework=react
app.get("/svg/:filename", async (req, res) => {
  const fileName = req.params["filename"] as string;
  const noOptimize = req.query["no-optimize"];
  const framework = req.query["framework"];
  const typescript = req.query["typescript"] !== "false";

  if (
    framework !== undefined &&
    (typeof framework !== "string" || !isFramework(framework))
  ) {
    res.status(400).json({
      error: `❌ (SVGL - API) Invalid framework. Use one of: ${FRAMEWORK_IDS.join(", ")}`,
    });
    return;
  }

  try {
    const response = await fetch(`https://svgl.app/library/${fileName}`);
    if (!response.ok) throw new Error("Network response was not ok");
    const rawSvg = await response.text();
    const svg = noOptimize !== undefined ? rawSvg : optimizeSvg(rawSvg);

    if (framework) {
      try {
        const code = getComponentCode({ svg, framework, fileName, typescript });
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.send(code);
      } catch (err: unknown) {
        res.status(500).json({
          error: `❌ (SVGL - API) Could not transform the SVG - ${err}`,
        });
      }
      return;
    }

    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.send(svg);
  } catch (err: unknown) {
    res
      .status(404)
      .json({ error: `❌ (SVGL - API) SVG file not found - ${err}` });
  }
});

const port = env.PORT ?? 3000;
app.listen(port, () => {
  logger.ready(`Server running on ${env.CORS_ORIGIN}:${port}`);
});
