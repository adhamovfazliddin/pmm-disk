"use client";

import { useState, useEffect } from "react";
import { useLanguage } from "@/lib/i18n";
import { getSuperAdminContact, updateAdminContact } from "@/app/actions/contact";
import { toast } from "sonner";
import { Phone, Send, Save, Loader2, Plus, Trash2, User } from "lucide-react";

interface SupportContact {
  name: string;
  phone: string;
  telegram: string;
}

export default function AdminContactPage() {
  const { t } = useLanguage();
  const [contacts, setContacts] = useState<SupportContact[]>([{ name: "", phone: "", telegram: "" }]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await getSuperAdminContact();
        if (data) {
          if (data.supportContacts && Array.isArray(data.supportContacts) && data.supportContacts.length > 0) {
            setContacts(data.supportContacts as unknown as SupportContact[]);
          } else if (data.phone || data.telegram) {
            setContacts([{ name: "", phone: data.phone || "", telegram: data.telegram || "" }]);
          }
        }
      } catch (err) {
        console.error("Failed to load contact settings:", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const filteredContacts = contacts.filter(
        (c) => c.name.trim() !== "" || c.phone.trim() !== "" || c.telegram.trim() !== ""
      );

      const result = await updateAdminContact({
        supportContacts: filteredContacts.length > 0 ? filteredContacts : [],
      });

      if (result.success) {
        toast.success(t("contactSavedInfo"));
        if (filteredContacts.length === 0) {
          setContacts([{ name: "", phone: "", telegram: "" }]);
        } else {
          setContacts(filteredContacts);
        }
      } else {
        toast.error(result.error || t("errorOccurred"));
      }
    } catch {
      toast.error(t("errorOccurred"));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-120px)] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Sarlavha va boshqaruv tugmalari */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white mb-1">
              {t("contact")}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t("contactAdminDesc")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setContacts([...contacts, { name: "", phone: "", telegram: "" }])}
              className="text-sm flex items-center gap-1.5 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 px-4 py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" /> {t("addNewAdminBtn")}
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="text-sm flex items-center justify-center gap-2 py-2.5 px-5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium shadow-sm transition-colors disabled:opacity-70 cursor-pointer"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {t("saveContactInfo")}
            </button>
          </div>
        </div>

        {/* Har bir ma'mur alohida karta bo'lib gorizontal (yonma-yon) joylashadi */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {contacts.map((contact, index) => (
            <div
              key={`contact-${index}`}
              className="bg-white dark:bg-[#0D131F] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col"
            >
              {/* Karta yuqori qismi */}
              <div className="px-6 py-4 bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 block">
                      {t("adminCardBadge", { index: String(index + 1) })}
                    </span>
                    <h2 className="text-sm font-bold text-slate-800 dark:text-white truncate">
                      {contact.name.trim() || t("newResponsibleFallback")}
                    </h2>
                  </div>
                </div>

                {contacts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setContacts(contacts.filter((_, i) => i !== index))}
                    className="p-2 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-xl transition-colors border border-red-100 dark:border-red-900/30 shrink-0 cursor-pointer"
                    title={t("delete")}
                    aria-label={t("delete")}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Karta maydonlari */}
              <div className="p-6 space-y-4 flex-1">
                {/* F.I.Sh */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {t("responsibleFullNameLabel")}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="text"
                      value={contact.name}
                      onChange={(e) => {
                        const newContacts = [...contacts];
                        newContacts[index] = { ...newContacts[index], name: e.target.value };
                        setContacts(newContacts);
                      }}
                      placeholder={t("responsibleNamePlaceholder")}
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#0D131F] focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                    />
                  </div>
                </div>

                {/* Telefon va Telegram — bir chiziqda tekis joylashadi */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  {/* Telefon */}
                  <div className="flex flex-col justify-end gap-1.5 h-full">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-snug">
                      {t("phoneNumber")}
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Phone className="h-4 w-4 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        value={contact.phone}
                        onChange={(e) => {
                          const newContacts = [...contacts];
                          newContacts[index] = { ...newContacts[index], phone: e.target.value };
                          setContacts(newContacts);
                        }}
                        placeholder={t("phoneNumberPlaceholder")}
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#0D131F] focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                      />
                    </div>
                  </div>

                  {/* Telegram */}
                  <div className="flex flex-col justify-end gap-1.5 h-full">
                    <label className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-snug">
                      {t("telegramUsername")}
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Send className="h-4 w-4 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        value={contact.telegram}
                        onChange={(e) => {
                          const newContacts = [...contacts];
                          newContacts[index] = { ...newContacts[index], telegram: e.target.value };
                          setContacts(newContacts);
                        }}
                        placeholder={t("telegramUsernamePlaceholder")}
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#0D131F] focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pastki Saqlash tugmasi faqat 3+ ma'mur bo'lganda ko'rsatiladi */}
        {contacts.length >= 3 && (
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto flex items-center justify-center gap-2 py-3 px-8 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium shadow-sm transition-colors disabled:opacity-70 cursor-pointer"
            >
              {isSaving ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              {t("saveContactInfo")}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
