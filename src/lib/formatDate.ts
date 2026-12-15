"use client";

import { useEffect, useState } from "react";

export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);
  return hydrated;
}

export function formatStableDate(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "-";
  const iso = d.toISOString().slice(0, 10);
  const [y, m, day] = iso.split("-");
  return `${day}.${m}.${y}`;
}

export function formatLastLogin(
  date: Date | string | null | undefined,
  language: "UZ" | "RU",
  hydrated: boolean
): string {
  if (!date) {
    return language === "RU" ? "Не входил" : "Hech kirmagan";
  }
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) {
    return language === "RU" ? "Не входил" : "Hech kirmagan";
  }

  // Deterministic SSR + first-hydration output to prevent React hydration mismatch
  if (!hydrated) {
    return formatStableDate(d);
  }

  const diffMs = Math.max(0, Date.now() - d.getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) {
    return language === "RU" ? "Только что" : "Hozirgina";
  }
  if (mins < 60) {
    return language === "RU" ? `${mins} мин. назад` : `${mins} daqiqa oldin`;
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return language === "RU" ? `${hours} ч. назад` : `${hours} soat oldin`;
  }
  const days = Math.floor(hours / 24);
  if (days < 30) {
    return language === "RU" ? `${days} дн. назад` : `${days} kun oldin`;
  }
  return formatStableDate(d);
}
