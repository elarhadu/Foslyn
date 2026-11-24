import { redirect } from "next/navigation";
import type { Line } from "./types";

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const num = (fd: FormData, k: string) => Number(fd.get(k) || 0);

export function lines(fd: FormData): Line[] {
  const parsed = JSON.parse(String(fd.get("lines") || "[]")) as Line[];
  return parsed.filter((l) => l.product_id && (l.qty > 0 || (l.qty_waybill ?? 0) > 0));
}

// Send the user back to a form with a message shown by <Notice>.
export function fail(path: string, message: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}error=${encodeURIComponent(message)}`);
}
