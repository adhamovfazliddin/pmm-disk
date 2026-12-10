"use client";

import { useState, useMemo, useEffect } from "react";
import { Users, Search, FileText, Eye, Download, Clock, CheckCircle2, XCircle, Phone } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import Pagination from "@/components/ui/Pagination";
import type { DepartmentTeacherRow } from "./page";

function formatDateTime(iso: string | null, neverLabel: string) {
  if (!iso) return neverLabel;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return neverLabel;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function MyTeachersClient({
  departmentName,
  teachers,
}: {
  departmentName: string;
  teachers: DepartmentTeacherRow[];
}) {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (teacher) =>
        teacher.name.toLowerCase().includes(q) ||
        teacher.email.toLowerCase().includes(q) ||
        (teacher.description || "").toLowerCase().includes(q) ||
        (teacher.phone || "").toLowerCase().includes(q)
    );
  }, [teachers, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const totalPages = Math.ceil(filteredTeachers.length / ITEMS_PER_PAGE);
  const paginatedTeachers = filteredTeachers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const summary = useMemo(() => {
    let active = 0;
    let approvedMaterials = 0;
    let totalViews = 0;
    let totalDownloads = 0;
    for (const item of teachers) {
      if (item.isActive) active += 1;
      approvedMaterials += item.approvedMaterials;
      totalViews += item.views;
      totalDownloads += item.downloads;
    }
    return {
      total: teachers.length,
      active,
      approvedMaterials,
      totalViews,
      totalDownloads,
    };
  }, [teachers]);

  const neverLoggedInText = t("neverLoggedIn") || "Kirmagan";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl p-6 md:p-8 text-white shadow-lg shadow-blue-500/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
              <Users className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                {t("myTeachersTitle") || "Mening o'qituvchilarim"}
              </h1>
              <p className="text-blue-100 text-sm mt-1">
                {departmentName
                  ? `${departmentName} — ${t("myTeachersDesc") || "kafedra o'qituvchilari va ularning faolligi"}`
                  : t("myTeachersDesc") || "Kafedra o'qituvchilari va ularning faolligi"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t("totalTeachersCount") || "Jami o'qituvchilar"}
            </span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{summary.total}</p>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
            {summary.active} {t("activeStatus") || "Faol"}
          </p>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t("approvedMaterialsCount") || "Tasdiqlangan materiallar"}
            </span>
            <FileText className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {summary.approvedMaterials}
          </p>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t("viewsCount") || "Ko'rishlar"}
            </span>
            <Eye className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {summary.totalViews}
          </p>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t("downloadsCount") || "Yuklab olishlar"}
            </span>
            <Download className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {summary.totalDownloads}
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white dark:bg-[#111827] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("searchTeachersPlaceholder") || "F.I.Sh, email yoki ilmiy unvon bo'yicha qidirish..."}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      {/* Empty state */}
      {filteredTeachers.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] rounded-2xl p-12 text-center border border-slate-200 dark:border-slate-800 shadow-sm">
          <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-slate-600 dark:text-slate-400 font-medium">
            {t("noTeachersFound") || "O'qituvchilar topilmadi"}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white dark:bg-[#111827] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs uppercase font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3.5 w-12 text-center">№</th>
                    <th className="px-5 py-3.5">{t("fullName") || "F.I.Sh"}</th>
                    <th className="px-5 py-3.5">Email</th>
                    <th className="px-5 py-3.5 text-center">{t("materials") || "Materiallar"}</th>
                    <th className="px-5 py-3.5 text-center">{t("viewsCount") || "Ko'rishlar"}</th>
                    <th className="px-5 py-3.5 text-center">{t("downloadsCount") || "Yuklab olishlar"}</th>
                    <th className="px-5 py-3.5">{t("lastLogin") || "Oxirgi kirish"}</th>
                    <th className="px-5 py-3.5 text-center">{t("status") || "Holat"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {paginatedTeachers.map((teacher, index) => {
                    const rowNumber = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                    return (
                      <tr
                        key={teacher.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="px-4 py-4 text-center text-xs font-semibold text-slate-400">
                          {rowNumber}
                        </td>
                        <td className="px-5 py-4">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {teacher.name}
                          </div>
                          {teacher.description && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {teacher.description}
                            </div>
                          )}
                          {teacher.phone && (
                            <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3" /> {teacher.phone}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                          {teacher.email}
                        </td>
                        <td className="px-5 py-4 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <span
                              className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                              title={t("approved") || "Tasdiqlangan"}
                            >
                              {teacher.approvedMaterials}
                            </span>
                            {teacher.pendingMaterials > 0 && (
                              <span
                                className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
                                title={t("pending") || "Kutilmoqda"}
                              >
                                +{teacher.pendingMaterials}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-center font-medium text-slate-700 dark:text-slate-300">
                          {teacher.views}
                        </td>
                        <td className="px-5 py-4 text-center font-medium text-slate-700 dark:text-slate-300">
                          {teacher.downloads}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {formatDateTime(teacher.lastLoginAt, neverLoggedInText)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          {teacher.isActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {t("activeStatus") || "Faol"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                              <XCircle className="w-3.5 h-3.5" />
                              {t("inactiveStatus") || "Nofaol"}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {paginatedTeachers.map((teacher, index) => {
              const rowNumber = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
              return (
                <div
                  key={teacher.id}
                  className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-slate-400 mr-2">#{rowNumber}</span>
                      <span className="font-semibold text-slate-900 dark:text-white break-words">
                        {teacher.name}
                      </span>
                      {teacher.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {teacher.description}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-1">
                        {teacher.email}
                      </p>
                    </div>
                    {teacher.isActive ? (
                      <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                        {t("activeStatus") || "Faol"}
                      </span>
                    ) : (
                      <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                        {t("inactiveStatus") || "Nofaol"}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center text-xs">
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-2">
                      <div className="text-slate-400">{t("materials") || "Materiallar"}</div>
                      <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                        {teacher.approvedMaterials}
                        {teacher.pendingMaterials > 0 && (
                          <span className="text-amber-600 ml-1">(+{teacher.pendingMaterials})</span>
                        )}
                      </div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-2">
                      <div className="text-slate-400">{t("viewsCount") || "Ko'rishlar"}</div>
                      <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                        {teacher.views}
                      </div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-2">
                      <div className="text-slate-400">{t("downloadsCount") || "Yuklab olish"}</div>
                      <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                        {teacher.downloads}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{t("lastLogin") || "Oxirgi kirish"}:</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {formatDateTime(teacher.lastLoginAt, neverLoggedInText)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </>
      )}
    </div>
  );
}
