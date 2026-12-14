"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createMaterial } from "@/app/actions/material";
import { toast } from "sonner";
import { FileText, Link as LinkIcon, Loader2, Video, Presentation, FileArchive, File, Type, AlignLeft } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export default function NewMaterialClient() {
  const router = useRouter();
  const { t } = useLanguage();
  
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [format, setFormat] = useState("PDF");
  const [driveUrl, setDriveUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const FORMAT_OPTIONS = [
    { id: "PDF", label: t('pdfDoc') || "PDF Hujjat", icon: FileText, color: "text-red-500", bg: "bg-red-50 dark:bg-red-500/10", border: "border-red-200 dark:border-red-500/20" },
    { id: "Document", label: t('wordDoc') || "Word (DOCX)", icon: File, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-500/10", border: "border-blue-200 dark:border-blue-500/20" },
    { id: "Presentation", label: t('presentation') || "Taqdimot", icon: Presentation, color: "text-orange-500", bg: "bg-orange-50 dark:bg-orange-500/10", border: "border-orange-200 dark:border-orange-500/20" },
    { id: "Video", label: t('videoTutorial') || "Video Darslik", icon: Video, color: "text-indigo-500", bg: "bg-indigo-50 dark:bg-indigo-500/10", border: "border-indigo-200 dark:border-indigo-500/20" },
    { id: "Archive", label: t('archiveZip') || "Arxiv (ZIP)", icon: FileArchive, color: "text-slate-500", bg: "bg-slate-50 dark:bg-slate-500/10", border: "border-slate-200 dark:border-slate-500/20" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFieldErrors({});

    try {
      const res = await createMaterial({ title, description, format, driveUrl });
      if (res.error) {
        if ("fieldErrors" in res && res.fieldErrors) {
          const normalizedErrors: Record<string, string[]> = {};
          for (const [k, v] of Object.entries(res.fieldErrors)) {
            if (Array.isArray(v)) normalizedErrors[k] = v;
          }
          setFieldErrors(normalizedErrors);
          toast.error(t('fillFieldsCorrectly') || "Iltimos, maydonlarni to'g'ri to'ldiring");
        } else {
          toast.error(res.error);
        }
      } else {
        toast.success(t('materialCreated') || "Material yaratildi! Admin tasdiqlashini kuting.");
        router.push("/dashboard/my-materials");
      }
    } catch (error) {
      toast.error(t('errorOccurred') || "Xatolik yuz berdi. Qaytadan urinib ko'ring.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {t('addMaterialTitle') || "Yangi material qo'shish"}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {t('addMaterialDesc') || "O'zingiz yaratgan uslubiy qo'llanma va materiallarni platformaga yuklang. Sizning materialingiz Admin tomonidan tasdiqlangandan so'ng, sizning katalogingizda paydo bo'ladi."}
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Inputs */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Title Input */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">{t('materialName') || "Material nomi *"}</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Type className="h-5 w-5 text-slate-400" />
              </div>
              <input 
                type="text" 
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 transition-all shadow-sm"
                placeholder={t('materialNamePlaceholder') || "Masalan: 1-mavzu Taqdimoti"}
              />
            </div>
            {fieldErrors.title && <p className="text-xs text-red-500 mt-1.5 ml-1">{fieldErrors.title[0]}</p>}
          </div>

          {/* Drive URL Input */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">{t('driveLink') || "Google Drive Havolasi *"}</label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors group-focus-within:text-blue-500">
                <LinkIcon className="h-5 w-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
              </div>
              <input 
                type="url" 
                required
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 transition-all shadow-sm"
                placeholder="https://drive.google.com/file/d/.../view"
              />
            </div>
            <p className="text-xs mt-2 ml-1 flex items-center gap-1.5 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 px-3 py-2 rounded-lg border border-blue-200 dark:border-blue-800/60 w-fit" dangerouslySetInnerHTML={{ __html: t('filePermissionHelp') || 'Faylga ruxsat "Hammaga ko\'rishga ruxsat berish" qilib sozlanganligiga ishonch hosil qiling.' }}>
            </p>
            {fieldErrors.driveUrl && <p className="text-xs text-red-500 mt-1.5 ml-1">{fieldErrors.driveUrl[0]}</p>}
          </div>

          {/* Description Textarea */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">{t('shortDescription') || "Qisqacha tavsif (ixtiyoriy)"}</label>
            <div className="relative">
              <div className="absolute top-3.5 left-4 pointer-events-none">
                <AlignLeft className="h-5 w-5 text-slate-400" />
              </div>
              <textarea 
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 transition-all shadow-sm resize-none"
                placeholder={t('descPlaceholder') || "Ushbu material haqida ma'lumot qoldiring..."}
              />
            </div>
          </div>
        </div>

        {/* Right Column: Format Selection */}
        <div className="lg:col-span-5 space-y-3">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 ml-1">{t('fileFormat') || "Fayl formati *"}</label>
          <div className="grid grid-cols-2 gap-3 h-[calc(100%-28px)]">
            {FORMAT_OPTIONS.map((opt, index) => {
              const isSelected = format === opt.id;
              const Icon = opt.icon;
              // Make the last item span 2 columns to center it nicely
              const isLast = index === FORMAT_OPTIONS.length - 1;
              return (
                <div 
                  key={opt.id}
                  onClick={() => setFormat(opt.id)}
                  className={`cursor-pointer flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border-2 transition-all duration-200 ${isLast ? "col-span-2" : ""} ${
                    isSelected 
                      ? `${opt.border} bg-white dark:bg-slate-800 shadow-md scale-[1.02]` 
                      : `border-transparent ${opt.bg} hover:bg-slate-100 dark:hover:bg-slate-800/80 opacity-70 hover:opacity-100`
                  }`}
                >
                  <Icon className={`w-8 h-8 ${isSelected ? opt.color : "text-slate-500 dark:text-slate-400"}`} />
                  <span className={`text-sm font-semibold text-center ${isSelected ? "text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-400"}`}>
                    {opt.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        
      </div>

      <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-6 py-2.5 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm"
        >
          {t('cancel') || "Bekor qilish"}
        </button>
        <button
          type="submit"
          disabled={isSubmitting || !title.trim() || !driveUrl.trim()}
          className="px-8 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[160px] transition-all shadow-sm shadow-blue-500/30"
        >
          {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : (t('submit') || "Yuborish")}
        </button>
      </div>
    </form>
      </div>
    </>
  );
}
