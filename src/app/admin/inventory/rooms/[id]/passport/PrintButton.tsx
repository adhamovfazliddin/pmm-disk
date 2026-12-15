"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export function PassportActionBar() {
  const { t } = useLanguage();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111827] p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
      <Link
        href="/admin/inventory"
        className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
      >
        <ArrowLeft className="w-4 h-4 shrink-0" />
        <span>{t("invBackToInventory")}</span>
      </Link>
      <PrintButton />
    </div>
  );
}

export default function PrintButton() {
  const { t } = useLanguage();
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium shadow-sm transition-colors cursor-pointer"
    >
      <Printer className="w-4 h-4 shrink-0" />
      <span>{t("invPrintPassportA4")}</span>
    </button>
  );
}
