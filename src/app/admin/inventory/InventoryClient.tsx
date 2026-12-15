"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { Plus, Edit, Trash2, Search, Download, Upload, Package, Building, DoorOpen, Laptop, Settings, X, Layers, ChevronDown, ChevronRight, FileText, ExternalLink, CheckCircle2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { 
  createCategory, deleteCategory, updateCategory, seedDefaultCategories,
  createBuilding, updateBuilding, deleteBuilding,
  createRoom, updateRoom, deleteRoom,
  createDevice, updateDevice, deleteDevice, bulkMoveDevices, bulkDeleteDevices, bulkImportDevices,
  bulkCreateRoomDevices, bulkUpdateDeviceCondition
} from "@/app/actions/inventory";
import Modal from "@/components/ui/Modal";

type Tab = "overview" | "buildings" | "rooms" | "devices" | "categories";

const COMMON_DIVISIONS = [
  "Raqamli texnologiyalar rivojlantirish bo'limi",
  "O'quv-metodik bo'lim",
  "Buxgalteriya",
  "Kadrlar bo'limi",
  "Kutubxona",
  "Xo'jalik bo'limi",
  "Devonxona",
  "Ma'naviyat va ma'rifat bo'limi",
  "Axborot resurs markazi (ARM)",
  "Direktor xonasi",
  "O'rinbosarlar xonasi"
];


type BulkDeviceRow = {
  categoryId: string;
  name: string;
  model: string;
  quantity: number;
  specifications: string;
  condition: "WORKING" | "BROKEN";
  statusNote: string;
};

const emptyBulkRow = (): BulkDeviceRow => ({
  categoryId: "", name: "", model: "", quantity: 1, specifications: "", condition: "WORKING", statusNote: ""
});

const normalizeCategoryText = (text: string) =>
  (text || "")
    .toLowerCase()
    .replace(/elekrton/g, "elektron")
    .trim();

const extractCategoryGroupLabel = (name: string) => {
  const firstWord = normalizeCategoryText(name).split(/\s+/)[0] || "";
  if (!firstWord) return "";
  return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
};

