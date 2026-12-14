"use client";

import { useState, useMemo } from "react";
import { DoorOpen, Building, Laptop, UserCheck, ChevronDown, ChevronRight, Search, Package } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { DepartmentRoomItem } from "./page";

export default function RoomsViewClient({
  departmentName,
  rooms,
}: {
  departmentName: string;
  rooms: DepartmentRoomItem[];
}) {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedRoomIds, setExpandedRoomIds] = useState<string[]>([]);

  const toggleRoom = (id: string) => {
    setExpandedRoomIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.buildingName.toLowerCase().includes(q) ||
        (r.responsiblePerson || "").toLowerCase().includes(q) ||
        r.devices.some(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            d.model.toLowerCase().includes(q) ||
            d.categoryName.toLowerCase().includes(q)
        )
    );
  }, [rooms, searchQuery]);

  const totalDevices = useMemo(
    () => rooms.reduce((sum, r) => sum + r.devices.length, 0),
    [rooms]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-3xl p-6 md:p-8 text-white shadow-lg shadow-indigo-500/20">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
            <DoorOpen className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              {t("departmentRoomsTitle") || "Kafedra xonalari"}
            </h1>
            <p className="text-blue-100 text-sm mt-1">
              {departmentName} — {t("departmentRoomsDesc") || "xonalar va ulardagi qurilmalar (faqat ko'rish rejimi)"}
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-amber-600">
            <DoorOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t("totalRoomsCount") || "Biriktirilgan xonalar"}
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{rooms.length}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600">
            <Laptop className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t("totalDevicesCount") || "Jami qurilmalar"}
            </p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{totalDevices}</p>
          </div>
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
            placeholder={t("searchRoomsPlaceholder") || "Xona, mas'ul shaxs yoki qurilma bo'yicha qidirish..."}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      {/* Room Cards */}
      {filteredRooms.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] rounded-2xl p-12 text-center border border-slate-200 dark:border-slate-800 shadow-sm">
          <Package className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-slate-600 dark:text-slate-400 font-medium">
            {t("noDepartmentRooms") || "Kafedraga biriktirilgan xonalar topilmadi"}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRooms.map((room, roomIdx) => {
            const isExpanded = expandedRoomIds.includes(room.id);
            return (
              <div
                key={room.id}
                className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleRoom(room.id)}
                  className="w-full text-left p-5 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-1 text-slate-400 shrink-0">
                        {isExpanded ? (
                          <ChevronDown className="w-5 h-5" />
                        ) : (
                          <ChevronRight className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-400">#{roomIdx + 1}</span>
                          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                            {room.name}
                          </h2>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            <Building className="w-3.5 h-3.5" />
                            {room.buildingName}
                            {room.floor !== null && ` • ${room.floor}-qavat`}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-blue-500" />
                            <span>{t("responsiblePerson") || "Mas'ul shaxs"}:</span>
                            <strong className="text-slate-700 dark:text-slate-200">
                              {room.responsiblePerson || (t("unassigned") || "Biriktirilmagan")}
                            </strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pl-8 md:pl-0">
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                        {room.devices.length} {t("devicesUnit") || "ta qurilma"}
                      </span>
                      {room.brokenCount > 0 && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                          {room.brokenCount} {t("conditionBroken") || "Yaroqsiz"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Category summary chips */}
                  {room.categorySummary.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3 pl-8">
                      {room.categorySummary.map((cat) => (
                        <span
                          key={cat.categoryName}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70"
                        >
                          <span>{cat.categoryName}:</span>
                          <strong className="text-blue-600 dark:text-blue-400">{cat.count}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </button>

                {/* Expanded Devices List (Read-Only) */}
                {isExpanded && (
                  <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
                    {room.devices.length === 0 ? (
                      <p className="p-6 text-center text-sm text-slate-500">
                        {t("noDevicesInRoom") || "Bu xonada hozircha qurilmalar yo'q"}
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                          <thead className="bg-slate-100/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-xs uppercase font-semibold">
                            <tr>
                              <th className="px-4 py-3 w-12 text-center">№</th>
                              <th className="px-4 py-3">{t("deviceCategory") || "Kategoriya"}</th>
                              <th className="px-4 py-3">{t("deviceName") || "Nomi"}</th>
                              <th className="px-4 py-3">{t("deviceModel") || "Modeli"}</th>
                              <th className="px-4 py-3">{t("deviceCondition") || "Holati"}</th>
                              <th className="px-4 py-3">{t("inventoryCode") || "Inventar / Seriya"}</th>
                              <th className="px-4 py-3">{t("specifications") || "Xarakteristika"}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {room.devices.map((device, idx) => (
                              <tr
                                key={device.id}
                                className="hover:bg-white dark:hover:bg-slate-800/40 transition-colors"
                              >
                                <td className="px-4 py-3 text-center text-xs font-semibold text-slate-400">
                                  {idx + 1}
                                </td>
                                <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                                  {device.categoryName}
                                </td>
                                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                  {device.name}
                                </td>
                                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                  {device.model}
                                </td>
                                <td className="px-4 py-3">
                                  {device.condition === "BROKEN" ? (
                                    <div>
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                                        {t("conditionBroken") || "Yaroqsiz"}
                                      </span>
                                      {device.statusNote && (
                                        <p className="text-[11px] text-red-600 dark:text-red-400 mt-0.5">
                                          {device.statusNote}
                                        </p>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                      {t("conditionWorking") || "Yaroqli"}
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                                  {device.inventoryCode || device.serialNumber || "-"}
                                </td>
                                <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                                  <span className="line-clamp-2" title={device.specifications || ""}>
                                    {device.specifications || "-"}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
