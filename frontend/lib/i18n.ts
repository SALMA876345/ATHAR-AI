import en from "@/messages/en.json";
import ar from "@/messages/ar.json";

export type Locale = "en" | "ar";
export type Dictionary = typeof en;

export function normalizeLocale(raw?: string): Locale {
  return raw === "ar" ? "ar" : "en";
}

export function getDictionary(locale: Locale): Dictionary {
  return locale === "ar" ? ar : en;
}

export function isRTL(locale: Locale): boolean {
  return locale === "ar";
}

export function localizedField(
  locale: Locale,
  enValue?: string | null,
  arValue?: string | null
): string {
  if (locale === "ar") {
    return (arValue && arValue.trim()) || enValue || "";
  }
  return (enValue && enValue.trim()) || arValue || "";
}

export function categoryLabel(locale: Locale, categoryKey: string): string {
  const dict = getDictionary(locale);
  const cats = dict.categories as Record<string, string>;
  return cats[categoryKey] || categoryKey.replace(/_/g, " ");
}