export default function InventoryClient({ 
  initialCategories, 
  initialBuildings, 
  initialRooms, 
  initialDevices,
  initialDepartments = []
}: any) {
  const { t } = useLanguage();
  const router = useRouter();
  
  // Tab state ni saqlab qolish
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [isMounted, setIsMounted] = useState(false);
  
  useEffect(() => {
    const savedTab = sessionStorage.getItem("inventoryActiveTab") as Tab;
    if (savedTab) setActiveTab(savedTab);
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted) {
      sessionStorage.setItem("inventoryActiveTab", activeTab);
    }
  }, [activeTab, isMounted]);
  
  // State variables for data
  const [categories, setCategories] = useState(initialCategories);
  const [buildings, setBuildings] = useState(initialBuildings);
  const [rooms, setRooms] = useState(initialRooms);
  const [rawDevices, setRawDevices] = useState(initialDevices);

  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  useEffect(() => {
    setBuildings(initialBuildings);
  }, [initialBuildings]);

  useEffect(() => {
    setRooms(initialRooms);
  }, [initialRooms]);

  useEffect(() => {
    setRawDevices(initialDevices);
  }, [initialDevices]);

  const categoriesById = useMemo(
    () => new Map<string, any>(categories.map((c: any) => [c.id, c])),
    [categories]
  );

  const roomsById = useMemo(
    () => new Map<string, any>(rooms.map((r: any) => [r.id, r])),
    [rooms]
  );

  const devices = useMemo(
    () =>
      rawDevices.map((d: any) => ({
        ...d,
        category: d.category ?? categoriesById.get(d.categoryId) ?? null,
        room: d.room ?? (d.roomId ? roomsById.get(d.roomId) ?? null : null),
      })),
    [rawDevices, categoriesById, roomsById]
  );
  
  // Modals
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isBuildingModalOpen, setIsBuildingModalOpen] = useState(false);
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isBulkMoveModalOpen, setIsBulkMoveModalOpen] = useState(false);
  const [isBulkConditionModalOpen, setIsBulkConditionModalOpen] = useState(false);
  const [bulkConditionNote, setBulkConditionNote] = useState("");
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Bulk Move State
  const [selectedDeviceIds, setSelectedDeviceIds] = useState<string[]>([]);
  const [bulkMoveTargetRoomId, setBulkMoveTargetRoomId] = useState("");
  
  // Forms
  const [categoryName, setCategoryName] = useState("");
  const [categoryDefaultName, setCategoryDefaultName] = useState("");
  const [categoryDefaultModel, setCategoryDefaultModel] = useState("");
  const [categorySpecTemplate, setCategorySpecTemplate] = useState("");
  const [buildingData, setBuildingData] = useState({ id: "", name: "", address: "", description: "" });
  const [roomData, setRoomData] = useState({ id: "", name: "", floor: "", description: "", buildingId: "", responsiblePerson: "", department: "" });
  const [filterRoomDepartment, setFilterRoomDepartment] = useState("ALL");
  const [roomSearchQuery, setRoomSearchQuery] = useState("");
  const [filterRoomBuilding, setFilterRoomBuilding] = useState("ALL");
  const [filterRoomFloor, setFilterRoomFloor] = useState("ALL");
  const [deviceData, setDeviceData] = useState<{
    id: string;
    name: string;
    model: string;
    serialNumber: string;
    inventoryCode: string;
    specifications: string;
    description: string;
    condition: "WORKING" | "BROKEN";
    statusNote: string;
    categoryId: string;
    roomId: string;
    quantity: number;
  }>({
    id: "", name: "", model: "", serialNumber: "", inventoryCode: "", 
    specifications: "", description: "", condition: "WORKING", statusNote: "", categoryId: "", roomId: "", quantity: 1
  });

  // Bulk Add state
  const [bulkBuildingId, setBulkBuildingId] = useState("");
  const [bulkRoomId, setBulkRoomId] = useState("");
  const [bulkRows, setBulkRows] = useState<BulkDeviceRow[]>([emptyBulkRow()]);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("ALL");
  const [filterBuilding, setFilterBuilding] = useState("ALL");
  const [filterCondition, setFilterCondition] = useState<"ALL" | "WORKING" | "BROKEN">("ALL");
  
  // Accordion state (Qurilmalar guruhlari uchun)
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);

  // Umumiy (Overview) bo'limi filtrlari va tanlangan kategoriya modali state'lari
  const [overviewConditionFilter, setOverviewConditionFilter] = useState<"ALL" | "WORKING" | "BROKEN">("ALL");
  const [overviewSearchQuery, setOverviewSearchQuery] = useState("");
  const [overviewGroupFilter, setOverviewGroupFilter] = useState("ALL");
  const [selectedOverviewCategoryId, setSelectedOverviewCategoryId] = useState<string | null>(null);
  const [overviewModalRoomSearch, setOverviewModalRoomSearch] = useState("");

  // Har bir kategoriya bo'yicha Yaroqli / Yaroqsiz / Jami sonlari
  const { workingDevicesCount, brokenDevicesCount, categoryConditionStats } = useMemo(() => {
    let working = 0;
    let broken = 0;
    const stats = new Map<string, { total: number; working: number; broken: number }>();

    for (const d of devices) {
      const isBroken = d.condition === "BROKEN";
      if (isBroken) broken += 1;
      else working += 1;

      const entry = stats.get(d.categoryId) || { total: 0, working: 0, broken: 0 };
      entry.total += 1;
      if (isBroken) entry.broken += 1;
      else entry.working += 1;
      stats.set(d.categoryId, entry);
    }

    return {
      workingDevicesCount: working,
      brokenDevicesCount: broken,
      categoryConditionStats: stats,
    };
  }, [devices]);

  const getOverviewCategoryCount = (categoryId: string, fallbackTotal: number) => {
    const stat = categoryConditionStats.get(categoryId);
    if (!stat) return overviewConditionFilter === "ALL" ? fallbackTotal : 0;
    if (overviewConditionFilter === "WORKING") return stat.working;
    if (overviewConditionFilter === "BROKEN") return stat.broken;
    return stat.total;
  };

  const overviewTypeGroups = useMemo(() => {
    const groups = new Map<string, { categoryCount: number; deviceCount: number }>();
    for (const c of categories) {
      const label = extractCategoryGroupLabel(c.name || "");
      const countForCondition = getOverviewCategoryCount(c.id, c._count?.devices || 0);
      if (label.length >= 2) {
        const prev = groups.get(label) || { categoryCount: 0, deviceCount: 0 };
        groups.set(label, {
          categoryCount: prev.categoryCount + 1,
          deviceCount: prev.deviceCount + countForCondition,
        });
      }
    }
    return Array.from(groups.entries())
      .filter(([, stats]) =>
        stats.categoryCount >= 2 &&
        (overviewConditionFilter === "ALL" || stats.deviceCount > 0)
      )
      .map(([label, stats]) => ({
        label,
        categoryCount: stats.categoryCount,
        deviceCount: stats.deviceCount,
      }))
      .sort(
        (a, b) =>
          b.deviceCount - a.deviceCount ||
          a.label.localeCompare(b.label, undefined, { sensitivity: "base" })
      );
  }, [categories, categoryConditionStats, overviewConditionFilter]);

  const filteredOverviewCategories = useMemo(() => {
    const q = normalizeCategoryText(overviewSearchQuery);
    return [...categories]
      .filter((c: any) => {
        const countForCondition = getOverviewCategoryCount(c.id, c._count?.devices || 0);
        if (overviewConditionFilter !== "ALL" && countForCondition === 0) {
          return false;
        }
        if (overviewGroupFilter !== "ALL") {
          if (extractCategoryGroupLabel(c.name || "") !== overviewGroupFilter) {
            return false;
          }
        }
        if (q) {
          const haystack = normalizeCategoryText(
            `${c.name || ""} ${c.defaultName || ""} ${c.defaultModel || ""} ${c.specTemplate || ""}`
          );
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a: any, b: any) =>
        (a.name || "").localeCompare(b.name || "", undefined, {
          numeric: true,
          sensitivity: "base",
        })
      );
  }, [categories, overviewSearchQuery, overviewGroupFilter, overviewConditionFilter, categoryConditionStats]);

  const filteredOverviewTotalDevices = useMemo(
    () =>
      filteredOverviewCategories.reduce(
        (sum: number, c: any) => sum + getOverviewCategoryCount(c.id, c._count?.devices || 0),
        0
      ),
    [filteredOverviewCategories, categoryConditionStats, overviewConditionFilter]
  );

  const selectedOverviewCategory = useMemo(
    () =>
      selectedOverviewCategoryId
        ? categoriesById.get(selectedOverviewCategoryId) || null
        : null,
    [selectedOverviewCategoryId, categoriesById]
  );

  const selectedCategoryRoomsBreakdown = useMemo(() => {
    if (!selectedOverviewCategoryId) return [];
    const matchingDevices = devices.filter((d: any) => {
      if (d.categoryId !== selectedOverviewCategoryId) return false;
      const cond = d.condition === "BROKEN" ? "BROKEN" : "WORKING";
      if (overviewConditionFilter !== "ALL" && cond !== overviewConditionFilter) {
        return false;
      }
      return true;
    });

    const roomMap = new Map<
      string,
      {
        roomId: string;
        buildingName: string;
        floor: number | null;
        roomName: string;
        department: string;
        responsiblePerson: string;
        count: number;
        workingCount: number;
        brokenCount: number;
        codes: string[];
        notes: string[];
      }
    >();

    for (const d of matchingDevices) {
      const rId = d.roomId || "unassigned";
      const existing = roomMap.get(rId) || {
        roomId: rId,
        buildingName: d.room?.building?.name || "",
        floor: d.room?.floor ?? null,
        roomName: d.room?.name || "Xonaga biriktirilmagan",
        department: d.room?.department || "",
        responsiblePerson: d.room?.responsiblePerson || "",
        count: 0,
        workingCount: 0,
        brokenCount: 0,
        codes: [] as string[],
        notes: [] as string[],
      };
      existing.count += 1;
      if (d.condition === "BROKEN") {
        existing.brokenCount += 1;
        if (d.statusNote && d.statusNote.trim()) {
          const noteTrim = d.statusNote.trim();
          if (!existing.notes.includes(noteTrim)) {
            existing.notes.push(noteTrim);
          }
        }
      } else {
        existing.workingCount += 1;
      }

      const inv = (d.inventoryCode || "").trim();
      const sn = (d.serialNumber || "").trim();
      if (inv && sn && inv !== sn) {
        existing.codes.push(`${inv} (${sn})`);
      } else if (inv) {
        existing.codes.push(inv);
      } else if (sn) {
        existing.codes.push(sn);
      }

      roomMap.set(rId, existing);
    }

    return Array.from(roomMap.values()).sort((a, b) => {
      if (a.roomId === "unassigned") return 1;
      if (b.roomId === "unassigned") return -1;
      const bComp = (a.buildingName || "").localeCompare(
        b.buildingName || "",
        undefined,
        { numeric: true, sensitivity: "base" }
      );
      if (bComp !== 0) return bComp;
      const fA = a.floor ?? 999;
      const fB = b.floor ?? 999;
      if (fA !== fB) return fA - fB;
      return (a.roomName || "").localeCompare(b.roomName || "", undefined, {
        numeric: true,
        sensitivity: "base",
      });
    });
  }, [selectedOverviewCategoryId, devices, overviewConditionFilter]);

  const filteredModalRoomRows = useMemo(() => {
    const q = overviewModalRoomSearch.trim().toLowerCase();
    if (!q) return selectedCategoryRoomsBreakdown;
    return selectedCategoryRoomsBreakdown.filter(
      (row) =>
        row.roomName.toLowerCase().includes(q) ||
        row.buildingName.toLowerCase().includes(q) ||
        row.department.toLowerCase().includes(q) ||
        row.responsiblePerson.toLowerCase().includes(q) ||
        row.codes.some((code) => code.toLowerCase().includes(q)) ||
        row.notes.some((note) => note.toLowerCase().includes(q))
    );
  }, [selectedCategoryRoomsBreakdown, overviewModalRoomSearch]);

  const filteredModalTotalDevices = useMemo(
    () => filteredModalRoomRows.reduce((sum, row) => sum + row.count, 0),
    [filteredModalRoomRows]
  );

  const filteredModalTotalWorking = useMemo(
    () => filteredModalRoomRows.reduce((sum, row) => sum + row.workingCount, 0),
    [filteredModalRoomRows]
  );

  const filteredModalTotalBroken = useMemo(
    () => filteredModalRoomRows.reduce((sum, row) => sum + row.brokenCount, 0),
    [filteredModalRoomRows]
  );

  const exportSelectedCategoryRoomsCSV = () => {
    if (!selectedOverviewCategory) return;
    const header = [
      "№",
      "Kategoriya",
      "Bino",
      "Qavat",
      "Xona",
      "Kafedra / Bo'lim",
      "Xona mas'uli",
      "Inventar / Seriya raqamlari",
      "Yaroqli",
      "Yaroqsiz",
      "Nosozlik izohlari",
      "Jami",
    ];

    const dataRows = filteredModalRoomRows.map((row, idx) => [
      String(idx + 1),
      selectedOverviewCategory.name || "-",
      row.roomId === "unassigned" ? "-" : row.buildingName || "-",
      row.roomId === "unassigned"
        ? "-"
        : row.floor !== null
          ? `${row.floor}-qavat`
          : "-",
      row.roomName,
      row.department || "-",
      row.responsiblePerson || "-",
      row.codes.length > 0 ? row.codes.join(", ") : "-",
      String(row.workingCount),
      String(row.brokenCount),
      row.notes.length > 0 ? row.notes.join("; ") : "-",
      String(row.count),
    ]);

    const totalRow = [
      "",
      selectedOverviewCategory.name || "-",
      "JAMI",
      "",
      `${filteredModalRoomRows.length} ta xona`,
      "",
      "",
      "",
      String(filteredModalTotalWorking),
      String(filteredModalTotalBroken),
      "",
      String(filteredModalTotalDevices),
    ];

    const csvContent =
      "\uFEFF" +
      [header, ...dataRows, totalRow]
        .map((r) =>
          r.map((item) => `"${String(item).replace(/"/g, '""')}"`).join(";")
        )
        .join("\n");

    const safeName = String(selectedOverviewCategory.name || "kategoriya")
      .replace(/[^\w\u0400-\u04FF-]+/g, "_")
      .replace(/^_+|_+$/g, "");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${safeName}_xonalar_${new Date().toLocaleDateString()}.csv`;
    link.click();
  };
  
  // Kategoriya tahrirlash va filtr state'lari
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [categorySyncDevices, setCategorySyncDevices] = useState(false);
  const [categorySearchQuery, setCategorySearchQuery] = useState("");
  const [categoryGroupFilter, setCategoryGroupFilter] = useState("ALL");
  const [categoryStatusFilter, setCategoryStatusFilter] = useState<
    "ALL" | "WITH_SPEC" | "WITHOUT_SPEC" | "WITH_DEVICES" | "EMPTY_DEVICES"
  >("ALL");
  const [categorySortBy, setCategorySortBy] = useState<
    "NAME_ASC" | "DEVICES_DESC" | "NEWEST" | "OLDEST"
  >("NAME_ASC");
  const [ignoreFormAutoFilter, setIgnoreFormAutoFilter] = useState(false);

  // Tezkor tur tugmalari (2 va undan ortiq marta uchragan guruhlar avtomatik chiqadi)
  const categoryTypeGroups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of categories) {
      const label = extractCategoryGroupLabel(c.name || "");
      if (label.length >= 2) {
        counts.set(label, (counts.get(label) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .filter(([, count]) => count >= 2)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, undefined, { sensitivity: "base" }));
  }, [categories]);

  // Aynan bir xil nomli kategoriya mavjudligini tekshirish
  const exactCategoryDuplicate = useMemo(() => {
    const trimmed = categoryName.trim().toLowerCase();
    if (!trimmed) return null;
    return (
      categories.find(
        (c: any) =>
          (c.name || "").trim().toLowerCase() === trimmed &&
          c.id !== editingCategoryId
      ) || null
    );
  }, [categories, categoryName, editingCategoryId]);

  const isAutoFilteringFromForm =
    !editingCategoryId &&
    categorySearchQuery.trim() === "" &&
    !ignoreFormAutoFilter &&
    categoryName.trim().length >= 2;

  const hasManualCategoryFilters =
    categorySearchQuery.trim() !== "" ||
    categoryGroupFilter !== "ALL" ||
    categoryStatusFilter !== "ALL";

  const filteredCategories = useMemo(() => {
    const manualQuery = normalizeCategoryText(categorySearchQuery);
    const formNorm = normalizeCategoryText(categoryName);
    const formWords = formNorm.split(/\s+/).filter(Boolean);
    const formTokens = formWords.filter((w) => w.length >= 3);
    const effectiveFormTokens =
      formTokens.length > 0 ? formTokens : formWords.length > 0 && formWords[0].length >= 2 ? [formWords[0]] : [];

    const filtered = categories.filter((c: any) => {
      const normName = normalizeCategoryText(c.name || "");
      const normDefaultName = normalizeCategoryText(c.defaultName || "");
      const normDefaultModel = normalizeCategoryText(c.defaultModel || "");
      const normSpec = normalizeCategoryText(c.specTemplate || "");

      // 1. Qidiruv yoki chap formadan avtomatik filtr
      if (manualQuery) {
        const matchesSearch =
          normName.includes(manualQuery) ||
          normDefaultName.includes(manualQuery) ||
          normDefaultModel.includes(manualQuery) ||
          normSpec.includes(manualQuery);
        if (!matchesSearch) return false;
      } else if (isAutoFilteringFromForm && effectiveFormTokens.length > 0) {
        const haystack = `${normName} ${normDefaultName} ${normDefaultModel}`;
        const matchesForm =
          haystack.includes(formNorm) ||
          effectiveFormTokens.some((token) => haystack.includes(token));
        if (!matchesForm) return false;
      }

      // 2. Tezkor tur tugmasi filtri
      if (categoryGroupFilter !== "ALL") {
        if (extractCategoryGroupLabel(c.name || "") !== categoryGroupFilter) {
          return false;
        }
      }

      // 3. Holat filtri
      const hasSpec = Boolean((c.specTemplate || "").trim());
      const devCount = c._count?.devices || 0;
      if (categoryStatusFilter === "WITH_SPEC" && !hasSpec) return false;
      if (categoryStatusFilter === "WITHOUT_SPEC" && hasSpec) return false;
      if (categoryStatusFilter === "WITH_DEVICES" && devCount === 0) return false;
      if (categoryStatusFilter === "EMPTY_DEVICES" && devCount > 0) return false;

      return true;
    });

    // 4. Saralash (standart: Alifbo A-Z)
    return [...filtered].sort((a: any, b: any) => {
      if (categorySortBy === "DEVICES_DESC") {
        const diff = (b._count?.devices || 0) - (a._count?.devices || 0);
        if (diff !== 0) return diff;
        return (a.name || "").localeCompare(b.name || "", undefined, { numeric: true, sensitivity: "base" });
      }
      if (categorySortBy === "NEWEST") {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (tB !== tA) return tB - tA;
        return (a.name || "").localeCompare(b.name || "", undefined, { numeric: true, sensitivity: "base" });
      }
      if (categorySortBy === "OLDEST") {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (tA !== tB) return tA - tB;
        return (a.name || "").localeCompare(b.name || "", undefined, { numeric: true, sensitivity: "base" });
      }
      return (a.name || "").localeCompare(b.name || "", undefined, { numeric: true, sensitivity: "base" });
    });
  }, [
    categories,
    categorySearchQuery,
    categoryName,
    isAutoFilteringFromForm,
    categoryGroupFilter,
    categoryStatusFilter,
    categorySortBy,
  ]);

  // Loading state
  const [loading, setLoading] = useState(false);

  // 1. Kategoriyalar bilan ishlash
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    let res;
    if (editingCategoryId) {
      res = await updateCategory(
        editingCategoryId, 
        categoryName, 
        categoryDefaultName, 
        categoryDefaultModel, 
        categorySpecTemplate,
        categorySyncDevices
      );
    } else {
      res = await createCategory(categoryName, categoryDefaultName, categoryDefaultModel, categorySpecTemplate);
    }
    
    setLoading(false);
    
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(
        editingCategoryId 
          ? (categorySyncDevices ? "Kategoriya va barcha qurilmalar yangilandi" : "Kategoriya yangilandi") 
          : "Kategoriya qo'shildi"
      );
      setCategoryName("");
      setCategoryDefaultName("");
      setCategoryDefaultModel("");
      setCategorySpecTemplate("");
      setEditingCategoryId(null);
      setCategorySyncDevices(false);
      setIgnoreFormAutoFilter(false);
      router.refresh();
    }
  };

  const handleCancelEditCategory = () => {
    setCategoryName("");
    setCategoryDefaultName("");
    setCategoryDefaultModel("");
    setCategorySpecTemplate("");
    setEditingCategoryId(null);
    setCategorySyncDevices(false);
    setIgnoreFormAutoFilter(false);
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Rostdan ham o'chirmoqchimisiz?")) return;
    const res = await deleteCategory(id);
    if (res.error) toast.error(res.error);
    else {
      toast.success("Kategoriya o'chirildi");
      setCategories(categories.filter((c: any) => c.id !== id));
    }
  };

  const handleSeedCategories = async () => {
    setLoading(true);
    const res: any = await seedDefaultCategories();
    setLoading(false);
    if (res?.error) toast.error(res.error);
    else {
      toast.success("Standart kategoriyalar qo'shildi! Sahifani yangilang.");
      router.refresh();
    }
  };

  // 2. Binolar bilan ishlash
  const handleSaveBuilding = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    let res;
    if (buildingData.id) {
      res = await updateBuilding(buildingData.id, buildingData);
    } else {
      res = await createBuilding(buildingData);
    }
    setLoading(false);
    
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success("Bino saqlandi");
      router.refresh();
    }
  };

  const handleDeleteBuilding = async (id: string) => {
    if (!confirm("O'chirishga ishonchingiz komilmi? Undagi barcha xonalar o'chib ketadi!")) return;
    const res = await deleteBuilding(id);
    if (res.error) toast.error(res.error);
    else router.refresh();
  };

  
  // Mavjud qavatlar ro'yxati (filtrlash uchun)
  const availableFloors = Array.from(
    new Set(rooms.map((r: any) => r.floor).filter((f: any) => f !== null && f !== undefined))
  ).sort((a: any, b: any) => Number(a) - Number(b));

  // Xonalar filtri va tabiiy (natural numeric) tartiblash (101, 102... 201...)
  const filteredRooms = rooms
    .filter((r: any) => {
      if (filterRoomBuilding !== "ALL" && r.buildingId !== filterRoomBuilding) return false;
      if (filterRoomFloor !== "ALL" && String(r.floor ?? "") !== filterRoomFloor) return false;
      if (filterRoomDepartment === "UNASSIGNED" && r.department) return false;
      if (filterRoomDepartment !== "ALL" && filterRoomDepartment !== "UNASSIGNED" && r.department !== filterRoomDepartment) return false;
      if (roomSearchQuery.trim()) {
        const q = roomSearchQuery.toLowerCase();
        const matchName = (r.name || "").toLowerCase().includes(q);
        const matchResp = (r.responsiblePerson || "").toLowerCase().includes(q);
        const matchDep = (r.department || "").toLowerCase().includes(q);
        const matchBuilding = (r.building?.name || "").toLowerCase().includes(q);
        if (!matchName && !matchResp && !matchDep && !matchBuilding) return false;
      }
      return true;
    })
    .sort((a: any, b: any) => {
      // 1. Bino nomi bo'yicha
      const bComp = (a.building?.name || "").localeCompare(b.building?.name || "", undefined, { numeric: true, sensitivity: 'base' });
      if (bComp !== 0) return bComp;
      // 2. Qavat bo'yicha (1-qavat, 2-qavat...)
      const fA = a.floor ?? 999;
      const fB = b.floor ?? 999;
      if (fA !== fB) return fA - fB;
      // 3. Xona nomi / raqami bo'yicha tabiiy saralash (101, 102, 103...)
      return (a.name || "").localeCompare(b.name || "", undefined, { numeric: true, sensitivity: 'base' });
    });

  // Xonalarni bino va qavat bo'yicha guruhlash
  const groupedRooms = filteredRooms.reduce((acc: any, room: any) => {
    const key = `${room.buildingId || "no_bld"}_${room.floor ?? "no_flr"}`;
    if (!acc[key]) {
      acc[key] = {
        key,
        buildingName: room.building?.name || "Binosiz",
        floor: room.floor,
        rooms: []
      };
    }
    acc[key].rooms.push(room);
    return acc;
  }, {});

  const roomGroupsArray: { key: string; buildingName: string; floor: number | null; rooms: any[] }[] = Object.values(groupedRooms);
  roomGroupsArray.sort((a, b) => {
    const bComp = (a.buildingName || "").localeCompare(b.buildingName || "", undefined, { numeric: true, sensitivity: 'base' });
    if (bComp !== 0) return bComp;
    const fA = a.floor ?? 999;
    const fB = b.floor ?? 999;
    return fA - fB;
  });

  // Umumiy modal ro'yxatlar uchun xonalarning saralangan nusxasi
  const sortedRoomsList = [...rooms].sort((a: any, b: any) => {
    const fA = a.floor ?? 999;
    const fB = b.floor ?? 999;
    if (fA !== fB) return fA - fB;
    return (a.name || "").localeCompare(b.name || "", undefined, { numeric: true, sensitivity: 'base' });
  });

  const allDepartmentOptions = Array.from(new Set([
    ...(initialDepartments || []).map((d: any) => d.name),
    ...COMMON_DIVISIONS,
    ...rooms.map((r: any) => r.department).filter(Boolean)
  ])).sort();

  // 3. Xonalar bilan ishlash
  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    let res;
    if (roomData.id) {
      res = await updateRoom(roomData.id, { ...roomData, floor: roomData.floor ? parseInt(roomData.floor) : null });
    } else {
      res = await createRoom({ ...roomData, floor: roomData.floor ? parseInt(roomData.floor) : null });
    }
    setLoading(false);
    
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success("Xona saqlandi");
      router.refresh();
    }
  };

  const handleDeleteRoom = async (id: string) => {
    if (!confirm("O'chirishga ishonchingiz komilmi?")) return;
    const res = await deleteRoom(id);
    if (res.error) toast.error(res.error);
    else router.refresh();
  };

  // 4. Qurilmalar bilan ishlash
  const handleSaveDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    let hasError = false;
    let errorMsg = "";

    if (deviceData.id) {
      const res = await updateDevice(deviceData.id, deviceData);
      if (res.error) {
        hasError = true;
        errorMsg = res.error;
      }
    } else {
      // Yangi qo'shishda "soni" (quantity) bo'yicha sikl aylanib bir nechta yaratamiz
      const qty = Math.max(1, deviceData.quantity || 1);
      
      for (let i = 0; i < qty; i++) {
        // Seriya va inventar raqamlari bittadan ko'p bo'lsa, ularni raqamlash qulayligi (yoki prosta bo'sh qoldirish)
        const currentData = { ...deviceData };
        if (qty > 1) {
          if (currentData.serialNumber) currentData.serialNumber = `${currentData.serialNumber}-${i+1}`;
          if (currentData.inventoryCode) currentData.inventoryCode = `${currentData.inventoryCode}-${i+1}`;
        }
        
        const res = await createDevice(currentData);
        if (res.error) {
          hasError = true;
          errorMsg = res.error;
          break; // Xato chiqsa to'xtatamiz
        }
      }
    }
    
    setLoading(false);
    
    if (hasError) {
      toast.error(errorMsg || "Xatolik yuz berdi");
    } else {
      toast.success(deviceData.id ? "Qurilma saqlandi" : `${deviceData.quantity} ta qurilma muvaffaqiyatli qo'shildi`);
      router.refresh();
    }
  };

  const handleDeleteDevice = async (id: string) => {
    if (!confirm("O'chirishga ishonchingiz komilmi?")) return;
    const res = await deleteDevice(id);
    if (res.error) toast.error(res.error);
    else router.refresh();
  };

  const toggleDeviceSelection = (id: string) => {
    setSelectedDeviceIds(prev => 
      prev.includes(id) ? prev.filter(deviceId => deviceId !== id) : [...prev, id]
    );
  };

  const handleBulkMoveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDeviceIds.length === 0) return toast.error("Qurilmalar tanlanmagan");
    if (!bulkMoveTargetRoomId) return toast.error("Xona tanlanmagan");
    
    setLoading(true);
    const res = await bulkMoveDevices(selectedDeviceIds, bulkMoveTargetRoomId);
    setLoading(false);
    
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(`${selectedDeviceIds.length} ta qurilma ko'chirildi`);
      router.refresh();
    }
  };

  const handleBulkDelete = async () => {
    if (selectedDeviceIds.length === 0) return toast.error("Qurilmalar tanlanmagan");
    if (!confirm(`Haqiqatan ham tanlangan ${selectedDeviceIds.length} ta qurilmani butunlay o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi!`)) return;

    setLoading(true);
    const res = await bulkDeleteDevices(selectedDeviceIds);
    setLoading(false);

    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(`${res.count || selectedDeviceIds.length} ta qurilma muvaffaqiyatli o'chirildi`);
      setSelectedDeviceIds([]);
      router.refresh();
    }
  };

  const handleBulkMarkWorking = async () => {
    if (selectedDeviceIds.length === 0) return toast.error("Qurilmalar tanlanmagan");
    setLoading(true);
    const res = await bulkUpdateDeviceCondition(selectedDeviceIds, "WORKING", null);
    setLoading(false);

    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(`${res.count || selectedDeviceIds.length} ta qurilma "Yaroqli" holatiga o'tkazildi`);
      setSelectedDeviceIds([]);
      router.refresh();
    }
  };

  const handleBulkMarkBrokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedDeviceIds.length === 0) return toast.error("Qurilmalar tanlanmagan");
    setLoading(true);
    const res = await bulkUpdateDeviceCondition(selectedDeviceIds, "BROKEN", bulkConditionNote);
    setLoading(false);

    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(`${res.count || selectedDeviceIds.length} ta qurilma "Yaroqsiz" holatiga o'tkazildi`);
      setSelectedDeviceIds([]);
      setBulkConditionNote("");
      setIsBulkConditionModalOpen(false);
      router.refresh();
    }
  };

  // 5. Xona bo'yicha ko'p qurilma qo'shish (Bulk Add)
  const handleBulkSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkRoomId) return toast.error("Xona tanlanmagan");
    
    const validRows = bulkRows.filter(r => r.categoryId && r.name.trim());
    if (validRows.length === 0) return toast.error("Kamida bitta qurilma to'ldirilishi shart");
    
    setLoading(true);
    const res = await bulkCreateRoomDevices(bulkRoomId, validRows);
    setLoading(false);

    if (res.error) {
      toast.error(res.error || "Xatolik yuz berdi. Ba'zi qurilmalar qo'shilmadi.");
    } else {
      toast.success(`${res.count || 0} ta qurilma muvaffaqiyatli qo'shildi!`);
      setBulkRoomId("");
      setBulkBuildingId("");
      setBulkRows([emptyBulkRow()]);
      setIsBulkModalOpen(false);
      router.refresh();
    }
  };

  const updateBulkRow = (index: number, field: keyof BulkDeviceRow, value: string | number) => {
    const updated = [...bulkRows];
    updated[index] = { ...updated[index], [field]: value };
    setBulkRows(updated);
  };

  const addBulkRow = () => setBulkRows([...bulkRows, emptyBulkRow()]);
  
  const removeBulkRow = (index: number) => {
    if (bulkRows.length === 1) return;
    setBulkRows(bulkRows.filter((_, i) => i !== index));
  };

  const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        // BOM ni olib tashlash
        const cleanText = text.replace(/^\uFEFF/, '');
        
        // CSV ni qatorlarga va ustunlarga ajratish (vergul yoki nuqtali vergul bilan)
        const lines = cleanText.split(/\r?\n/).filter(line => line.trim());
        if (lines.length < 2) {
          return toast.error("CSV fayl bo'sh yoki noto'g'ri formatda");
        }

        const separator = lines[0].includes(';') ? ';' : ',';
        const headers = lines[0].split(separator).map(h => h.replace(/^"|"$/g, '').trim().toLowerCase());
        
        // Kutilayotgan ustunlar: nomi, modeli, seriya, inventar, kategoriya(id yoki nomi), xona(id yoki nomi), xarakteristika
        // Biz oddiylik uchun fayldan faqat matnlarni o'qib, ID larni o'zimiz topishga harakat qilamiz
        const parsedDevices = [];

        for (let i = 1; i < lines.length; i++) {
          // Oddiy split qilish, agar ichida vergul bo'lsa sal murakkabroq bo'lishi mumkin (regex kerak)
          const cols = lines[i].split(new RegExp(`${separator}(?=(?:(?:[^"]*"){2})*[^"]*$)`)).map(c => c.replace(/^"|"$/g, '').trim());
          
          if (cols.length < 2) continue; // bo'sh qatorlarni tashlab ketish

          // Indexlarni topish
          const getCol = (names: string[]) => {
            const index = headers.findIndex(h => names.some(n => h.includes(n)));
            return index !== -1 ? cols[index] : "";
          };

          const rawCategory = getCol(['kategoriya', 'category']);
          const rawRoom = getCol(['xona', 'room']);
          const rawBuilding = getCol(['bino', 'building']);

          // Kategoriya ID sini topish
          let categoryId = "";
          if (rawCategory) {
            const matchedCategory = categories.find((c: any) => c.name.toLowerCase() === rawCategory.toLowerCase() || c.id === rawCategory);
            categoryId = matchedCategory ? matchedCategory.id : categories[0]?.id; // topilmasa birinchisini oladi
          } else {
            categoryId = categories[0]?.id;
          }

          // Xona ID sini topish
          let roomId = null;
          if (rawRoom) {
            const matchedRoom = rooms.find((r: any) => r.name.toLowerCase() === rawRoom.toLowerCase() || r.id === rawRoom);
            if (matchedRoom) roomId = matchedRoom.id;
          }

          if (!categoryId) {
             toast.error(`Kategoriyalar mavjud emas, avval kategoriya yarating`);
             return;
          }

          const rawCondition = getCol(['holat', 'condition', 'status']).toLowerCase();
          const condition: "WORKING" | "BROKEN" =
            rawCondition.includes("yaroqsiz") ||
            rawCondition.includes("broken") ||
            rawCondition.includes("nosoz") ||
            rawCondition.includes("неисправ")
              ? "BROKEN"
              : "WORKING";
          const rawStatusNote = getCol(['izoh', 'sabab', 'note']);

          parsedDevices.push({
            name: getCol(['nomi', 'name', 'qurilma']) || "Nomsiz qurilma",
            model: getCol(['model', 'rusumi']),
            serialNumber: getCol(['seriya', 'serial']),
            inventoryCode: getCol(['inventar', 'inv']),
            specifications: getCol(['xarakteristika', 'spec']),
            condition,
            statusNote: condition === "BROKEN" && rawStatusNote && rawStatusNote !== "-" ? rawStatusNote : "",
            categoryId,
            roomId
          });
        }

        if (parsedDevices.length === 0) {
          return toast.error("CSV fayldan qurilma ma'lumotlari topilmadi");
        }

        setLoading(true);
        const res = await bulkImportDevices(parsedDevices);
        setLoading(false);

        if (res.error) {
          toast.error(res.error);
        } else {
          toast.success(`${res.count} ta qurilma muvaffaqiyatli import qilindi!`);
          setIsImportModalOpen(false);
          router.refresh();
        }

      } catch (error) {
        setLoading(false);
        toast.error("Faylni o'qishda xatolik yuz berdi");
      }
    };
    reader.readAsText(file);
    e.target.value = ""; // reset file input
  };

  const exportToCSV = () => {
    const header = ["Kategoriya", "Nomi", "Modeli", "Holati", "Nosozlik izohi", "Seriya raqami", "Inventar kodi", "Bino", "Xona", "Kafedra / Bo'lim", "Xarakteristika", "Soni"];
    const rows = devices.map((d: any) => {
      // Smart fallback agar qurilmada xarakteristika bo'sh bo'lsa
      const rawSpec = d.specifications && d.specifications.trim() 
        ? d.specifications 
        : (d.category?.specTemplate || "-");
      // Excel jadvallari buzilmasligi uchun tab va newline larni tozalash
      const cleanSpec = String(rawSpec).replace(/[\t\r]+/g, " ").replace(/\n+/g, " ").trim();

      const rawModel = d.model && d.model.trim()
        ? d.model
        : (d.category?.defaultModel || "-");

      const conditionLabel = d.condition === "BROKEN" ? "Yaroqsiz" : "Yaroqli";
      const statusNoteLabel = d.condition === "BROKEN" && d.statusNote ? String(d.statusNote).replace(/[\t\r\n]+/g, " ").trim() : "-";

      return [
        d.category?.name || "-",
        d.name,
        rawModel,
        conditionLabel,
        statusNoteLabel,
        d.serialNumber || "-",
        d.inventoryCode || "-",
        d.room?.building?.name || "-",
        d.room?.name || "-",
        d.room?.department || "-",
        cleanSpec,
        "1"
      ];
    });
    
    // Excel to'g'ri tushunishi uchun BOM va nuqtali vergul (;) dan foydalanamiz
    const csvContent = "\uFEFF" + [header, ...rows]
      .map(row => row.map((item: any) => `"${String(item).replace(/"/g, '""')}"`).join(";"))
      .join("\n");
      
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `inventarizatsiya_${new Date().toLocaleDateString()}.csv`;
    link.click();
  };

  // Filtrlash
  const filteredDevices = devices.filter((d: any) => {
    const matchesSearch = (d.name || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (d.model || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (d.serialNumber || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (d.statusNote || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === "ALL" || d.categoryId === filterCategory;
    const matchesBuilding = filterBuilding === "ALL" || d.room?.buildingId === filterBuilding;
    const devCondition = d.condition === "BROKEN" ? "BROKEN" : "WORKING";
    const matchesCondition = filterCondition === "ALL" || devCondition === filterCondition;
    
    return matchesSearch && matchesCategory && matchesBuilding && matchesCondition;
  });

  // Qurilmalarni xonalar bo'yicha guruhlash
  const groupedDevices = filteredDevices.reduce((acc: any, device: any) => {
    const roomId = device.roomId || "unassigned";
    if (!acc[roomId]) {
      acc[roomId] = {
        roomId,
        roomName: device.room?.name || "Xonaga biriktirilmagan",
        buildingName: device.room?.building?.name || "",
        floor: device.room?.floor ?? null,
        department: device.room?.department || "",
        devices: []
      };
    }
    acc[roomId].devices.push(device);
    return acc;
  }, {});

  const groupedArray = Object.values(groupedDevices).sort((a: any, b: any) => {
    // 1. Biriktirilmagan xona eng oxirida
    if (a.roomId === "unassigned") return 1;
    if (b.roomId === "unassigned") return -1;
    // 2. Bino nomi bo'yicha
    const bComp = (a.buildingName || "").localeCompare(b.buildingName || "", undefined, { numeric: true, sensitivity: 'base' });
    if (bComp !== 0) return bComp;
    // 3. Qavat bo'yicha
    const fA = a.floor ?? 999;
    const fB = b.floor ?? 999;
    if (fA !== fB) return fA - fB;
    // 4. Xona nomi / raqami bo'yicha tabiiy saralash (101, 102... 201...)
    return (a.roomName || "").localeCompare(b.roomName || "", undefined, { numeric: true, sensitivity: 'base' });
  });

  // Pagination for groupedArray
  const ITEMS_PER_PAGE = 5; // Sahifadagi guruhlar (xonalar) soni
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.ceil(groupedArray.length / ITEMS_PER_PAGE);

  // Filter o'zgarganda sahifani 1 ga qaytarish
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterCategory, filterBuilding, filterCondition]);

  const currentGroupedArray = groupedArray.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // Accordion yordamchilari
  const isGroupExpanded = (roomId: string) => {
    // Agar qidiruv kiritilgan bo'lsa, barcha guruhlarni avtomatik ochib ko'rsatamiz
    if (searchQuery.trim() !== "") return true;
    return expandedGroups.includes(roomId);
  };

  const toggleGroup = (roomId: string) => {
    if (expandedGroups.includes(roomId)) {
      setExpandedGroups(prev => prev.filter(id => id !== roomId));
    } else {
      setExpandedGroups(prev => [...prev, roomId]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Package className="w-6 h-6 text-blue-600" /> {t('inventory')}
        </h1>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-xl transition-all shadow-sm shadow-indigo-500/20"
          >
            <Upload className="w-4 h-4" /> {t('invImportCsv')}
          </button>
          <button 
            onClick={exportToCSV}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-xl transition-all shadow-sm shadow-emerald-500/20"
          >
            <Download className="w-4 h-4" /> {t('invExportCsv')}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 bg-white/50 dark:bg-slate-900/50 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
        {[
          { id: "overview", label: t('invTabOverview'), icon: Package },
          { id: "buildings", label: t('invTabBuildings'), icon: Building },
          { id: "rooms", label: t('invTabRooms'), icon: DoorOpen },
          { id: "devices", label: t('invTabDevices'), icon: Laptop },
          { id: "categories", label: t('invTabCategories'), icon: Settings },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as Tab)}
            className={`flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
              activeTab === tab.id 
                ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm" 
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <tab.icon className="w-4 h-4 shrink-0" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
            <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 shrink-0">
                <Building className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-snug">{t('invTotalBuildings')}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white leading-tight mt-0.5">{buildings.length}</p>
              </div>
            </div>

            <div className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-amber-600 shrink-0">
                <DoorOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-snug">{t('invTotalRooms')}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white leading-tight mt-0.5">{rooms.length}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOverviewConditionFilter("ALL")}
              className={`text-left bg-white dark:bg-[#111827] rounded-2xl p-4 border shadow-sm flex items-center gap-3 transition-all cursor-pointer ${
                overviewConditionFilter === "ALL"
                  ? "border-blue-500 ring-2 ring-blue-500/20"
                  : "border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600 shrink-0">
                <Laptop className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-snug">{t('invTotalDevices')}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white leading-tight mt-0.5">{devices.length}</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setOverviewConditionFilter(
                  overviewConditionFilter === "WORKING" ? "ALL" : "WORKING"
                )
              }
              className={`text-left bg-white dark:bg-[#111827] rounded-2xl p-4 border shadow-sm flex items-center gap-3 transition-all cursor-pointer ${
                overviewConditionFilter === "WORKING"
                  ? "border-emerald-500 ring-2 ring-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/20"
                  : "border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-700"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 leading-snug">
                  {t('invWorkingDevices')}
                </p>
                <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 leading-tight mt-0.5">
                  {workingDevicesCount}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setOverviewConditionFilter(
                  overviewConditionFilter === "BROKEN" ? "ALL" : "BROKEN"
                )
              }
              className={`col-span-2 sm:col-span-1 text-left bg-white dark:bg-[#111827] rounded-2xl p-4 border shadow-sm flex items-center gap-3 transition-all cursor-pointer ${
                overviewConditionFilter === "BROKEN"
                  ? "border-red-500 ring-2 ring-red-500/25 bg-red-50/40 dark:bg-red-950/20"
                  : "border-slate-200 dark:border-slate-800 hover:border-red-400 dark:hover:border-red-700"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-red-700 dark:text-red-400 leading-snug">
                  {t('invBrokenDevices')}
                </p>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400 leading-tight mt-0.5">
                  {brokenDevicesCount}
                </p>
              </div>
            </button>
          </div>
          
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {t('invCategoryDistribution')}
                  </h3>
                  {overviewConditionFilter === "WORKING" && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                      {t('invOnlyWorking')}
                    </span>
                  )}
                  {overviewConditionFilter === "BROKEN" && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                      {t('invOnlyBroken')}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t('invClickCategoryHint')}
                </p>
              </div>

              {/* Tezkor qidiruv */}
              <div className="relative w-full md:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={overviewSearchQuery}
                  onChange={(e) => setOverviewSearchQuery(e.target.value)}
                  placeholder={t('invSearchCategoryPlaceholder')}
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50/70 dark:bg-slate-900/60 text-sm focus:bg-white dark:focus:bg-[#111827] focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
                {overviewSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setOverviewSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    title={t('clearAction')}
                    aria-label={t('clearAction')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Tezkor tur tugmalari (umumiy qurilmalar soni bilan) */}
            {overviewTypeGroups.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setOverviewGroupFilter("ALL")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    overviewGroupFilter === "ALL"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {t('all')} (
                  {overviewConditionFilter === "WORKING"
                    ? workingDevicesCount
                    : overviewConditionFilter === "BROKEN"
                      ? brokenDevicesCount
                      : devices.length}
                  )
                </button>
                {overviewTypeGroups.map((group) => (
                  <button
                    key={group.label}
                    type="button"
                    onClick={() =>
                      setOverviewGroupFilter(
                        overviewGroupFilter === group.label ? "ALL" : group.label
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      overviewGroupFilter === group.label
                        ? "bg-blue-600 text-white shadow-sm"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {group.label} ({group.deviceCount})
                  </button>
                ))}
              </div>
            )}

            {/* Filtr natijasi satri */}
            {(overviewConditionFilter !== "ALL" || overviewGroupFilter !== "ALL" || overviewSearchQuery.trim() !== "") && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-blue-50/70 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/40 text-xs">
                <span className="text-slate-700 dark:text-slate-300">
                  {overviewConditionFilter === "WORKING" && (
                    <strong className="text-emerald-700 dark:text-emerald-400 mr-1.5">{t('conditionWorking')}:</strong>
                  )}
                  {overviewConditionFilter === "BROKEN" && (
                    <strong className="text-red-600 dark:text-red-400 mr-1.5">{t('conditionBroken')}:</strong>
                  )}
                  {t('invFoundSummary', { cats: filteredOverviewCategories.length, devs: filteredOverviewTotalDevices })}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOverviewConditionFilter("ALL");
                    setOverviewSearchQuery("");
                    setOverviewGroupFilter("ALL");
                  }}
                  className="text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
                >
                  {t('invClearFilter')}
                </button>
              </div>
            )}

            {/* Kategoriya kartalari */}
            {filteredOverviewCategories.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                {overviewConditionFilter === "BROKEN" && brokenDevicesCount === 0
                  ? t('invNoBrokenDevices')
                  : t('invNoMatchingCategory')}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {filteredOverviewCategories.map((c: any) => {
                  const count = getOverviewCategoryCount(c.id, c._count?.devices || 0);
                  const brokenInCat = categoryConditionStats.get(c.id)?.broken || 0;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedOverviewCategoryId(c.id);
                        setOverviewModalRoomSearch("");
                      }}
                      className={`group p-4 rounded-xl border hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col items-center justify-center text-center cursor-pointer focus:outline-none focus:ring-2 ${
                        overviewConditionFilter === "BROKEN"
                          ? "bg-red-50/40 dark:bg-red-950/20 border-red-200/80 dark:border-red-900/50 hover:border-red-400 focus:ring-red-500"
                          : overviewConditionFilter === "WORKING"
                            ? "bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-900/50 hover:border-emerald-400 focus:ring-emerald-500"
                            : "bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-700/50 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-900/20 focus:ring-blue-500"
                      }`}
                    >
                      <span
                        className={`text-3xl font-bold mb-1 group-hover:scale-105 transition-transform ${
                          overviewConditionFilter === "BROKEN"
                            ? "text-red-600 dark:text-red-400"
                            : overviewConditionFilter === "WORKING"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-blue-600 dark:text-blue-400"
                        }`}
                      >
                        {count}
                      </span>
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-200 line-clamp-2">
                        {c.name}
                      </span>
                      {overviewConditionFilter === "ALL" && brokenInCat > 0 && (
                        <span className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                          {t('invBrokenCountShort', { count: brokenInCat })}
                        </span>
                      )}
                      <span className="text-[11px] text-blue-600 dark:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity mt-1 font-medium">
                        {t('invViewRoomsLink')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Buildings Tab */}
      {activeTab === "buildings" && (
        <div className="bg-white dark:bg-[#111827] rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center gap-3 bg-slate-50 dark:bg-slate-900/50">
            <h2 className="font-semibold text-slate-800 dark:text-slate-200">{t('invBuildingsList')}</h2>
            <button 
              onClick={() => { setBuildingData({ id: "", name: "", address: "", description: "" }); setIsBuildingModalOpen(true); }}
              className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" /> {t('invAddBuilding')}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="px-6 py-3">{t('invBuildingNameCol')}</th>
                  <th className="px-6 py-3">{t('invAddressCol')}</th>
                  <th className="px-6 py-3 text-center">{t('invRoomsCountCol')}</th>
                  <th className="px-6 py-3 text-right">{t('actionsField')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {buildings.map((b: any) => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/20">
                    <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">{b.name}</td>
                    <td className="px-6 py-4 text-slate-500">{b.address || "-"}</td>
                    <td className="px-6 py-4 text-center font-bold text-slate-700 dark:text-slate-300">{b._count?.rooms || 0}</td>
                    <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                      <button onClick={() => { setBuildingData(b); setIsBuildingModalOpen(true); }} title={t('edit')} aria-label={t('edit')} className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDeleteBuilding(b.id)} title={t('delete')} aria-label={t('delete')} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {buildings.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-500">{t('invNoBuildings')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Rooms Tab */}
      {activeTab === "rooms" && (
        <div className="space-y-5">
          {/* Filter & Action Bar (2 balanced rows so search is never cramped on 1280px) */}
          <div className="bg-white dark:bg-[#111827] p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input 
                  type="text" 
                  placeholder={t('invSearchRoomsPlaceholder')}
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  value={roomSearchQuery}
                  onChange={(e) => setRoomSearchQuery(e.target.value)}
                />
              </div>

              <button 
                onClick={() => { setRoomData({ id: "", name: "", floor: "", description: "", buildingId: "", responsiblePerson: "", department: "" }); setIsRoomModalOpen(true); }}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm shrink-0"
              >
                <Plus className="w-4 h-4" /> {t('invAddRoom')}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={filterRoomBuilding}
                onChange={(e) => setFilterRoomBuilding(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm outline-none text-slate-700 dark:text-slate-200"
              >
                <option value="ALL">{t('invAllBuildings')}</option>
                {buildings.map((b: any) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>

              <select
                value={filterRoomFloor}
                onChange={(e) => setFilterRoomFloor(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm outline-none text-slate-700 dark:text-slate-200"
              >
                <option value="ALL">{t('invAllFloors')}</option>
                {availableFloors.map((floorNum: any) => (
                  <option key={floorNum} value={String(floorNum)}>{t('invFloorSuffix', { floor: floorNum })}</option>
                ))}
              </select>

              <select
                value={filterRoomDepartment}
                onChange={(e) => setFilterRoomDepartment(e.target.value)}
                className="w-full py-2 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm outline-none text-slate-700 dark:text-slate-200"
              >
                <option value="ALL">{t('invAllDepartments')}</option>
                <option value="UNASSIGNED">{t('unassigned')}</option>
                {allDepartmentOptions.map((dep, idx) => (
                  <option key={idx} value={dep}>{dep}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Room Groups (Bino & Qavat bo'yicha) */}
          {roomGroupsArray.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] rounded-2xl p-12 text-center text-slate-500 border border-slate-200 dark:border-slate-800 shadow-sm">
              {t('invNoRoomsFound')}
            </div>
          ) : (
            <div className="space-y-6">
              {roomGroupsArray.map((group) => (
                <div key={group.key} className="bg-white dark:bg-[#111827] rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <Building className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                        {group.buildingName === "Binosiz" ? t('unassigned') : group.buildingName}{" "}
                        {group.floor ? `— ${t('invFloorSuffix', { floor: group.floor })}` : `— ${t('invFloorNotSpecified')}`}
                      </span>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 font-medium text-slate-700 dark:text-slate-300">
                        {t('invRoomsCountBadge', { count: group.rooms.length })}
                      </span>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50/50 dark:bg-slate-800/30 text-slate-500 text-xs uppercase font-semibold">
                        <tr>
                          <th className="px-4 py-3 w-12 text-center">№</th>
                          <th className="px-6 py-3">{t('invRoomNameCol')}</th>
                          <th className="px-6 py-3">{t('invDeptDivisionCol')}</th>
                          <th className="px-6 py-3">{t('responsiblePerson')}</th>
                          <th className="px-6 py-3 text-center">{t('invTabDevices')}</th>
                          <th className="px-6 py-3 text-right">{t('actionsField')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {group.rooms.map((r: any, idx: number) => (
                          <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-colors">
                            <td className="px-4 py-4 text-center text-xs font-semibold text-slate-400">
                              {idx + 1}
                            </td>
                            <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">
                              {r.name}
                            </td>
                            <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                              {r.department ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 text-sm font-medium border border-purple-100 dark:border-purple-800/30">
                                  {r.department}
                                </span>
                              ) : (
                                <span className="text-slate-400 italic text-sm">{t('unassigned')}</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                              {r.responsiblePerson ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 text-sm font-medium border border-blue-100 dark:border-blue-800/30">
                                  {r.responsiblePerson}
                                </span>
                              ) : (
                                <span className="text-slate-400 italic text-sm">{t('unassigned')}</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-center font-bold text-slate-700 dark:text-slate-300">
                              {r._count?.devices || 0}
                            </td>
                            <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                              <Link
                                href={`/admin/inventory/rooms/${r.id}/passport`}
                                target="_blank"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 rounded-lg transition-colors align-middle"
                                title={t('invPassportTooltip')}
                              >
                                <FileText className="w-3.5 h-3.5" />
                                {t('roomPassport')}
                              </Link>
                              <button 
                                onClick={() => { setRoomData({...r, floor: r.floor?.toString() || "", responsiblePerson: r.responsiblePerson || "", department: r.department || ""}); setIsRoomModalOpen(true); }} 
                                className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors align-middle"
                                title={t('edit')}
                                aria-label={t('edit')}
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleDeleteRoom(r.id)} 
                                className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors align-middle"
                                title={t('delete')}
                                aria-label={t('delete')}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Devices Tab */}
      {activeTab === "devices" && (
        <div className="space-y-4">
          {/* 2 balanced rows so search input is wide & readable on 1280px */}
          <div className="bg-white dark:bg-[#111827] p-4 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input 
                  type="text" 
                  placeholder={t('invSearchDevicesPlaceholder')}
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                <button 
                  onClick={() => { 
                    setDeviceData({ id: "", name: "", model: "", serialNumber: "", inventoryCode: "", specifications: "", description: "", condition: "WORKING", statusNote: "", categoryId: "", roomId: "", quantity: 1 }); 
                    setIsDeviceModalOpen(true); 
                  }}
                  className="flex-1 sm:flex-none px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" /> {t('invAddDevice')}
                </button>
                <button 
                  onClick={() => {
                    setBulkBuildingId("");
                    setBulkRoomId("");
                    setBulkRows([emptyBulkRow()]);
                    setIsBulkModalOpen(true);
                  }}
                  className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Layers className="w-4 h-4" /> {t('invBulkAddByRoom')}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select 
                className="w-full py-2 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm outline-none text-slate-700 dark:text-slate-200"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="ALL">{t('invAllCategories')}</option>
                {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select 
                className="w-full py-2 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm outline-none text-slate-700 dark:text-slate-200"
                value={filterBuilding}
                onChange={(e) => setFilterBuilding(e.target.value)}
              >
                <option value="ALL">{t('invAllBuildings')}</option>
                {buildings.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <select 
                className="w-full py-2 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm outline-none text-slate-700 dark:text-slate-200"
                value={filterCondition}
                onChange={(e) => setFilterCondition(e.target.value as "ALL" | "WORKING" | "BROKEN")}
              >
                <option value="ALL">{t('invAllConditions')}</option>
                <option value="WORKING">{t('conditionWorking')}</option>
                <option value="BROKEN">{t('conditionBroken')}</option>
              </select>
            </div>
          </div>

          {selectedDeviceIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50">
              <span className="text-xs font-semibold text-blue-800 dark:text-blue-200 mr-1">
                {t('invSelectedLabel', { count: selectedDeviceIds.length })}
              </span>
              <button 
                onClick={handleBulkMarkWorking}
                disabled={loading}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> {t('invMarkWorking')}
              </button>
              <button 
                onClick={() => {
                  setBulkConditionNote("");
                  setIsBulkConditionModalOpen(true);
                }}
                disabled={loading}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" /> {t('invMarkBroken')}
              </button>
              <button 
                onClick={() => setIsBulkMoveModalOpen(true)}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                {t('invMoveDevices', { count: selectedDeviceIds.length })}
              </button>
              <button 
                onClick={handleBulkDelete}
                disabled={loading}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> {loading ? t('deletingText') : t('invDeleteDevicesCount', { count: selectedDeviceIds.length })}
              </button>
              <button 
                onClick={() => setSelectedDeviceIds([])}
                className="px-3 py-1.5 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium transition-colors ml-auto cursor-pointer"
              >
                {t('cancel')}
              </button>
            </div>
          )}

          {groupedArray.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] rounded-2xl p-12 text-center text-slate-500 border border-slate-200 dark:border-slate-800 shadow-sm">
              {t('nothingFound')}
            </div>
          ) : (
            <div className="space-y-4">
              {currentGroupedArray.map((group: any) => (
                <div key={group.roomId} className="bg-white dark:bg-[#111827] rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden transition-all duration-200">
                  <button
                    onClick={() => toggleGroup(group.roomId)}
                    className="w-full flex items-center justify-between gap-2 p-4 bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isGroupExpanded(group.roomId) ? (
                        <ChevronDown className="w-5 h-5 text-blue-500 shrink-0" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                      <div className="text-left flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-base">
                          {group.roomId === "unassigned" ? t('invUnassignedRoom') : group.roomName} 
                          {group.buildingName && <span className="text-slate-500 font-normal text-sm ml-2">({group.buildingName})</span>}
                        </h3>
                        {group.department && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border border-purple-100 dark:border-purple-800/30">
                            {group.department}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {group.devices.some((d: any) => d.condition === "BROKEN") && (
                        <span className="text-xs font-semibold px-2.5 py-1 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800/50 rounded-full text-red-700 dark:text-red-300 whitespace-nowrap">
                          {t('invBrokenCountShort', { count: group.devices.filter((d: any) => d.condition === "BROKEN").length })}
                        </span>
                      )}
                      <span className="text-sm font-medium px-3 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-full text-blue-600 dark:text-blue-400 shadow-sm whitespace-nowrap">
                        {group.devices.length} {t('devicesUnit')}
                      </span>
                    </div>
                  </button>

                  {isGroupExpanded(group.roomId) && (
                    <div className="overflow-x-auto border-t border-slate-200 dark:border-slate-800 animate-in slide-in-from-top-2 duration-200">
                      <table className="w-full text-left">
                        <thead className="bg-white dark:bg-[#111827] text-slate-500 text-xs uppercase font-semibold">
                          <tr>
                            <th className="px-6 py-3 w-10">
                              <input 
                                type="checkbox" 
                                checked={group.devices.length > 0 && group.devices.every((d: any) => selectedDeviceIds.includes(d.id))}
                                onChange={(e) => {
                                  const groupIds = group.devices.map((d: any) => d.id);
                                  if (e.target.checked) {
                                    setSelectedDeviceIds(prev => Array.from(new Set([...prev, ...groupIds])));
                                  } else {
                                    setSelectedDeviceIds(prev => prev.filter(id => !groupIds.includes(id)));
                                  }
                                }}
                                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                title={t('invSelectAllInRoom')}
                              />
                            </th>
                            <th className="px-3 py-3 w-10 text-center text-xs">№</th>
                            <th className="px-6 py-3">{t('invDeviceModelCol')}</th>
                            <th className="px-6 py-3">{t('deviceCategory')}</th>
                            <th className="px-6 py-3">{t('deviceCondition')}</th>
                            <th className="px-6 py-3">{t('invSerialInventoryCol')}</th>
                            <th className="px-6 py-3 text-right">{t('actionsField')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {group.devices.map((d: any, index: number) => (
                            <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                              <td className="px-6 py-4">
                                <input 
                                  type="checkbox" 
                                  checked={selectedDeviceIds.includes(d.id)}
                                  onChange={() => toggleDeviceSelection(d.id)}
                                  className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                              </td>
                              <td className="px-3 py-4 text-xs font-semibold text-slate-400 text-center">
                                {index + 1}
                              </td>
                              <td className="px-6 py-4">
                                <div className="font-medium text-slate-900 dark:text-slate-100">{d.name}</div>
                                {d.model && <div className="text-xs text-slate-500 mt-0.5">{d.model}</div>}
                              </td>
                              <td className="px-6 py-4">
                                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                  {d.category?.name}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                {d.condition === "BROKEN" ? (
                                  <div>
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                                      <AlertTriangle className="w-3 h-3" /> {t('conditionBroken')}
                                    </span>
                                    {d.statusNote && (
                                      <p className="text-xs text-red-600 dark:text-red-400 mt-0.5 max-w-[200px] truncate" title={d.statusNote}>
                                        {d.statusNote}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                    <CheckCircle2 className="w-3 h-3" /> {t('conditionWorking')}
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm font-mono text-slate-600 dark:text-slate-400">{d.serialNumber || "-"}</div>
                                {d.inventoryCode && <div className="text-xs font-mono text-slate-400 mt-0.5">Inv: {d.inventoryCode}</div>}
                              </td>
                              <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                                <button onClick={() => { setDeviceData({...d, roomId: d.roomId || "", condition: d.condition === "BROKEN" ? "BROKEN" : "WORKING", statusNote: d.statusNote || ""}); setIsDeviceModalOpen(true); }} title={t('edit')} aria-label={t('edit')} className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors">
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDeleteDevice(d.id)} title={t('delete')} aria-label={t('delete')} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 mt-6 bg-white dark:bg-[#111827] px-4 py-3 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
              <div className="text-sm text-slate-500 dark:text-slate-400">
                {t('invPaginationSummary', { total: groupedArray.length, page: currentPage, pages: totalPages })}
              </div>
              <div className="flex gap-2">
                <button 
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className="px-3 py-1 text-sm bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50"
                >
                  {t('invPrevPage')}
                </button>
                <button 
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className="px-3 py-1 text-sm bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50"
                >
                  {t('invNextPage')}
                </button>
              </div>
            </div>
          )}

        </div>
      )}

      {/* Categories Tab */}
      {activeTab === "categories" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1">
            <div className="bg-white dark:bg-[#111827] rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 sticky top-6">
              <h3 className="text-lg font-semibold mb-4 text-slate-900 dark:text-white">
                {editingCategoryId ? t('invEditCategoryTitle') : t('invNewCategoryTitle')}
              </h3>
              <form onSubmit={handleSaveCategory} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{t('invCategoryNameLabel')}</label>
                  <input 
                    required
                    type="text" 
                    value={categoryName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCategoryName(val);
                      if (val.trim() === "") setIgnoreFormAutoFilter(false);
                    }}
                    placeholder={t('invCategoryNamePlaceholder')}
                    className={`w-full px-3 py-2 rounded-xl border bg-white dark:bg-[#111827] text-sm focus:ring-2 outline-none transition-all ${
                      exactCategoryDuplicate
                        ? "border-amber-400 dark:border-amber-500 focus:ring-amber-500"
                        : "border-gray-200 dark:border-gray-700 focus:ring-blue-500"
                    }`}
                  />
                  {exactCategoryDuplicate && (
                    <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mt-1.5">
                      {t('invCategoryDuplicateWarning', { name: exactCategoryDuplicate.name })}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{t('invDefaultDeviceNameLabel')}</label>
                  <input 
                    type="text" 
                    value={categoryDefaultName}
                    onChange={(e) => setCategoryDefaultName(e.target.value)}
                    placeholder={t('invDefaultDeviceNamePlaceholder')}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
                  <p className="text-xs text-slate-400 mt-1">{t('invAutoFillHint')}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{t('invDefaultModelLabel')}</label>
                  <input 
                    type="text" 
                    value={categoryDefaultModel}
                    onChange={(e) => setCategoryDefaultModel(e.target.value)}
                    placeholder={t('invDefaultModelPlaceholder')}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{t('invSpecTemplateLabel')}</label>
                  <textarea
                    value={categorySpecTemplate}
                    onChange={(e) => setCategorySpecTemplate(e.target.value)}
                    placeholder={t('invSpecTemplatePlaceholder')}
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none"
                  />
                  <p className="text-xs text-slate-400 mt-1">{t('invAutoFillHint')}</p>
                </div>
                {editingCategoryId && (
                  <div className="p-3 bg-blue-50/80 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/60 rounded-xl">
                    <label className="flex items-start gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={categorySyncDevices}
                        onChange={(e) => setCategorySyncDevices(e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-slate-600"
                      />
                      <div className="text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                          {t('invSyncExistingDevicesTitle')}
                        </span>
                        <span className="text-slate-600 dark:text-slate-400 mt-0.5 block leading-relaxed">
                          {t('invSyncExistingDevicesDesc', { count: categories.find((c: any) => c.id === editingCategoryId)?._count?.devices || 0 })}
                        </span>
                      </div>
                    </label>
                  </div>
                )}
                <div className="flex gap-2">
                  <button 
                    type="submit" 
                    disabled={loading}
                    className="flex-1 py-2 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    {loading ? t('savingText') : editingCategoryId ? t('save') : t('addBtn')}
                  </button>
                  {editingCategoryId && (
                    <button 
                    type="button"
                    onClick={handleCancelEditCategory}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    {t('cancel')}
                  </button>
                )}
              </div>
            </form>

            {categories.length === 0 && (
              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
                <p className="text-sm text-slate-500 mb-3">{t('invCategoriesEmptyPrompt')}</p>
                <button 
                  onClick={handleSeedCategories}
                  disabled={loading}
                  className="w-full py-2 bg-slate-800 dark:bg-white text-white dark:text-slate-900 rounded-xl text-sm font-medium hover:bg-slate-700 dark:hover:bg-slate-100 transition-colors"
                >
                  {t('invSeedDefaultCategories')}
                </button>
              </div>
            )}
          </div>
        </div>
        
        <div className="md:col-span-2 space-y-4">
          {/* Filtr va Saralash Paneli */}
          <div className="bg-white dark:bg-[#111827] rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-col lg:flex-row gap-2.5">
              {/* Qidiruv maydoni */}
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={categorySearchQuery}
                  onChange={(e) => setCategorySearchQuery(e.target.value)}
                  placeholder={t('invSearchCategoriesPlaceholder')}
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
                {categorySearchQuery && (
                  <button
                    type="button"
                    onClick={() => setCategorySearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    title={t('clearAction')}
                    aria-label={t('clearAction')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Holat filtri */}
              <select
                value={categoryStatusFilter}
                onChange={(e) => setCategoryStatusFilter(e.target.value as any)}
                className="py-2 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm outline-none text-slate-700 dark:text-slate-200"
              >
                <option value="ALL">{t('invAllConditions')}</option>
                <option value="WITH_SPEC">{t('invCatFilterWithSpec')}</option>
                <option value="WITHOUT_SPEC">{t('invCatFilterWithoutSpec')}</option>
                <option value="WITH_DEVICES">{t('invCatFilterWithDevices')}</option>
                <option value="EMPTY_DEVICES">{t('invCatFilterEmptyDevices')}</option>
              </select>

              {/* Saralash */}
              <select
                value={categorySortBy}
                onChange={(e) => setCategorySortBy(e.target.value as any)}
                className="py-2 px-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm outline-none text-slate-700 dark:text-slate-200"
              >
                <option value="NAME_ASC">{t('invSortAlpha')}</option>
                <option value="DEVICES_DESC">{t('invSortDevicesDesc')}</option>
                <option value="NEWEST">{t('invSortNewest')}</option>
                <option value="OLDEST">{t('invSortOldest')}</option>
              </select>
            </div>

            {/* Tezkor tur tugmalari */}
            {categoryTypeGroups.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setCategoryGroupFilter("ALL")}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    categoryGroupFilter === "ALL"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {t('all')} ({categories.length})
                </button>
                {categoryTypeGroups.map((group) => (
                  <button
                    key={group.label}
                    type="button"
                    onClick={() =>
                      setCategoryGroupFilter(
                        categoryGroupFilter === group.label ? "ALL" : group.label
                      )
                    }
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                      categoryGroupFilter === group.label
                        ? "bg-blue-600 text-white shadow-sm"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {group.label} ({group.count})
                  </button>
                ))}
              </div>
            )}

            {/* Faol filtr va natijalar soni */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                {t('invShowingCategories', { shown: filteredCategories.length, total: categories.length })}
              </span>

              <div className="flex items-center gap-2">
                {isAutoFilteringFromForm && (
                  <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-medium">
                    {t('invAutoSimilarBadge')}
                    <button
                      type="button"
                      onClick={() => setIgnoreFormAutoFilter(true)}
                      className="underline hover:text-blue-900 dark:hover:text-blue-100 cursor-pointer"
                    >
                      {t('invShowAllBtn')}
                    </button>
                  </span>
                )}

                {hasManualCategoryFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setCategorySearchQuery("");
                      setCategoryGroupFilter("ALL");
                      setCategoryStatusFilter("ALL");
                    }}
                    className="text-red-600 dark:text-red-400 hover:underline font-medium cursor-pointer"
                  >
                    {t('clearFilters')}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#111827] rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 text-xs uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3 w-12 text-center">№</th>
                    <th className="px-5 py-3">{t('invCategoryNameCol')}</th>
                    <th className="px-5 py-3">{t('invDefaultNameModelCol')}</th>
                    <th className="px-5 py-3">{t('invTemplateCol')}</th>
                    <th className="px-5 py-3 text-center">{t('invTabDevices')}</th>
                    <th className="px-5 py-3 text-right">{t('invActionCol')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredCategories.map((c: any, idx: number) => {
                    const isDuplicateHighlight = exactCategoryDuplicate?.id === c.id;
                    return (
                      <tr
                        key={c.id}
                        className={`transition-colors ${
                          isDuplicateHighlight
                            ? "bg-amber-50/70 dark:bg-amber-900/20"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800/20"
                        }`}
                      >
                        <td className="px-4 py-4 text-center text-xs font-semibold text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="px-5 py-4 font-medium text-slate-900 dark:text-slate-100">
                          {c.name}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-400">
                          {c.defaultName || c.defaultModel ? (
                            <div className="flex flex-col gap-0.5">
                              {c.defaultName && (
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                  {c.defaultName}
                                </span>
                              )}
                              {c.defaultModel && (
                                <span className="text-slate-500">{c.defaultModel}</span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-300 dark:text-slate-600 italic">—</span>
                          )}
                        </td>
                        <td className="px-5 py-4 max-w-[200px]">
                          {c.specTemplate ? (
                            <span
                              className="text-xs text-slate-500 dark:text-slate-400 truncate block"
                              title={c.specTemplate}
                            >
                              {c.specTemplate}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-300 dark:text-slate-600 italic">—</span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-center font-bold text-slate-700 dark:text-slate-300">
                          {c._count?.devices || 0}
                        </td>
                        <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setCategoryName(c.name);
                              setCategoryDefaultName(c.defaultName || "");
                              setCategoryDefaultModel(c.defaultModel || "");
                              setCategorySpecTemplate(c.specTemplate || "");
                              setEditingCategoryId(c.id);
                              setCategorySyncDevices(false);
                            }}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                            title={t('edit')}
                            aria-label={t('edit')}
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteCategory(c.id)}
                            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                            title={t('delete')}
                            aria-label={t('delete')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredCategories.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                        {categories.length === 0
                          ? t('invNoCategoriesYet')
                          : isAutoFilteringFromForm
                            ? t('invNoSimilarCategoriesHint')
                            : t('invNoMatchingCategory')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal isOpen={isBuildingModalOpen} onClose={() => setIsBuildingModalOpen(false)} title={buildingData.id ? t('invEditBuildingModal') : t('invAddBuildingModal')}>
        <form onSubmit={handleSaveBuilding} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">{t('invBuildingNameRequired')}</label>
            <input required type="text" value={buildingData.name} onChange={e => setBuildingData({...buildingData, name: e.target.value})} className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{t('invAddressCol')}</label>
            <input type="text" value={buildingData.address} onChange={e => setBuildingData({...buildingData, address: e.target.value})} className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent" />
          </div>
          <button type="submit" disabled={loading} className="w-full py-2 bg-blue-600 text-white rounded-xl font-medium">{loading ? t('savingText') : t('save')}</button>
        </form>
      </Modal>

      <Modal isOpen={isRoomModalOpen} onClose={() => setIsRoomModalOpen(false)} title={roomData.id ? t('invEditRoomModal') : t('invAddRoomModal')}>
        <form onSubmit={handleSaveRoom} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">{t('invRoomNameRequired')}</label>
            <input required type="text" placeholder={t('invRoomNamePlaceholder')} value={roomData.name} onChange={e => setRoomData({...roomData, name: e.target.value})} className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{t('invWhichBuildingRequired')}</label>
            <select required value={roomData.buildingId} onChange={e => setRoomData({...roomData, buildingId: e.target.value})} className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent">
              <option value="">{t('invSelectBuildingPlaceholder')}</option>
              {buildings.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{t('invDeptOptionalLabel')}</label>
            <input 
              type="text" 
              list="room-departments-list" 
              placeholder={t('invDeptOptionalPlaceholder')} 
              value={roomData.department} 
              onChange={e => setRoomData({...roomData, department: e.target.value})} 
              className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent" 
            />
            <datalist id="room-departments-list">
              {initialDepartments?.map((d: any) => (
                <option key={d.id} value={d.name}>{`🎓 ${d.name}`}</option>
              ))}
              {COMMON_DIVISIONS.map((div, i) => (
                <option key={i} value={div}>{`🏢 ${div}`}</option>
              ))}
            </datalist>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t('invDeptOptionalHint')}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t('invFloorOptionalLabel')}</label>
              <input type="number" value={roomData.floor} onChange={e => setRoomData({...roomData, floor: e.target.value})} className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('invRespOptionalLabel')}</label>
              <input type="text" placeholder={t('fullName')} value={roomData.responsiblePerson} onChange={e => setRoomData({...roomData, responsiblePerson: e.target.value})} className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="w-full py-2 bg-blue-600 text-white rounded-xl font-medium mt-4">{loading ? t('savingText') : t('save')}</button>
        </form>
      </Modal>

      <Modal isOpen={isDeviceModalOpen} onClose={() => setIsDeviceModalOpen(false)} title={deviceData.id ? t('invEditDeviceModal') : t('invAddDeviceModal')}>
        <form onSubmit={handleSaveDevice} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t('invCategoryRequired')}</label>
              <select required value={deviceData.categoryId} onChange={e => {
                const selectedCat = categories.find((c: any) => c.id === e.target.value);
                setDeviceData({
                  ...deviceData,
                  categoryId: e.target.value,
                  name: !deviceData.id && !deviceData.name ? (selectedCat?.defaultName || selectedCat?.name || "") : deviceData.name,
                  model: !deviceData.id && !deviceData.model ? (selectedCat?.defaultModel || "") : deviceData.model,
                  specifications: !deviceData.id && !deviceData.specifications
                    ? (selectedCat?.specTemplate || "")
                    : deviceData.specifications
                });
              }} className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent">
                <option value="">{t('invSelectPlaceholder')}</option>
                {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('invDeviceTypeRequired')}</label>
              <input required type="text" placeholder={t('invDeviceNamePlaceholder')} value={deviceData.name} onChange={e => setDeviceData({...deviceData, name: e.target.value})} className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent" />
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t('deviceModel')}</label>
              <input type="text" placeholder="Epson X-568" value={deviceData.model} onChange={e => setDeviceData({...deviceData, model: e.target.value})} className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('invSerialNumberLabel')}</label>
              <input type="text" value={deviceData.serialNumber} onChange={e => setDeviceData({...deviceData, serialNumber: e.target.value})} className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t('invSpecLabel')}</label>
            <input type="text" placeholder={t('invSpecTemplatePlaceholder')} value={deviceData.specifications} onChange={e => setDeviceData({...deviceData, specifications: e.target.value})} className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t('invConditionRequired')}</label>
              <select
                value={deviceData.condition}
                onChange={e => {
                  const nextCond = e.target.value === "BROKEN" ? "BROKEN" : "WORKING";
                  setDeviceData({
                    ...deviceData,
                    condition: nextCond,
                    statusNote: nextCond === "WORKING" ? "" : deviceData.statusNote,
                  });
                }}
                className={`w-full p-2 border rounded-xl text-sm font-medium ${
                  deviceData.condition === "BROKEN"
                    ? "border-red-300 dark:border-red-800 bg-red-50/60 dark:bg-red-950/30 text-red-700 dark:text-red-300"
                    : "border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300"
                }`}
              >
                <option value="WORKING">{t('conditionWorking')}</option>
                <option value="BROKEN">{t('conditionBroken')}</option>
              </select>
            </div>
            {deviceData.condition === "BROKEN" && (
              <div>
                <label className="block text-sm font-medium mb-1">{t('invBrokenReasonOptional')}</label>
                <input
                  type="text"
                  placeholder={t('invBrokenReasonPlaceholder')}
                  value={deviceData.statusNote}
                  onChange={e => setDeviceData({ ...deviceData, statusNote: e.target.value })}
                  className="w-full p-2 border border-red-200 dark:border-red-800/60 rounded-xl bg-transparent text-sm"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t('invRoomLocationLabel')}</label>
              <select value={deviceData.roomId} onChange={e => setDeviceData({...deviceData, roomId: e.target.value})} className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent">
                <option value="">{t('invNoRoomSelected')}</option>
                {buildings.map((b: any) => (
                  <optgroup key={b.id} label={b.name}>
                    {sortedRoomsList.filter((r: any) => r.buildingId === b.id).map((r: any) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            
            {!deviceData.id && (
              <div>
                <label className="block text-sm font-medium mb-1">{t('invQuantityLabel')}</label>
                <input 
                  type="number" 
                  min="1" 
                  max="100"
                  value={deviceData.quantity} 
                  onChange={e => setDeviceData({...deviceData, quantity: parseInt(e.target.value) || 1})} 
                  className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent" 
                />
              </div>
            )}
          </div>

          <button type="submit" disabled={loading} className="w-full py-2 bg-blue-600 text-white rounded-xl font-medium mt-4">{loading ? t('savingText') : t('save')}</button>
        </form>
      </Modal>

      {/* Xona bo'yicha ko'p qurilma qo'shish — Bulk Add Modal */}
      <Modal isOpen={isBulkModalOpen} onClose={() => setIsBulkModalOpen(false)} title={t('invBulkAddModalTitle')} wide>
        <form onSubmit={handleBulkSave} className="space-y-4">
          {/* Bino va Xona tanlash */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-200 dark:border-slate-700">
            <div>
              <label className="block text-sm font-medium mb-1">{t('invBuildingRequired')}</label>
              <select 
                required 
                value={bulkBuildingId} 
                onChange={e => { setBulkBuildingId(e.target.value); setBulkRoomId(""); }}
                className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent"
              >
                <option value="">{t('invSelectBuildingPlaceholder')}</option>
                {buildings.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('invRoomRequired')}</label>
              <select 
                required
                value={bulkRoomId} 
                onChange={e => setBulkRoomId(e.target.value)}
                className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent"
                disabled={!bulkBuildingId}
              >
                <option value="">{t('invSelectRoomPlaceholder')}</option>
                {sortedRoomsList.filter((r: any) => r.buildingId === bulkBuildingId).map((r: any) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Dinamik qurilmalar jadvali */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold text-slate-500 uppercase">
                  <th className="pb-2 pr-2 w-[20%]">{t('invCategoryRequired')}</th>
                  <th className="pb-2 pr-2 w-[18%]">{t('deviceName')} *</th>
                  <th className="pb-2 pr-2 w-[17%]">{t('deviceModel')}</th>
                  <th className="pb-2 pr-2 w-[18%]">{t('specifications')}</th>
                  <th className="pb-2 pr-2 w-[13%]">{t('deviceCondition')}</th>
                  <th className="pb-2 pr-2 w-[9%] text-center">{t('invQtyCol')}</th>
                  <th className="pb-2 w-[5%]"></th>
                </tr>
              </thead>
              <tbody className="space-y-2">
                {bulkRows.map((row, index) => (
                  <tr key={index} className="group align-top">
                    <td className="pr-2 py-1">
                      <select 
                        required
                        value={row.categoryId}
                        onChange={e => {
                          const selectedCat = categories.find((c: any) => c.id === e.target.value);
                          const newRows = [...bulkRows];
                          newRows[index] = {
                            ...newRows[index],
                            categoryId: e.target.value,
                            name: selectedCat ? (selectedCat.defaultName || selectedCat.name) : newRows[index].name,
                            model: selectedCat ? (selectedCat.defaultModel || "") : newRows[index].model,
                            specifications: selectedCat ? (selectedCat.specTemplate || "") : newRows[index].specifications
                          };
                          setBulkRows(newRows);
                        }}
                        className="w-full p-2 border rounded-lg dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      >
                        <option value="">{t('invSelectPlaceholder')}</option>
                        {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </td>
                    <td className="pr-2 py-1">
                      <input 
                        required
                        type="text" 
                        placeholder="Lenovo, Epson..." 
                        value={row.name}
                        onChange={e => updateBulkRow(index, "name", e.target.value)}
                        className="w-full p-2 border rounded-lg dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      />
                    </td>
                    <td className="pr-2 py-1">
                      <input 
                        type="text" 
                        placeholder="L4545, X-568..." 
                        value={row.model}
                        onChange={e => updateBulkRow(index, "model", e.target.value)}
                        className="w-full p-2 border rounded-lg dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      />
                    </td>
                    <td className="pr-2 py-1">
                      <input 
                        type="text" 
                        placeholder="i5, 8GB..." 
                        value={row.specifications}
                        onChange={e => updateBulkRow(index, "specifications", e.target.value)}
                        className="w-full p-2 border rounded-lg dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      />
                    </td>
                    <td className="pr-2 py-1 space-y-1">
                      <select
                        value={row.condition}
                        onChange={e => {
                          const cond = e.target.value === "BROKEN" ? "BROKEN" : "WORKING";
                          const updated = [...bulkRows];
                          updated[index] = {
                            ...updated[index],
                            condition: cond,
                            statusNote: cond === "WORKING" ? "" : updated[index].statusNote,
                          };
                          setBulkRows(updated);
                        }}
                        className={`w-full p-2 border rounded-lg text-xs font-semibold ${
                          row.condition === "BROKEN"
                            ? "border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300"
                            : "border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        <option value="WORKING">{t('conditionWorking')}</option>
                        <option value="BROKEN">{t('conditionBroken')}</option>
                      </select>
                      {row.condition === "BROKEN" && (
                        <input
                          type="text"
                          placeholder={t('invReasonShortPlaceholder')}
                          value={row.statusNote}
                          onChange={e => updateBulkRow(index, "statusNote", e.target.value)}
                          className="w-full px-2 py-1.5 border border-red-200 dark:border-red-800/60 rounded-lg bg-white dark:bg-slate-900 text-xs"
                        />
                      )}
                    </td>
                    <td className="pr-2 py-1 text-center">
                      <input 
                        type="number" 
                        min="1" 
                        max="100"
                        value={row.quantity}
                        onChange={e => updateBulkRow(index, "quantity", parseInt(e.target.value) || 1)}
                        className="w-full p-2 border rounded-lg dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-center"
                      />
                    </td>
                    <td className="py-1 text-center">
                      <button 
                        type="button"
                        onClick={() => removeBulkRow(index)}
                        disabled={bulkRows.length === 1}
                        aria-label={t('delete')}
                        className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Yangi satr qo'shish */}
          <button 
            type="button"
            onClick={addBulkRow}
            className="w-full py-2 border-2 border-dashed border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 rounded-xl text-sm font-medium hover:border-blue-400 hover:text-blue-500 transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" /> {t('invAddBulkRowBtn')}
          </button>

          {/* Xulosa va Saqlash */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
              {t('invBulkSummary', { count: bulkRows.reduce((sum, r) => sum + (r.quantity || 1), 0) })}
            </p>
            <button 
              type="submit" 
              disabled={loading || !bulkRoomId}
              className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors"
            >
              {loading ? t('savingText') : t('invSaveAllBtn')}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={isBulkMoveModalOpen} onClose={() => setIsBulkMoveModalOpen(false)} title={t('invMoveModalTitle')}>
        <form onSubmit={handleBulkMoveSubmit} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('invMoveModalDesc', { count: selectedDeviceIds.length })}
          </p>
          <div>
            <label className="block text-sm font-medium mb-1">{t('invSelectTargetRoomRequired')}</label>
            <select 
              required
              value={bulkMoveTargetRoomId} 
              onChange={e => setBulkMoveTargetRoomId(e.target.value)} 
              className="w-full p-2 border rounded-xl dark:border-slate-700 bg-transparent"
            >
              <option value="">{t('invNoRoomSelected')}</option>
              {buildings.map((b: any) => (
                <optgroup key={b.id} label={b.name}>
                  {sortedRoomsList.filter((r: any) => r.buildingId === b.id).map((r: any) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <button type="submit" disabled={loading || !bulkMoveTargetRoomId} className="w-full py-2 bg-indigo-600 text-white rounded-xl font-medium mt-4 transition-colors hover:bg-indigo-700">
            {loading ? t('invMovingText') : t('invMoveBtn')}
          </button>
        </form>
      </Modal>

      {/* CSV Import Modal */}
      <Modal isOpen={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} title={t('invImportModalTitle')}>
        <div className="space-y-6">
          <div className="text-sm text-slate-600 dark:text-slate-400 space-y-2">
            <p>{t('invImportStep1')}</p>
            <p>{t('invImportStep2')}</p>
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 bg-amber-50 dark:bg-amber-900/20 p-2 rounded">
              {t('invImportNote')}
            </p>
          </div>
          
          <div className="flex justify-center w-full">
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-300 border-dashed rounded-xl cursor-pointer bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:border-slate-600 dark:hover:border-slate-500 dark:hover:bg-slate-800 transition-colors">
              <div className="flex flex-col items-center justify-center pt-5 pb-6 px-4 text-center">
                <Upload className="w-8 h-8 mb-3 text-slate-400" />
                <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">
                  <span className="font-semibold">{t('invImportClickUpload')}</span> {t('invImportOrDrop')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('invImportOnlyCsv')}</p>
              </div>
              <input type="file" accept=".csv" className="hidden" onChange={handleImportCSV} disabled={loading} />
            </label>
          </div>
          
          {loading && <p className="text-center text-sm text-blue-600">{t('invImportLoading')}</p>}
        </div>
      </Modal>

      {/* Bulk Mark Broken Modal */}
      <Modal
        isOpen={isBulkConditionModalOpen}
        onClose={() => setIsBulkConditionModalOpen(false)}
        title={t('invBulkBrokenModalTitle', { count: selectedDeviceIds.length })}
      >
        <form onSubmit={handleBulkMarkBrokenSubmit} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('invBulkBrokenModalDesc', { count: selectedDeviceIds.length })}
          </p>
          <div>
            <label className="block text-sm font-medium mb-1">{t('invBulkBrokenNoteLabel')}</label>
            <input
              type="text"
              placeholder={t('invBrokenReasonPlaceholder')}
              value={bulkConditionNote}
              onChange={e => setBulkConditionNote(e.target.value)}
              className="w-full p-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-transparent text-sm focus:ring-2 focus:ring-red-500 outline-none"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsBulkConditionModalOpen(false)}
              className="flex-1 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium transition-colors cursor-pointer"
            >
              {loading ? t('savingText') : t('invBulkBrokenConfirmBtn')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Umumiy bo'lim: Kategoriya bo'yicha xonalar taqsimoti Modali */}
      <Modal
        isOpen={Boolean(selectedOverviewCategory)}
        onClose={() => setSelectedOverviewCategoryId(null)}
        title={
          selectedOverviewCategory
            ? `${selectedOverviewCategory.name} — ${t('invRoomsBreakdownSuffix')}${
                overviewConditionFilter === "WORKING"
                  ? ` (${t('invOnlyWorking')})`
                  : overviewConditionFilter === "BROKEN"
                    ? ` (${t('invOnlyBroken')})`
                    : ""
              }`
            : t('invRoomsDistributionTitle')
        }
        extraWide
      >
        {selectedOverviewCategory && (
          <div className="space-y-4">
            {/* Yuqori ma'lumot va amallar paneli */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                    <Laptop className="w-3.5 h-3.5" />
                    {t('invTotalLabel')}: {selectedCategoryRoomsBreakdown.reduce((s, r) => s + r.count, 0)} {t('countUnitShort')}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {t('conditionWorking')}: {selectedCategoryRoomsBreakdown.reduce((s, r) => s + r.workingCount, 0)}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {t('conditionBroken')}: {selectedCategoryRoomsBreakdown.reduce((s, r) => s + r.brokenCount, 0)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    <DoorOpen className="w-3.5 h-3.5" />
                    {t('invRoomsCountBadge', { count: selectedCategoryRoomsBreakdown.filter((r) => r.roomId !== "unassigned").length })}
                  </span>
                  {selectedOverviewCategory.defaultModel && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {t('invModelLabel')}: <strong className="text-slate-700 dark:text-slate-200">{selectedOverviewCategory.defaultModel}</strong>
                    </span>
                  )}
                </div>
                {selectedOverviewCategory.specTemplate && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {selectedOverviewCategory.specTemplate}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {selectedCategoryRoomsBreakdown.length > 0 && (
                  <button
                    type="button"
                    onClick={exportSelectedCategoryRoomsCSV}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {t('invCsvDownloadShort')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const catId = selectedOverviewCategory.id;
                    setSelectedOverviewCategoryId(null);
                    setFilterCategory(catId);
                    setFilterBuilding("ALL");
                    setFilterCondition(overviewConditionFilter);
                    setSearchQuery("");
                    setActiveTab("devices");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t('invOpenInDevicesTab')}
                </button>
              </div>
            </div>

            {/* Modal ichida xona qidiruvi */}
            {selectedCategoryRoomsBreakdown.length > 4 && (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={overviewModalRoomSearch}
                  onChange={(e) => setOverviewModalRoomSearch(e.target.value)}
                  placeholder={t('invSearchRoomsModalPlaceholder')}
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#111827] text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
                {overviewModalRoomSearch && (
                  <button
                    type="button"
                    onClick={() => setOverviewModalRoomSearch("")}
                    aria-label={t('clearAction')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            {/* Xonalar jadvali — compact padding inside extraWide modal so all 9 columns fit on 1280px */}
            {filteredModalRoomRows.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                {selectedCategoryRoomsBreakdown.length === 0
                  ? t('invNoRoomsForFilter')
                  : t('invNoRoomsForSearch')}
              </div>
            ) : (
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-[11px] uppercase font-semibold border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-2.5 py-2.5 w-9 text-center">№</th>
                        <th className="px-2.5 py-2.5">{t('invBuildingFloorCol')}</th>
                        <th className="px-2.5 py-2.5">{t('invRoomNameCol')}</th>
                        <th className="px-2.5 py-2.5">{t('invDeptDivisionCol')}</th>
                        <th className="px-2.5 py-2.5">{t('invRoomRespCol')}</th>
                        <th className="px-2.5 py-2.5">{t('invInvSerialNoteCol')}</th>
                        <th className="px-2.5 py-2.5 text-center text-emerald-700 dark:text-emerald-400 whitespace-nowrap">{t('conditionWorking')}</th>
                        <th className="px-2.5 py-2.5 text-center text-red-600 dark:text-red-400 whitespace-nowrap">{t('conditionBroken')}</th>
                        <th className="px-2.5 py-2.5 text-center whitespace-nowrap">{t('invTotalLabel')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredModalRoomRows.map((row, idx) => (
                        <tr
                          key={row.roomId}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                        >
                          <td className="px-2.5 py-2.5 text-center text-xs font-semibold text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="px-2.5 py-2.5 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {row.roomId === "unassigned" ? (
                              <span className="text-slate-400 italic">—</span>
                            ) : (
                              <span>
                                {row.buildingName || "-"}
                                {row.floor !== null && (
                                  <span className="text-xs text-slate-500 dark:text-slate-400">
                                    {" "}• {t('invFloorSuffix', { floor: row.floor })}
                                  </span>
                                )}
                              </span>
                            )}
                          </td>
                          <td className="px-2.5 py-2.5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                            {row.roomId === "unassigned" ? (
                              <span className="text-amber-600 dark:text-amber-400 italic font-medium">
                                {t('invUnassignedRoom')}
                              </span>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <span>{row.roomName}</span>
                                <Link
                                  href={`/admin/inventory/rooms/${row.roomId}/passport`}
                                  target="_blank"
                                  className="text-[11px] font-medium px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                                  title={t('invPassportTooltip')}
                                >
                                  {t('roomPassport')}
                                </Link>
                              </div>
                            )}
                          </td>
                          <td className="px-2.5 py-2.5 text-xs text-slate-600 dark:text-slate-300 max-w-[155px]">
                            <span className="line-clamp-2 block" title={row.department || undefined}>
                              {row.department || <span className="text-slate-400 italic">—</span>}
                            </span>
                          </td>
                          <td className="px-2.5 py-2.5 text-xs text-slate-700 dark:text-slate-300 max-w-[135px]">
                            <span className="line-clamp-2 block" title={row.responsiblePerson || undefined}>
                              {row.responsiblePerson || <span className="text-slate-400 italic">—</span>}
                            </span>
                          </td>
                          <td className="px-2.5 py-2.5 text-xs text-slate-600 dark:text-slate-400 max-w-[165px]">
                            {row.codes.length > 0 && (
                              <span className="line-clamp-2 block" title={row.codes.join(", ")}>
                                {row.codes.join(", ")}
                              </span>
                            )}
                            {row.notes.length > 0 && (
                              <span className="text-red-600 dark:text-red-400 line-clamp-2 block mt-0.5" title={row.notes.join("; ")}>
                                {t('invNotePrefix')}: {row.notes.join("; ")}
                              </span>
                            )}
                            {row.codes.length === 0 && row.notes.length === 0 && (
                              <span className="text-slate-400 italic">—</span>
                            )}
                          </td>
                          <td className="px-2.5 py-2.5 text-center font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            {row.workingCount}
                          </td>
                          <td className="px-2.5 py-2.5 text-center font-semibold text-red-600 dark:text-red-400 whitespace-nowrap">
                            {row.brokenCount}
                          </td>
                          <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                            <span className="inline-flex items-center justify-center min-w-[2rem] px-2 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                              {row.count}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-100/80 dark:bg-slate-800/70 border-t-2 border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                      <tr>
                        <td colSpan={2} className="px-2.5 py-2.5 text-right uppercase text-xs tracking-wider">
                          {t('invTotalLabel')}:
                        </td>
                        <td colSpan={4} className="px-2.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                          {t('invRoomsCountBadge', { count: filteredModalRoomRows.filter((r) => r.roomId !== "unassigned").length })}
                          {filteredModalRoomRows.some((r) => r.roomId === "unassigned")
                            ? ` ${t('invPlusUnassigned')}`
                            : ""}
                        </td>
                        <td className="px-2.5 py-2.5 text-center text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                          {filteredModalTotalWorking}
                        </td>
                        <td className="px-2.5 py-2.5 text-center text-red-600 dark:text-red-400 whitespace-nowrap">
                          {filteredModalTotalBroken}
                        </td>
                        <td className="px-2.5 py-2.5 text-center text-base text-blue-600 dark:text-blue-400 whitespace-nowrap">
                          {filteredModalTotalDevices}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

    </div>
  );
}
