export const dynamic = "force-dynamic";

import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { PassportActionBar } from "./PrintButton";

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
      by: ["categoryId", "condition"],
      where: { roomId: id },
      _count: { _all: true },
    }),
  ]);

  if (!room) {
    notFound();
  }

  const categoryIds = Array.from(new Set(groupedDevices.map((g) => g.categoryId)));
  const categories =
    categoryIds.length > 0
      ? await prisma.deviceCategory.findMany({
          where: { id: { in: categoryIds } },
          select: { id: true, name: true },
        })
      : [];

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const summaryMap = new Map<
    string,
    { categoryId: string; categoryName: string; working: number; broken: number; total: number }
  >();

  for (const g of groupedDevices) {
    const existing = summaryMap.get(g.categoryId) || {
      categoryId: g.categoryId,
      categoryName: categoryMap.get(g.categoryId) || "Noma'lum kategoriya",
      working: 0,
      broken: 0,
      total: 0,
    };
    if (g.condition === "BROKEN") {
      existing.broken += g._count._all;
    } else {
      existing.working += g._count._all;
    }
    existing.total += g._count._all;
    summaryMap.set(g.categoryId, existing);
  }

  const summaryRows = Array.from(summaryMap.values()).sort(
    (a, b) => b.total - a.total || a.categoryName.localeCompare(b.categoryName)
  );

  const totalWorking = summaryRows.reduce((sum, row) => sum + row.working, 0);
  const totalBroken = summaryRows.reduce((sum, row) => sum + row.broken, 0);
  const totalCount = summaryRows.reduce((sum, row) => sum + row.total, 0);
  const currentYear = new Date().getFullYear();

  return (
    <div className="max-w-4xl mx-auto space-y-6 print:max-w-none print:space-y-0">
      {/* Action Bar (Faqat ekranda ko'rinadi, qog'ozga chiqmaydi; UZ/RU lokalizatsiyalangan) */}
      <PassportActionBar />

      {/* A4 Passport Sheet (Rasmiy davlat tilida qoladi) */}
      <article className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-8 md:p-12 print:rounded-none print:border-0 print:shadow-none print:p-0">
        {/* Document Header */}
        <header className="text-center border-b-2 border-slate-800 pb-4 sm:pb-5 mb-6 sm:mb-8">
          <p className="text-xs uppercase tracking-widest text-slate-600 font-semibold">
            Andijon viloyati Pedagogik mahorat markazi
          </p>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-wide text-slate-900 mt-2">
            XONA PASPORTI
          </h1>
        </header>

        {/* Room Info Grid */}
        <section className="mb-6 sm:mb-8 border border-slate-300 rounded-xl overflow-hidden print:rounded-none">
          <table className="w-full text-xs sm:text-sm print:text-sm border-collapse">
            <tbody className="divide-y divide-slate-300">
              <tr>
                <td className="px-3 py-2.5 sm:px-4 sm:py-3 print:px-4 print:py-3 font-semibold bg-slate-50 text-slate-700 w-32 sm:w-56 print:w-56 border-r border-slate-300 align-top">
                  Bino:
                </td>
                <td className="px-3 py-2.5 sm:px-4 sm:py-3 print:px-4 print:py-3 font-medium text-slate-900 break-words">
                  {room.building?.name || "-"}
                  {room.building?.address ? ` (${room.building.address})` : ""}
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 sm:px-4 sm:py-3 print:px-4 print:py-3 font-semibold bg-slate-50 text-slate-700 border-r border-slate-300 align-top">
                  Qavat:
                </td>
                <td className="px-3 py-2.5 sm:px-4 sm:py-3 print:px-4 print:py-3 font-medium text-slate-900">
                  {room.floor !== null && room.floor !== undefined ? `${room.floor}-qavat` : "-"}
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 sm:px-4 sm:py-3 print:px-4 print:py-3 font-semibold bg-slate-50 text-slate-700 border-r border-slate-300 align-top">
                  Xona raqami / nomi:
                </td>
                <td className="px-3 py-2.5 sm:px-4 sm:py-3 print:px-4 print:py-3 font-bold text-sm sm:text-base print:text-base text-slate-900 break-words">
                  {room.name}
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 sm:px-4 sm:py-3 print:px-4 print:py-3 font-semibold bg-slate-50 text-slate-700 border-r border-slate-300 align-top">
                  Kafedra / Bo&apos;lim:
                </td>
                <td className="px-3 py-2.5 sm:px-4 sm:py-3 print:px-4 print:py-3 font-medium text-slate-900 break-words">
                  {room.department || "Biriktirilmagan"}
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 sm:px-4 sm:py-3 print:px-4 print:py-3 font-semibold bg-slate-50 text-slate-700 border-r border-slate-300 align-top">
                  Xona mas&apos;uli (F.I.Sh):
                </td>
                <td className="px-3 py-2.5 sm:px-4 sm:py-3 print:px-4 print:py-3 font-semibold text-slate-900 break-words">
                  {room.responsiblePerson || "Biriktirilmagan"}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Category Summary Table */}
        <section className="mb-8 sm:mb-12">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 uppercase tracking-wide mb-3">
            Xonadagi qurilmalar jamlanmasi
          </h2>
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-xs sm:text-sm print:text-sm border border-slate-400 border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-800">
                  <th className="border border-slate-400 px-2 py-2 sm:px-3 sm:py-2.5 print:px-3 print:py-2.5 w-10 sm:w-14 print:w-14 text-center font-bold">№</th>
                  <th className="border border-slate-400 px-2.5 py-2 sm:px-4 sm:py-2.5 print:px-4 print:py-2.5 text-left font-bold">
                    Qurilma kategoriyasi
                  </th>
                  <th className="border border-slate-400 px-2 py-2 sm:px-3 sm:py-2.5 print:px-3 print:py-2.5 w-16 sm:w-24 print:w-24 text-center font-bold">
                    Yaroqli
                  </th>
                  <th className="border border-slate-400 px-2 py-2 sm:px-3 sm:py-2.5 print:px-3 print:py-2.5 w-16 sm:w-24 print:w-24 text-center font-bold">
                    Yaroqsiz
                  </th>
                  <th className="border border-slate-400 px-2 py-2 sm:px-3 sm:py-2.5 print:px-3 print:py-2.5 w-14 sm:w-24 print:w-24 text-center font-bold">
                    Jami
                  </th>
                </tr>
              </thead>
              <tbody>
                {summaryRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="border border-slate-400 px-4 py-6 text-center text-slate-500 italic"
                    >
                      Ushbu xonada hozircha qurilmalar ro&apos;yxatga olinmagan.
                    </td>
                  </tr>
                ) : (
                  summaryRows.map((row, index) => (
                    <tr key={row.categoryId}>
                      <td className="border border-slate-400 px-2 py-2 sm:px-3 sm:py-2.5 print:px-3 print:py-2.5 text-center font-medium">
                        {index + 1}
                      </td>
                      <td className="border border-slate-400 px-2.5 py-2 sm:px-4 sm:py-2.5 print:px-4 print:py-2.5 font-medium text-slate-900">
                        {row.categoryName}
                      </td>
                      <td className="border border-slate-400 px-2 py-2 sm:px-3 sm:py-2.5 print:px-3 print:py-2.5 text-center font-semibold text-emerald-700">
                        {row.working}
                      </td>
                      <td className="border border-slate-400 px-2 py-2 sm:px-3 sm:py-2.5 print:px-3 print:py-2.5 text-center font-semibold text-red-700">
                        {row.broken}
                      </td>
                      <td className="border border-slate-400 px-2 py-2 sm:px-3 sm:py-2.5 print:px-3 print:py-2.5 text-center font-bold text-slate-900">
                        {row.total}
                      </td>
                    </tr>
                  ))
                )}
                <tr className="bg-slate-100 font-bold">
                  <td colSpan={2} className="border border-slate-400 px-2.5 py-2.5 sm:px-4 sm:py-3 print:px-4 print:py-3 text-right uppercase">
                    JAMI:
                  </td>
                  <td className="border border-slate-400 px-2 py-2.5 sm:px-3 sm:py-3 print:px-3 print:py-3 text-center text-emerald-800">
                    {totalWorking}
                  </td>
                  <td className="border border-slate-400 px-2 py-2.5 sm:px-3 sm:py-3 print:px-3 print:py-3 text-center text-red-700">
                    {totalBroken}
                  </td>
                  <td className="border border-slate-400 px-2 py-2.5 sm:px-3 sm:py-3 print:px-3 print:py-3 text-center text-sm sm:text-base print:text-base">
                    {totalCount}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Signatures Block */}
        <footer className="pt-4 sm:pt-6 space-y-5 sm:space-y-6 text-xs sm:text-sm print:text-sm text-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-2">
              <span className="font-semibold whitespace-nowrap">Xona mas&apos;uli:</span>
              <span className="inline-block w-28 sm:w-48 print:w-48 border-b border-slate-700" />
              <span className="text-slate-700">
                ({room.responsiblePerson || "F.I.Sh"})
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-2">
              <span className="font-semibold whitespace-nowrap">Tasdiqlayman:</span>
              <span className="inline-block w-28 sm:w-48 print:w-48 border-b border-slate-700" />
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
