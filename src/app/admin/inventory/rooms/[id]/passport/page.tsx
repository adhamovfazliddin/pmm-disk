export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import PrintButton from "./PrintButton";

export default async function RoomPassportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") {
    redirect("/login");
  }

  const { id } = await params;

  const [room, groupedDevices] = await Promise.all([
    prisma.room.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        floor: true,
        department: true,
        responsiblePerson: true,
        description: true,
        building: {
          select: {
            name: true,
            address: true,
          },
        },
      },
    }),
    prisma.device.groupBy({
      by: ["categoryId"],
      where: { roomId: id },
      _count: { _all: true },
    }),
  ]);

  if (!room) {
    notFound();
  }

  const categoryIds = groupedDevices.map((g) => g.categoryId);
  const categories =
    categoryIds.length > 0
      ? await prisma.deviceCategory.findMany({
          where: { id: { in: categoryIds } },
          select: { id: true, name: true },
        })
      : [];

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const summaryRows = groupedDevices
    .map((g) => ({
      categoryId: g.categoryId,
      categoryName: categoryMap.get(g.categoryId) || "Noma'lum kategoriya",
      count: g._count._all,
    }))
    .sort((a, b) => b.count - a.count || a.categoryName.localeCompare(b.categoryName));

  const totalCount = summaryRows.reduce((sum, row) => sum + row.count, 0);
  const currentYear = new Date().getFullYear();

  return (
    <div className="max-w-4xl mx-auto space-y-6 print:max-w-none print:space-y-0">
      {/* Action Bar (Faqat ekranda ko'rinadi, qog'ozga chiqmaydi) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111827] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <Link
          href="/admin/inventory"
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Inventarizatsiyaga qaytish
        </Link>
        <PrintButton />
      </div>

      {/* A4 Passport Sheet */}
      <article className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-sm p-8 md:p-12 print:rounded-none print:border-0 print:shadow-none print:p-0">
        {/* Document Header */}
        <header className="text-center border-b-2 border-slate-800 pb-5 mb-8">
          <p className="text-xs uppercase tracking-widest text-slate-600 font-semibold">
            Andijon viloyati Pedagogik mahorat markazi
          </p>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-wide text-slate-900 mt-2">
            XONA PASPORTI
          </h1>
        </header>

        {/* Room Info Grid */}
        <section className="mb-8 border border-slate-300 rounded-xl overflow-hidden print:rounded-none">
          <table className="w-full text-sm border-collapse">
            <tbody className="divide-y divide-slate-300">
              <tr>
                <td className="px-4 py-3 font-semibold bg-slate-50 text-slate-700 w-44 sm:w-56 border-r border-slate-300">
                  Bino:
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {room.building?.name || "-"}
                  {room.building?.address ? ` (${room.building.address})` : ""}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold bg-slate-50 text-slate-700 border-r border-slate-300">
                  Qavat:
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {room.floor !== null && room.floor !== undefined ? `${room.floor}-qavat` : "-"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold bg-slate-50 text-slate-700 border-r border-slate-300">
                  Xona raqami / nomi:
                </td>
                <td className="px-4 py-3 font-bold text-base text-slate-900">
                  {room.name}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold bg-slate-50 text-slate-700 border-r border-slate-300">
                  Kafedra / Bo&apos;lim:
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {room.department || "Biriktirilmagan"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold bg-slate-50 text-slate-700 border-r border-slate-300">
                  Xona mas&apos;uli (F.I.Sh):
                </td>
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {room.responsiblePerson || "Biriktirilmagan"}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Category Summary Table */}
        <section className="mb-12">
          <h2 className="text-base font-bold text-slate-900 uppercase tracking-wide mb-3">
            Xonadagi qurilmalar jamlanmasi
          </h2>
          <table className="w-full text-sm border border-slate-400 border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-800">
                <th className="border border-slate-400 px-3 py-2.5 w-14 text-center font-bold">№</th>
                <th className="border border-slate-400 px-4 py-2.5 text-left font-bold">
                  Qurilma kategoriyasi
                </th>
                <th className="border border-slate-400 px-4 py-2.5 w-28 text-center font-bold">
                  Soni
                </th>
              </tr>
            </thead>
            <tbody>
              {summaryRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="border border-slate-400 px-4 py-6 text-center text-slate-500 italic"
                  >
                    Ushbu xonada hozircha qurilmalar ro&apos;yxatga olinmagan.
                  </td>
                </tr>
              ) : (
                summaryRows.map((row, index) => (
                  <tr key={row.categoryId}>
                    <td className="border border-slate-400 px-3 py-2.5 text-center font-medium">
                      {index + 1}
                    </td>
                    <td className="border border-slate-400 px-4 py-2.5 font-medium text-slate-900">
                      {row.categoryName}
                    </td>
                    <td className="border border-slate-400 px-4 py-2.5 text-center font-bold text-slate-900">
                      {row.count}
                    </td>
                  </tr>
                ))
              )}
              <tr className="bg-slate-100 font-bold">
                <td colSpan={2} className="border border-slate-400 px-4 py-3 text-right uppercase">
                  JAMI:
                </td>
                <td className="border border-slate-400 px-4 py-3 text-center text-base">
                  {totalCount}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Signatures Block */}
        <footer className="pt-6 space-y-6 text-sm text-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-2">
              <span className="font-semibold whitespace-nowrap">Xona mas&apos;uli:</span>
              <span className="inline-block w-48 border-b border-slate-700" />
              <span className="text-slate-700">
                ({room.responsiblePerson || "F.I.Sh"})
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-2">
              <span className="font-semibold whitespace-nowrap">Tasdiqlayman:</span>
              <span className="inline-block w-48 border-b border-slate-700" />
              <span className="text-slate-700">(Imzo / F.I.Sh)</span>
            </div>
          </div>

          <div className="pt-2 text-slate-800 font-medium">
            Sana: «____» ___________________ {currentYear}-y.
          </div>
        </footer>
      </article>
    </div>
  );
}
