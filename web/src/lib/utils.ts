import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function classifyZodMessage(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const issues = (error as { issues?: { message?: string }[] }).issues;
  if (Array.isArray(issues) && issues.length) return issues[0]?.message || null;
  return null;
}
