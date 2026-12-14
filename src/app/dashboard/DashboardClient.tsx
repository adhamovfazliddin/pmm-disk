"use client";

import { useState, useEffect } from "react";
import { Search, FileText, Video, Presentation, FileArchive, File, ExternalLink, Calendar, Download, LayoutGrid, List, Table, Star, BookOpen, Eye, Folder, PlayCircle, Globe, Share2, Building, GraduationCap, Users, Plus, Edit2, Trash2, X, Loader2, QrCode, RefreshCw } from "lucide-react";
import { extractDriveFolderId, getDriveDownloadUrl } from "@/lib/drive";

import { useLanguage } from "@/lib/i18n";
import { recordMaterialActivity, recordDriveActivity, getDriveStats } from "@/app/actions/analytics";
import { fetchDriveFiles, DriveFile, DriveErrorCode } from "@/app/actions/drive";
import MaterialPreviewModal from "@/components/MaterialPreviewModal";
import QRCodeModal from "@/components/QRCodeModal";
import Pagination from "@/components/ui/Pagination";
import { GridSkeleton } from "@/components/ui/Skeletons";
import { toast } from "sonner";
import { toggleBookmark as toggleBookmarkAction } from "@/app/actions/bookmark";

const FORMAT_ICONS = {
  PDF: <div className="p-2 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-lg shrink-0"><FileText className="w-5 h-5" /></div>,
  Video: <div className="p-2 bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-lg shrink-0"><Video className="w-5 h-5" /></div>,
  Presentation: <div className="p-2 bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 rounded-lg shrink-0"><Presentation className="w-5 h-5" /></div>,
  Archive: <div className="p-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-lg shrink-0"><FileArchive className="w-5 h-5" /></div>,
  Document: <div className="p-2 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg shrink-0"><File className="w-5 h-5" /></div>,
  Folder: <div className="p-2 bg-slate-100 dark:bg-slate-500/10 text-slate-600 dark:text-slate-400 rounded-lg shrink-0"><Folder className="w-5 h-5 fill-slate-200 dark:fill-slate-700" /></div>,
};

const FormatBadge = ({ format }: { format: string }) => {
  const { t } = useLanguage();
  const colors: Record<string, string> = {
    PDF: "bg-red-50 text-red-600 border-red-200/60 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20",
    Document: "bg-blue-50 text-blue-600 border-blue-200/60 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20",
    Presentation: "bg-orange-50 text-orange-600 border-orange-200/60 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20",
    Video: "bg-purple-50 text-purple-600 border-purple-200/60 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20",
    Archive: "bg-indigo-50 text-indigo-600 border-indigo-200/60 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20",
    Folder: "bg-slate-100 text-slate-600 border-slate-200/60 dark:bg-slate-500/10 dark:text-slate-400 dark:border-slate-500/20",
  };
  const labels: Record<string, string> = {
    Video: t('formatVideo'),
    Presentation: t('formatPresentation'),
    Document: t('formatDocument'),
    Archive: t('formatArchive'),
    Folder: t('formatFolder'),
  };
  const colorClass = colors[format] || "bg-slate-50 text-slate-600 border-slate-200/60 dark:bg-slate-500/10 dark:text-slate-400 dark:border-slate-500/20";
  return <span className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-md border ${colorClass}`}>{labels[format] || format}</span>;
};

interface Material {
  id: string;
  title: string;
  description?: string | null;
  subject: string;
  format: string;
  driveFileId: string;
  createdAt: Date;
  thumbnailLink?: string;
  webViewLink?: string;
}

export function getDriveFolderEmbedUrl(urlOrId: string | null | undefined): string | null {
  if (!urlOrId) return null;
  const folderId = extractDriveFolderId(urlOrId) || urlOrId;
  return `https://drive.google.com/embeddedfolderview?id=${folderId}#grid`;
}

export const getFullDriveUrl = (urlOrId?: string | null) => {
  if (!urlOrId) return "https://drive.google.com";
  if (urlOrId.startsWith("http")) return urlOrId;
  return `https://drive.google.com/drive/folders/${urlOrId}`;
};

export function getYouTubeEmbedUrl(url: string): string | null {
  if (!url) return null;
  // Match youtube.com/watch?v=ID, youtu.be/ID, youtube.com/embed/ID, youtube.com/v/ID
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);

  if (match && match[2].length === 11) {
    return `https://www.youtube.com/embed/${match[2]}`;
  }
  return null;
}

const RU_ACADEMIC_TITLES: Record<string, string> = {
  "katta o'qituvchi": "Старший преподаватель",
  "o'qituvchi": "Преподаватель",
  "dotsent": "Доцент",
  "professor": "Профессор",
  "assistent": "Ассистент",
  "stajyor-o'qituvchi": "Преподаватель-стажёр",
  "stajyor o'qituvchi": "Преподаватель-стажёр",
  "kafedra mudiri": "Зав. кафедрой",
  "kafedra dotsenti": "Доцент кафедры",
  "kafedra professori": "Профессор кафедры",
  "metodist": "Методист",
};

