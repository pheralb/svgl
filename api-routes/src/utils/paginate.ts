import type { Request, Response } from "express";

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 50;

export const PAGINATION_HEADERS = [
  "Link",
  "X-Total-Count",
  "X-Total-Pages",
  "X-Page",
  "X-Per-Page",
];

type PaginationResult<T> =
  { ok: true; items: T[] } | { ok: false; error: string };

const parsePositiveInt = (value: unknown): number | null => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n > 0 ? n : null;
};

export const paginate = <T>(
  req: Request,
  res: Response,
  items: T[],
): PaginationResult<T> => {
  const rawPage = req.query["page"];
  const rawLimit = req.query["limit"];

  if (rawPage === undefined) {
    if (rawLimit === undefined) return { ok: true, items };
    const limit = parsePositiveInt(rawLimit);
    return { ok: true, items: limit ? items.slice(0, limit) : items };
  }

  const page = parsePositiveInt(rawPage);
  if (!page) {
    return { ok: false, error: "`page` must be a positive integer" };
  }

  const limit =
    rawLimit === undefined ? DEFAULT_PAGE_SIZE : parsePositiveInt(rawLimit);
  if (!limit || limit > MAX_PAGE_SIZE) {
    return {
      ok: false,
      error: `\`limit\` must be an integer between 1 and ${MAX_PAGE_SIZE}`,
    };
  }

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;

  res.setHeader("X-Total-Count", total);
  res.setHeader("X-Total-Pages", totalPages);
  res.setHeader("X-Page", page);
  res.setHeader("X-Per-Page", limit);
  res.setHeader("Link", buildLinkHeader(req, page, totalPages, limit));

  return { ok: true, items: items.slice(start, start + limit) };
};

const buildLinkHeader = (
  req: Request,
  page: number,
  totalPages: number,
  limit: number,
): string => {
  const url = new URL(req.originalUrl, `${req.protocol}://${req.get("host")}`);
  const linkTo = (p: number, rel: string) => {
    url.searchParams.set("page", String(p));
    url.searchParams.set("limit", String(limit));
    return `<${url.toString()}>; rel="${rel}"`;
  };

  const links = [linkTo(1, "first")];
  if (page > 1) links.push(linkTo(Math.min(page - 1, totalPages), "prev"));
  if (page < totalPages) links.push(linkTo(page + 1, "next"));
  links.push(linkTo(totalPages, "last"));
  return links.join(", ");
};