function translateAcademicTitle(title: string, language: "UZ" | "RU"): string {
  if (language !== "RU") return title;
  const normalized = title
    .trim()
    .toLowerCase()
    .replace(/[‘’`ʻʼ]/g, "'")
    .replace(/\s+/g, " ");
  return RU_ACADEMIC_TITLES[normalized] || title;
}

type DriveUiError = DriveErrorCode | "EMPTY" | null;

export default function DashboardClient({ 
  initialMaterials, 
  sessionName,
  role,
  departmentName,
  description,
  driveFolderId,
  initialGlobalResources,
  initialBookmarks,
  personalStats,
  initialPersonalResources
}: { 
  initialMaterials: Material[], 
  sessionName: string,
  role?: string,
  departmentName?: string,
  description?: string | null,
  driveFolderId?: string | null,
  initialGlobalResources?: any[],
  initialBookmarks: string[],
  personalStats?: { materials: number, views: number, downloads: number },
  initialPersonalResources?: any[]
}) {
  const { t, language } = useLanguage();
  const [searchTerm, setSearchTerm] = useState("");
  const [formatFilter, setFormatFilter] = useState("ALL");
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [qrMaterial, setQrMaterial] = useState<any | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(initialBookmarks || []);
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);
  const [activeTab, setActiveTab] = useState<"drive" | "platform" | "resources">(driveFolderId ? "drive" : "platform");
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [driveErrorCode, setDriveErrorCode] = useState<DriveUiError>(null);
  const [driveReloadKey, setDriveReloadKey] = useState(0);
  const [driveStats, setDriveStats] = useState({ views: 0, downloads: 0 });

  // Active tab bo'yicha statistika
  const displayStats = activeTab === "drive"
    ? { materials: driveFiles.length, views: driveStats.views, downloads: driveStats.downloads }
    : personalStats;
  
  const [localResources, setLocalResources] = useState(() => {
    const globalRes = initialGlobalResources || [];
    const personalRes = initialPersonalResources || [];
    return [...globalRes, ...personalRes];
  });
  const [resourceSearch, setResourceSearch] = useState("");
  const [resourceFilter, setResourceFilter] = useState("ALL");
  const [resourceViewMode, setResourceViewMode] = useState<"grid" | "list">("grid");

  // Shaxsiy resurslar state
  const [personalResources, setPersonalResources] = useState<any[]>(initialPersonalResources || []);
  const [isPersonalResourceModalOpen, setIsPersonalResourceModalOpen] = useState(false);
  const [editingPersonalResource, setEditingPersonalResource] = useState<any | null>(null);
  const [personalResourceForm, setPersonalResourceForm] = useState({ title: "", url: "", type: "link", category: "", description: "" });
  const [personalResourceLoading, setPersonalResourceLoading] = useState(false);
  const [personalResourceError, setPersonalResourceError] = useState("");

  const filteredLocalResources = localResources.filter(resource => {
    const matchesSearch = resource.title.toLowerCase().includes(resourceSearch.toLowerCase()) || 
                          (resource.description || "").toLowerCase().includes(resourceSearch.toLowerCase());
    const matchesFilter = resourceFilter === "ALL" || resource.type === resourceFilter;
    return matchesSearch && matchesFilter;
  });

  useEffect(() => {
    if (driveFolderId && activeTab === "drive") {
      let cancelled = false;
      const loadDriveFiles = async () => {
        setDriveFiles([]);
        setIsLoadingDrive(true);
        setDriveErrorCode(null);
        try {
          const folderId = extractDriveFolderId(driveFolderId);
          if (!folderId) {
            setDriveErrorCode("INVALID_FOLDER");
            return;
          }
          const result = await fetchDriveFiles(folderId);
          if (!cancelled) {
            if (result.errorCode) {
              setDriveErrorCode(result.errorCode);
              return;
            }
            const files = result.files || [];
            setDriveFiles(files);
            if (files.length === 0) {
              setDriveErrorCode("EMPTY");
            } else {
              try {
                const fileIds = files.map(f => f.id);
                const stats = await getDriveStats(fileIds);
                if (!cancelled) setDriveStats(stats);
              } catch (statsErr) {
                console.error("Failed to fetch drive stats:", statsErr);
              }
            }
          }
        } catch (error) {
          console.error(error);
          if (!cancelled) {
            setDriveErrorCode("NETWORK");
          }
        } finally {
          if (!cancelled) {
            setIsLoadingDrive(false);
          }
        }
      };
      loadDriveFiles();
      return () => { cancelled = true; };
    }
  }, [driveFolderId, activeTab, driveReloadKey]);

  const driveErrorMessage = driveErrorCode
    ? driveErrorCode === "INVALID_FOLDER"
      ? t("driveInvalidFolder")
      : driveErrorCode === "EMPTY"
        ? t("driveEmptyFolder")
        : driveErrorCode === "FORBIDDEN"
          ? t("driveForbidden")
          : driveErrorCode === "NOT_FOUND"
            ? t("driveNotFound")
            : driveErrorCode === "NETWORK"
              ? t("driveNetworkError")
              : t("driveApiError")
    : "";

  useEffect(() => {
    try {
      const savedMode = localStorage.getItem('materials_view_mode');
      if (savedMode === 'grid' || savedMode === 'table') { setViewMode(savedMode); } else if (typeof window !== 'undefined' && window.innerWidth < 768) { setViewMode('grid'); }
    } catch (e) {
      console.warn('Failed to read from localStorage:', e);
    }
  }, []);

  const toggleBookmark = async (id: string) => {
    const isBookmarked = bookmarkedIds.includes(id);
    
    // Optimistic update
    setBookmarkedIds(prev => 
      isBookmarked ? prev.filter(bId => bId !== id) : [...prev, id]
    );

    try {
      const res = await toggleBookmarkAction(id);
      if (res.error) {
        // Rollback on error
        toast.error(res.error);
        setBookmarkedIds(prev => 
          isBookmarked ? [...prev, id] : prev.filter(bId => bId !== id)
        );
      } else {
        toast.success(res.bookmarked ? "Saqlandi" : "Olib tashlandi");
      }
    } catch (err) {
      // Rollback on error
      toast.error("Xatolik yuz berdi");
      setBookmarkedIds(prev => 
        isBookmarked ? [...prev, id] : prev.filter(bId => bId !== id)
      );
    }
  };

  const handleViewModeChange = (mode: "grid" | "table") => {
    setViewMode(mode);
    localStorage.setItem('materials_view_mode', mode);
  };

  const filteredMaterials = initialMaterials.filter((material) => {
    if (showBookmarksOnly && !bookmarkedIds.includes(material.id)) return false;
    const matchesSearch = material.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      material.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (material.description || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFormat = formatFilter === "ALL" || material.format === formatFilter;
    return matchesSearch && matchesFormat;
  });

  const mappedDriveFiles = driveFiles.map(file => {
    let format = "Document";
    const mime = (file.mimeType || "").toLowerCase();
    if (mime.includes("pdf")) format = "PDF";
    else if (mime.includes("video") || mime.includes("mp4")) format = "Video";
    else if (mime.includes("presentation") || mime.includes("powerpoint")) format = "Presentation";
    else if (mime.includes("zip") || mime.includes("rar") || mime.includes("archive")) format = "Archive";
    else if (mime.includes("folder")) format = "Folder";

    return {
      id: file.id,
      title: file.name,
      description: "",
      subject: "Google Drive",
      format,
      driveFileId: file.id,
      createdAt: file.modifiedTime ? new Date(file.modifiedTime) : new Date(),
      isDriveFile: true,
      webViewLink: file.webViewLink,
      webContentLink: file.webContentLink,
      thumbnailLink: file.thumbnailLink
    };
  }).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  const [currentPage, setCurrentPage] = useState(1);
  const [resourcesPage, setResourcesPage] = useState(1);
  const itemsPerPage = 12;

  const displayMaterialsFull = activeTab === "platform" 
    ? filteredMaterials 
    : mappedDriveFiles.filter((material) => {
        const matchesSearch = material.title.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesFormat = formatFilter === "ALL" || material.format === formatFilter;
        return matchesSearch && matchesFormat;
      });

  const totalPages = Math.ceil(displayMaterialsFull.length / itemsPerPage);
  const displayMaterials = displayMaterialsFull.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalResourcesPages = Math.ceil(filteredLocalResources.length / itemsPerPage);
  const displayResources = filteredLocalResources.slice(
    (resourcesPage - 1) * itemsPerPage,
    resourcesPage * itemsPerPage
  );

  // Reset pagination when search or filters change
  useEffect(() => { setCurrentPage(1); }, [searchTerm, formatFilter, activeTab, showBookmarksOnly]);
  useEffect(() => { setResourcesPage(1); }, [resourceSearch, resourceFilter]);

  return (
    <div className="space-y-6">
      {/* Top Header Section */}
      <div className="bg-white dark:bg-[#111827]/90 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800/80 p-6 md:p-8 flex flex-col 2xl:flex-row justify-between items-start 2xl:items-center gap-6 2xl:gap-8">
        
        {/* Left side: Profile */}
        <div className="flex-1 flex flex-col w-full min-w-0">
           <div className="flex items-start sm:items-center gap-4">
              <div className="p-3 bg-blue-100/70 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-xl shrink-0">
                 {role === "TEACHER" ? <GraduationCap className="w-8 h-8" /> : <Building className="w-8 h-8" />}
              </div>
              <div className="min-w-0 flex-1">
                 <h1 className="text-xl md:text-2xl font-bold text-blue-950 dark:text-white leading-tight">
                   {role === "TEACHER" ? (t('teacherDashboardTitle') || "O'qituvchi Boshqaruv Paneli") : (t('departmentDashboardTitle') || "Kafedra Boshqaruv Paneli")}
                 </h1>
                 <p className="mt-1.5 text-base font-semibold text-blue-700 dark:text-blue-400 break-words">
                   {sessionName}
                 </p>
                 {((role === "TEACHER" && departmentName) ||
                   (description &&
                     description.trim().toLowerCase() !== sessionName.trim().toLowerCase() &&
                     (!departmentName || description.trim().toLowerCase() !== departmentName.trim().toLowerCase()))) && (
                   <div className="mt-2.5 flex flex-wrap items-center gap-2">
                     {role === "TEACHER" && departmentName && (
                       <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/80">
                         <Building className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                         {departmentName}
                       </span>
                     )}
                     {description &&
                       description.trim().toLowerCase() !== sessionName.trim().toLowerCase() &&
                       (!departmentName || description.trim().toLowerCase() !== departmentName.trim().toLowerCase()) && (
                         <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60">
                           {translateAcademicTitle(description, language)}
                         </span>
                       )}
                   </div>
                 )}
              </div>
           </div>
           
           {driveFolderId && (
             <div className="mt-5 flex">
                <a 
                  href={getFullDriveUrl(driveFolderId)}
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-white text-slate-700 hover:bg-slate-50 dark:bg-slate-800/70 dark:hover:bg-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 px-5 py-2.5 rounded-xl transition-colors shadow-sm font-semibold text-sm w-full sm:w-auto"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 87.3 78" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3L27.5 53H0c0 1.55.4 3.1 1.2 4.5l5.4 9.35z" fill="#0066DA"/>
                    <path d="M43.65 25L29.9 1.2C28.55.4 27 0 25.45 0c-1.55 0-3.1.4-4.5 1.2L6.6 26.55 27.5 53l16.15-28z" fill="#00AC47"/>
                    <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H60.1L73.55 76.8z" fill="#EA4335"/>
                    <path d="M43.65 25L59.8.4C58.4-.2 56.9-.1 55.45.5c-.75.3-1.4.75-1.95 1.3L27.5 53l16.15-28z" fill="#00832D"/>
                    <path d="M60.1 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h48.55c1.6 0 3.1-.45 4.5-1.2L60.1 53z" fill="#2684FC"/>
                    <path d="M73.4 26.55L59.65 2.75C58.85 1.4 57.7.3 56.35-.5L43.65 25 60.1 53h27.2c0-1.55-.4-3.1-1.2-4.5L73.4 26.55z" fill="#FFBA00"/>
                  </svg>
                  {t('openInDrive')}
                </a>
             </div>
           )}
        </div>

        {/* Right / Bottom side: Stats */}
        {displayStats && (
          <div className="2xl:w-auto w-full pt-4 border-t border-slate-100 dark:border-slate-800 2xl:pt-0 2xl:border-t-0">
            <h3 className="font-bold text-slate-800 dark:text-slate-200 text-xs uppercase tracking-wider mb-3 2xl:hidden">{t('personalStats')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-100 dark:border-slate-700/60 2xl:min-w-[172px]">
                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">{t('statMaterial')}</p>
                  <p className="text-2xl font-black text-slate-900 dark:text-white leading-none mt-1">{displayStats.materials}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-100 dark:border-slate-700/60 2xl:min-w-[172px]">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                  <Eye className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">{t('statViews')}</p>
                  <p className="text-2xl font-black text-slate-900 dark:text-white leading-none mt-1">{displayStats.views}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-100 dark:border-slate-700/60 2xl:min-w-[172px]">
                <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-500/20 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0">
                  <Download className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">{t('statDownloads')}</p>
                  <p className="text-2xl font-black text-slate-900 dark:text-white leading-none mt-1">{displayStats.downloads}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap gap-1.5 bg-slate-100 dark:bg-slate-800/90 p-1.5 rounded-xl w-fit border border-slate-200/80 dark:border-slate-700/80 shadow-sm">
        {driveFolderId && (
          <button
            onClick={() => setActiveTab("drive")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "drive"
                ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
            }`}
          >
            📁 {role === "TEACHER" ? (t('teacherDriveFolder') || "O'qituvchi Drive Jildi") : (t('tabDriveFolder') || "Kafedra Drive Jildi")}
          </button>
        )}
        <button
          onClick={() => setActiveTab("platform")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "platform"
              ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-sm"
              : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
          }`}
        >
          📚 {t('tabPlatformMaterials') || "Platforma Materiallari"}
        </button>
        <button
          onClick={() => setActiveTab("resources")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "resources"
              ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-sm"
              : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
          }`}
        >
          🎓 {t('tabUsefulResources') || "Foydali Resurslar"}
        </button>
      </div>

      {activeTab === "resources" && (
        <div className="space-y-6">
          {/* Header & Quick Filter Toolbar */}
          <div className="flex flex-col md:flex-row gap-4 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-md p-4 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800/80">
            <div className="flex items-center justify-between md:w-auto md:pr-4 md:border-r border-slate-200 dark:border-slate-800">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-500" /> {t('tabUsefulResources') || "Foydali Resurslar"}
              </h2>
              <span className="ml-3 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 py-0.5 px-2.5 rounded-full text-xs font-semibold">
                {filteredLocalResources.length}
              </span>
            </div>
            
            <div className="flex-1 flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center w-full">
              <div className="relative flex-1 w-full max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder={t('search')}
                  value={resourceSearch}
                  onChange={(e) => setResourceSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#1E293B]/80 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/60 dark:border-slate-700/80 flex-wrap">
                  {[{id: "ALL", label: t('all')}, {id: "video", label: "🎬 " + t('videoLessons')}, {id: "link", label: "🌐 " + t('usefulLinks')}].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setResourceFilter(tab.id)}
                      className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${resourceFilter === tab.id ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-700/50'}`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-lg border border-slate-200 dark:border-slate-700/80 shrink-0">
                  <button
                    type="button"
                    onClick={() => setResourceViewMode('grid')}
                    title={t('gridView')}
                    aria-label={t('gridView')}
                    className={`p-1.5 rounded-md transition-colors ${resourceViewMode === 'grid' ? 'bg-white dark:bg-slate-600 shadow-sm text-blue-600 dark:text-blue-300' : 'text-slate-500 hover:text-slate-700 dark:text-slate-300 dark:hover:text-white'}`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setResourceViewMode('list')}
                    title={t('listView')}
                    aria-label={t('listView')}
                    className={`p-1.5 rounded-md transition-colors ${resourceViewMode === 'list' ? 'bg-white dark:bg-slate-600 shadow-sm text-blue-600 dark:text-blue-300' : 'text-slate-500 hover:text-slate-700 dark:text-slate-300 dark:hover:text-white'}`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {filteredLocalResources.length === 0 ? (
            <div className="py-20 px-6 flex flex-col items-center justify-center text-center bg-white/90 dark:bg-[#111827]/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-800/80 transition-colors">
              <div className="w-20 h-20 mb-5 rounded-full bg-slate-50 dark:bg-[#1E293B]/60 flex items-center justify-center border border-slate-100 dark:border-slate-700">
                <Search className="w-10 h-10 text-slate-300 dark:text-slate-500" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t('noResourcesFound')}</h3>
              <p className="text-gray-500 dark:text-gray-400 max-w-md">
                {t('noResourcesSearchHint')}
              </p>
            </div>
          ) : (
            <div className={resourceViewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" : "flex flex-col gap-4"}>
              {filteredLocalResources.map((resource) => (
                <div key={resource.id} className={`backdrop-blur-md bg-white/90 dark:bg-[#111827]/90 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800/80 overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-xl ${resourceViewMode === 'list' ? 'flex flex-col sm:flex-row' : 'flex flex-col h-full'}`}>
                  
                  {/* Thumbnail Section */}
                  <div className={`${resourceViewMode === 'list' ? 'w-full sm:w-64 sm:h-auto border-r border-slate-100 dark:border-slate-800/50' : 'w-full aspect-video border-b border-slate-100 dark:border-slate-800/50'} relative bg-slate-900 shrink-0`}>
                    {resource.type === "video" ? (
                      getYouTubeEmbedUrl(resource.url) ? (
                        <iframe 
                          className="absolute inset-0 w-full h-full"
                          src={getYouTubeEmbedUrl(resource.url)!} 
                          title={resource.title} 
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                          allowFullScreen
                        />
                      ) : (
                        <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-slate-800 text-slate-300 p-4">
                          <PlayCircle className="w-10 h-10 mb-2 opacity-50" />
                          <span className="text-xs font-medium text-center mb-2">{t('videoEmbedUnavailable')}</span>
                        </div>
                      )
                    ) : (
                      <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-blue-500/10 to-indigo-500/10 dark:from-blue-900/20 dark:to-indigo-900/20 flex flex-col items-center justify-center">
                        <div className="w-14 h-14 bg-white/80 dark:bg-[#1E293B]/80 backdrop-blur-sm rounded-full flex items-center justify-center shadow-sm mb-2">
                          <Globe className="w-7 h-7 text-blue-500" />
                        </div>
                        {(() => {
                          try {
                            return <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-white/60 dark:bg-black/20 px-2 py-0.5 rounded-full">{new URL(resource.url).hostname.replace('www.','')}</span>;
                          } catch {
                            return null;
                          }
                        })()}
                      </div>
                    )}
                    
                    {/* Badge Overlay */}
                    <div className="absolute top-3 left-3">
                      <span className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border backdrop-blur-md shadow-sm flex items-center gap-1.5 ${
                        resource.type === 'video' 
                          ? 'bg-red-500/90 text-white border-red-400/50'
                          : 'bg-blue-500/90 text-white border-blue-400/50'
                      }`}>
                        {resource.type === 'video' ? <Video className="w-3 h-3" /> : <ExternalLink className="w-3 h-3" />}
                        {resource.category || (resource.type === 'video' ? t('videoLesson') : t('websiteLink'))}
                      </span>
                    </div>
                  </div>
                  
                  {/* Content Section */}
                  <div className={`p-5 flex-1 flex flex-col ${resourceViewMode === 'list' ? 'justify-center' : ''}`}>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 line-clamp-2 leading-snug">
                      {resource.title}
                    </h3>
                    
                    <p className={`text-gray-600 dark:text-gray-400 text-sm ${resourceViewMode === 'list' ? 'mb-0 line-clamp-2' : 'mb-5 line-clamp-3'}`}>
                      {resource.description}
                    </p>
                    
                    {resourceViewMode === 'grid' && (
                      <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800/50">
                        {resource.type === 'video' && !getYouTubeEmbedUrl(resource.url) ? (
                          <a 
                            href={resource.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="w-full flex items-center justify-center gap-2 bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                          >
                            <Video className="w-4 h-4" /> {t('watchOnYouTube')} ↗
                          </a>
                        ) : resource.type === 'video' ? (
                          <a 
                            href={resource.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="w-full flex items-center justify-center gap-2 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                          >
                            {t('openOnYouTube')} <ExternalLink className="w-4 h-4" />
                          </a>
                        ) : (
                          <a 
                            href={resource.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="w-full flex items-center justify-center gap-2 bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-blue-900/50 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                          >
                            {t('visitWebsite')} ↗
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  {/* List View Action Button (Right Aligned) */}
                  {resourceViewMode === 'list' && (
                    <div className="p-5 sm:pl-0 flex flex-col justify-center sm:border-l border-slate-100 dark:border-slate-800/50 sm:ml-5 shrink-0 sm:w-48">
                        {resource.type === 'video' ? (
                          <a 
                            href={resource.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="w-full flex flex-col items-center justify-center gap-2 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 px-4 py-3 rounded-xl text-sm font-semibold transition-colors text-center"
                          >
                            <PlayCircle className="w-5 h-5 text-red-500" /> {t('watchVideo')} ▶
                          </a>
                        ) : (
                          <a 
                            href={resource.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="w-full flex flex-col items-center justify-center gap-2 bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-blue-900/50 px-4 py-3 rounded-xl text-sm font-semibold transition-colors text-center"
                          >
                            <ExternalLink className="w-5 h-5 text-blue-500" /> {t('goToSite')} ↗
                          </a>
                        )}
                    </div>
                  )}

                </div>
              ))}
            </div>
          )}

        </div>
      )}


      {/* Platform Materials & Drive Materials (Unified UI) */}
      {activeTab !== "resources" && (
        <>
          <div className="flex flex-col gap-3 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-md p-4 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800/80">
            {/* Row 1: Search input + Grid/Table toggle */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder={t('search')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-300 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#1E293B]/80 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                />
              </div>

              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700/80 shrink-0">
                <button
                  type="button"
                  onClick={() => handleViewModeChange('grid')}
                  title={t('gridView')}
                  aria-label={t('gridView')}
                  className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-blue-300' : 'text-slate-500 hover:text-slate-700 dark:text-slate-300 dark:hover:text-white'}`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleViewModeChange('table')}
                  title={t('tableView')}
                  aria-label={t('tableView')}
                  className={`p-2 rounded-lg transition-colors ${viewMode === 'table' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-blue-300' : 'text-slate-500 hover:text-slate-700 dark:text-slate-300 dark:hover:text-white'}`}
                >
                  <Table className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Row 2: Favorites + Format filter pills */}
            <div className="flex flex-wrap gap-2 items-center pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                onClick={() => setShowBookmarksOnly(!showBookmarksOnly)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors border flex items-center gap-1.5 ${
                  showBookmarksOnly
                    ? 'bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700/60'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <Star className={`w-4 h-4 transition-transform ${showBookmarksOnly ? 'fill-current scale-110 text-amber-500' : ''}`} /> {t('filterFavorites') || "Tanlanganlar"}
              </button>
              <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:block"></div>
              {[
                { value: "ALL", label: t('allFormats') },
                { value: "PDF", label: "PDF" },
                { value: "Video", label: t('formatVideo') },
                { value: "Presentation", label: t('formatPresentation') },
                { value: "Document", label: t('formatDocument') },
                { value: "Archive", label: t('formatArchive') },
              ].map(fmt => (
                <button
                  type="button"
                  key={fmt.value}
                  onClick={() => setFormatFilter(fmt.value)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors border ${formatFilter === fmt.value
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-200 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

      {/* Materials */}
      {(activeTab === "drive" && isLoadingDrive) ? (
        <div className="pt-4">
          <GridSkeleton count={6} />
        </div>
      ) : (activeTab === "drive" && driveErrorCode) ? (
        <div className="py-16 px-6 flex flex-col items-center justify-center text-center bg-red-50/90 dark:bg-red-950/30 backdrop-blur-md rounded-2xl border border-red-200 dark:border-red-800/50">
          <p className="text-base sm:text-lg font-semibold text-red-700 dark:text-red-300 max-w-lg mb-4">
            {driveErrorMessage}
          </p>
          <button
            type="button"
            onClick={() => setDriveReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            {t('retry')}
          </button>
        </div>
      ) : displayMaterials.length === 0 ? (
        <div className="py-20 px-6 flex flex-col items-center justify-center text-center bg-white/90 dark:bg-[#111827]/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-800/80 transition-colors">
          <div className="w-16 h-16 mb-4 rounded-full bg-slate-100 dark:bg-[#1E293B]/60 flex items-center justify-center">
            <Search className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">{t('noMaterialsDashboard')}</h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-sm">
            {t('noMaterialsHint')}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayMaterials.map((material) => (
            <div key={material.id} className="backdrop-blur-md bg-white/90 dark:bg-[#111827]/90 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800/80 overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full group">
              {/* Thumbnail / Header Section edge-to-edge */}
              <div className="w-full h-40 bg-slate-100 dark:bg-[#1E293B]/60 relative border-b border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
                {material.thumbnailLink ? (
                  <img src={material.thumbnailLink} alt={material.title} className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105" referrerPolicy="no-referrer" />
                ) : material.driveFileId ? (
                  <>
                    <img 
                      src={`https://drive.google.com/thumbnail?id=${material.driveFileId}&sz=w800`} 
                      alt={material.title} 
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105" 
                      referrerPolicy="no-referrer" 
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                        if (fallback) fallback.style.display = 'flex';
                      }}
                    />
                    <div className="w-full h-full flex-col items-center justify-center text-slate-400 opacity-60" style={{ display: 'none' }}>
                      {FORMAT_ICONS[material.format as keyof typeof FORMAT_ICONS] || <File className="w-12 h-12" />}
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 opacity-60">
                    {FORMAT_ICONS[material.format as keyof typeof FORMAT_ICONS] || <File className="w-12 h-12" />}
                  </div>
                )}
                
                {/* Absolute positioned elements over the thumbnail */}
                <div className="absolute top-3 right-3 flex items-center gap-2">
                  <span className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-white/90 text-slate-800 dark:bg-black/60 dark:text-slate-200 backdrop-blur-md shadow-sm border border-black/5 dark:border-white/10 transition-colors">
                    <BookOpen className="w-3.5 h-3.5" /> {material.subject}
                  </span>
                  <button 
                    onClick={() => toggleBookmark(material.id)}
                    className="p-1.5 bg-white/90 dark:bg-black/60 backdrop-blur-md shadow-sm border border-black/5 dark:border-white/10 text-slate-500 hover:text-amber-500 rounded-lg transition-all"
                    title={t('bookmarkToggle')}
                  >
                    <Star className={`w-4 h-4 transition-transform ${bookmarkedIds.includes(material.id) ? 'fill-amber-400 text-amber-500 scale-110' : ''}`} />
                  </button>
                </div>
              </div>

              <div className="p-4 flex-1">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1.5 line-clamp-2 leading-snug" title={material.title}>
                  {material.title}
                </h3>

                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-3 transition-colors">{material.description || ""}</p>
              </div>

              <div className="px-5 py-4 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col gap-3 mt-auto transition-colors">
                <div className="flex justify-between items-center w-full">
                  <FormatBadge format={material.format} />
                  <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 gap-1.5 font-medium">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(material.createdAt).toLocaleString("ru-RU", { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '')}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {/* Google Drive-da ochish — asosiy tugma */}
                  <a
                    href={`https://drive.google.com/file/d/${material.driveFileId}/view`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 text-sm font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700 px-3 py-2.5 rounded-xl transition-all shadow-sm"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 87.3 78" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3L27.5 53H0c0 1.55.4 3.1 1.2 4.5l5.4 9.35z" fill="#0066DA"/>
                      <path d="M43.65 25L29.9 1.2C28.55.4 27 0 25.45 0c-1.55 0-3.1.4-4.5 1.2L6.6 26.55 27.5 53l16.15-28z" fill="#00AC47"/>
                      <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H60.1L73.55 76.8z" fill="#EA4335"/>
                      <path d="M43.65 25L59.8.4C58.4-.2 56.9-.1 55.45.5c-.75.3-1.4.75-1.95 1.3L27.5 53l16.15-28z" fill="#00832D"/>
                      <path d="M60.1 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h48.55c1.6 0 3.1-.45 4.5-1.2L60.1 53z" fill="#2684FC"/>
                      <path d="M73.4 26.55L59.65 2.75C58.85 1.4 57.7.3 56.35-.5L43.65 25 60.1 53h27.2c0-1.55-.4-3.1-1.2-4.5L73.4 26.55z" fill="#FFBA00"/>
                    </svg>
                    {t('openInDrive')}
                  </a>

                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const url = material.webViewLink || `https://drive.google.com/file/d/${material.driveFileId}/view`;
                        navigator.clipboard.writeText(url);
                        toast.success(t('copiedLink'));
                      }}
                      className="flex-none flex items-center justify-center p-2 text-slate-500 hover:text-blue-600 bg-slate-100 hover:bg-blue-50 dark:bg-slate-700/50 dark:hover:bg-blue-900/30 dark:hover:text-blue-400 rounded-md transition-colors"
                      title={t('shareCopyLink')}
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (material.format === "PDF") {
                          const url = `/api/preview/${material.driveFileId}`;
                          window.open(url, "_blank");
                        } else {
                          setSelectedMaterial(material);
                          setIsPreviewOpen(true);
                        }
                        // Drive fayl ko'rish statistikasi
                        setDriveStats(prev => ({ ...prev, views: prev.views + 1 }));
                        recordDriveActivity(material.driveFileId, 'VIEW').catch(console.error);
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 text-sm font-medium bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-blue-900/50 px-3 py-2 rounded-md transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" /> {t('preview')}
                      </button>
                      <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setQrMaterial(material); }}
                        className="flex items-center justify-center p-2 text-sm font-medium bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 rounded-md transition-colors"
                        title="QR-Kod"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                    <a
                      href={getDriveDownloadUrl(material.driveFileId, material.format)}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => {
                        // Drive fayl yuklash statistikasi
                        setDriveStats(prev => ({ ...prev, downloads: prev.downloads + 1 }));
                        recordDriveActivity(material.driveFileId, 'DOWNLOAD').catch(console.error);
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 text-sm font-medium bg-green-50 text-green-600 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400 dark:hover:bg-green-900/50 px-3 py-2 rounded-md transition-colors"
                    >
                      <Download className="w-4 h-4" /> {t('download')}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="backdrop-blur-md bg-white/90 dark:bg-[#111827]/90 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800/80 overflow-hidden transition-colors">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-200/80 dark:border-slate-700/50">
                  <th className="p-4 font-semibold text-slate-600 dark:text-slate-300 w-12 text-center">{t('no') || "№"}</th>
                  <th className="p-4 font-semibold text-slate-600 dark:text-slate-300">{t('titleFileName')}</th>
                  {activeTab !== "drive" && (
                    <th className="p-4 font-semibold text-slate-600 dark:text-slate-300">{t('colCategoryDept')}</th>
                  )}
                  <th className="p-4 font-semibold text-slate-600 dark:text-slate-300">{t('formatType')}</th>
                  <th className="p-4 font-semibold text-slate-600 dark:text-slate-300">{t('dateAdded')}</th>
                  <th className="p-4 font-semibold text-slate-600 dark:text-slate-300 text-right">{t('colActions')}</th>
                </tr>
              </thead>
              <tbody>
                {displayMaterials.map((material, index) => (
                  <tr key={material.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-all group">
                    <td className="p-4 text-center font-medium text-slate-500">{(currentPage - 1) * itemsPerPage + index + 1}</td>
                    <td className="p-4 align-middle font-medium text-slate-900 dark:text-slate-100 max-w-md">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          {material.thumbnailLink ? (
                            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
                              <img src={material.thumbnailLink} alt={material.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            </div>
                          ) : material.driveFileId ? (
                            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 relative">
                              <img 
                                src={`https://drive.google.com/thumbnail?id=${material.driveFileId}&sz=w200`} 
                                alt={material.title} 
                                className="w-full h-full object-cover" 
                                referrerPolicy="no-referrer" 
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                                  if (fallback) fallback.style.display = 'flex';
                                }}
                              />
                              <div className="absolute inset-0 bg-slate-100 dark:bg-[#1E293B]/60 flex items-center justify-center" style={{ display: 'none' }}>
                                {FORMAT_ICONS[material.format as keyof typeof FORMAT_ICONS] || <File className="w-5 h-5 text-gray-500" />}
                              </div>
                            </div>
                          ) : (
                            FORMAT_ICONS[material.format as keyof typeof FORMAT_ICONS] || <div className="p-2 bg-slate-100 dark:bg-[#1E293B]/60 rounded-lg shrink-0"><File className="w-5 h-5 text-gray-500" /></div>
                          )}
                          <div className="flex flex-col min-w-0 gap-0.5">
                            <span className="truncate font-semibold text-gray-900 dark:text-white">{material.title}</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{material.description || ""}</span>
                          </div>
                        </div>

                        {/* Google Drive tugmasi (Ro'yxat ko'rinishi uchun) */}
                        <a
                          href={`https://drive.google.com/file/d/${material.driveFileId}/view`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white text-slate-700 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 rounded-lg transition-all border border-slate-200 dark:border-slate-700 shadow-sm"
                        >
                          <svg className="w-3.5 h-3.5" viewBox="0 0 87.3 78" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3L27.5 53H0c0 1.55.4 3.1 1.2 4.5l5.4 9.35z" fill="#0066DA"/>
                            <path d="M43.65 25L29.9 1.2C28.55.4 27 0 25.45 0c-1.55 0-3.1.4-4.5 1.2L6.6 26.55 27.5 53l16.15-28z" fill="#00AC47"/>
                            <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H60.1L73.55 76.8z" fill="#EA4335"/>
                            <path d="M43.65 25L59.8.4C58.4-.2 56.9-.1 55.45.5c-.75.3-1.4.75-1.95 1.3L27.5 53l16.15-28z" fill="#00832D"/>
                            <path d="M60.1 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h48.55c1.6 0 3.1-.45 4.5-1.2L60.1 53z" fill="#2684FC"/>
                            <path d="M73.4 26.55L59.65 2.75C58.85 1.4 57.7.3 56.35-.5L43.65 25 60.1 53h27.2c0-1.55-.4-3.1-1.2-4.5L73.4 26.55z" fill="#FFBA00"/>
                          </svg>
                          Google Drive
                        </a>
                      </div>
                    </td>
                    {activeTab !== "drive" && (
                      <td className="p-4 align-middle">
                        <span className="flex items-center gap-1.5 w-max px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-700 dark:bg-[#1E293B]/60 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60">
                          <BookOpen className="w-3.5 h-3.5" /> {material.subject}
                        </span>
                      </td>
                    )}
                    <td className="p-4 align-middle">
                      <FormatBadge format={material.format} />
                    </td>
                    <td className="p-4 align-middle">
                      <span className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(material.createdAt).toLocaleString("ru-RU", { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '')}
                      </span>
                    </td>
                    <td className="p-4 align-middle text-right">
                      <div className="flex justify-end gap-1.5 opacity-100">
                        <button
                          onClick={() => toggleBookmark(material.id)}
                          className="p-2 text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 rounded-xl transition-all"
                          title={t('bookmarkToggle')}
                        >
                          <Star className={`w-4 h-4 transition-transform ${bookmarkedIds.includes(material.id) ? 'fill-amber-400 text-amber-500 scale-110' : ''}`} />
                        </button>
                        <button
                          onClick={() => {
                            const url = material.webViewLink || `https://drive.google.com/file/d/${material.driveFileId}/view`;
                            navigator.clipboard.writeText(url);
                            toast.success(t('copiedLink'));
                          }}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:text-blue-400 dark:hover:bg-blue-500/10 rounded-xl transition-all"
                          title={t('shareCopyLink')}
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (material.format === "PDF") {
                              const url = `/api/preview/${material.driveFileId}`;
                              window.open(url, "_blank");
                            } else {
                              setSelectedMaterial(material);
                              setIsPreviewOpen(true);
                            }
                            // Drive fayl bo'lsa statistika oshirish
                            if (activeTab === "drive") {
                              setDriveStats(prev => ({ ...prev, views: prev.views + 1 }));
                              recordDriveActivity(material.driveFileId, 'VIEW').catch(console.error);
                            } else {
                              recordMaterialActivity(material.id, 'VIEW').catch(console.error);
                            }
                          }}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:text-blue-400 dark:hover:bg-blue-500/10 rounded-xl transition-all"
                          title={t('preview')}
                        >
                          <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setQrMaterial(material); }}
                            className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:text-purple-400 dark:hover:bg-purple-500/10 rounded-xl transition-all"
                            title="QR-Kod"
                          >
                            <QrCode className="w-4 h-4" />
                          </button>
                        <a
                          href={getDriveDownloadUrl(material.driveFileId, material.format)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => {
                            if (activeTab === "drive") {
                              setDriveStats(prev => ({ ...prev, downloads: prev.downloads + 1 }));
                              recordDriveActivity(material.driveFileId, 'DOWNLOAD').catch(console.error);
                            } else {
                              recordMaterialActivity(material.id, 'DOWNLOAD').catch(console.error);
                            }
                          }}
                          className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-emerald-500/10 rounded-xl transition-all"
                          title={t('download')}
                        >
                          <Download className="w-4 h-4" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      
      {/* Sahifalash tugmalari (Pagination) */}
      {!isLoadingDrive && !driveErrorCode && displayMaterialsFull.length > itemsPerPage && (
        <Pagination 
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      )}
      
        </>
      )}

      <MaterialPreviewModal
        material={selectedMaterial}
        isOpen={isPreviewOpen}
        onClose={() => {
          setIsPreviewOpen(false);
          // Small delay before clearing data so exit animation has time
          setTimeout(() => setSelectedMaterial(null), 300);
        }}
      />


      <QRCodeModal 
        isOpen={!!qrMaterial} 
        onClose={() => setQrMaterial(null)} 
        material={qrMaterial} 
      />
    </div>
  );
}
