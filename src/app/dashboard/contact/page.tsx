"use client";

import { useState, useEffect } from "react";
import { useLanguage } from "@/lib/i18n";
import { getSuperAdminContact, SupportContact } from "@/app/actions/contact";
import { Phone, Send, Loader2, Building, ShieldCheck, User } from "lucide-react";

export default function DashboardContactPage() {
  const { t } = useLanguage();
  const [contacts, setContacts] = useState<SupportContact[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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
      } catch (error) {
        console.error("Failed to load contact info:", error);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-80px)] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-8">
      {/* Gradient Header Banner matching Department pages */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl p-6 md:p-8 text-white shadow-lg shadow-blue-500/20">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
            <Phone className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              {t('contactTitle')}
            </h1>
            <p className="text-blue-100 text-sm mt-1">
              {t('contactDesc')}
            </p>
          </div>
        </div>
      </div>

      {/* System Admin Contact Cards */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-4">
          {t('systemAdminsTitle')}
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {contacts.map((contact, idx) => (
            <div key={`contact-${idx}`} className="bg-white dark:bg-[#0D131F] rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 h-16"></div>
              <div className="px-5 sm:px-6 pb-6 flex-1 flex flex-col">
                <div className="-mt-8 mb-4 flex justify-between items-end">
                  <div className="w-16 h-16 bg-white dark:bg-slate-900 rounded-2xl p-1.5 shadow-lg border border-slate-100 dark:border-slate-800">
                    <div className="w-full h-full bg-blue-50 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                      <User className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                    </div>
                  </div>
                </div>

                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
                  {contact.name || t('systemAdminSingle')}
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
                  {t('systemAdminRoleDesc')}
                </p>

                <div className="flex flex-col gap-3 mt-auto">
                  {contact.phone ? (
                    <a
                      href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                      className="flex items-center p-3.5 sm:p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-200 dark:hover:border-blue-800 transition-all group"
                    >
                      <div className="w-10 h-10 rounded-full flex-shrink-0 bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 mr-3 sm:mr-4 group-hover:scale-110 transition-transform">
                        <Phone className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-tight mb-0.5">{t('phoneNumber')}</p>
                        <p className="font-medium text-slate-900 dark:text-white break-words">{contact.phone}</p>
                      </div>
                    </a>
                  ) : (
                    <div className="flex items-center p-3.5 sm:p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 opacity-70">
                      <div className="w-10 h-10 rounded-full flex-shrink-0 bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 mr-3 sm:mr-4">
                        <Phone className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-tight mb-0.5">{t('phoneNumber')}</p>
                        <p className="text-sm font-medium text-slate-500">{t('notEntered')}</p>
                      </div>
                    </div>
                  )}

                  {contact.telegram ? (
                    <a
                      href={`https://t.me/${contact.telegram.replace(/^@/, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center p-3.5 sm:p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 hover:bg-sky-50 dark:hover:bg-sky-900/20 hover:border-sky-200 dark:hover:border-sky-800 transition-all group"
                    >
                      <div className="w-10 h-10 rounded-full flex-shrink-0 bg-sky-100 dark:bg-sky-900/50 flex items-center justify-center text-sky-600 dark:text-sky-400 mr-3 sm:mr-4 group-hover:scale-110 transition-transform">
                        <Send className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-tight mb-0.5">{t('writeTelegram')}</p>
                        <p className="font-medium text-slate-900 dark:text-white break-all sm:truncate">@{contact.telegram.replace(/^@/, '')}</p>
                      </div>
                    </a>
                  ) : (
                    <div className="flex items-center p-3.5 sm:p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 opacity-70">
                      <div className="w-10 h-10 rounded-full flex-shrink-0 bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400 mr-3 sm:mr-4">
                        <Send className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider leading-tight mb-0.5">{t('writeTelegram')}</p>
                        <p className="text-sm font-medium text-slate-500">{t('notEntered')}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {contacts.length === 0 && (
          <div className="bg-white dark:bg-[#0D131F] rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center flex flex-col items-center justify-center h-64 mt-4">
            <ShieldCheck className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">{t('noContactInfoTitle')}</h3>
            <p className="text-slate-500 dark:text-slate-400 max-w-sm text-sm">{t('noContactInfoDesc')}</p>
          </div>
        )}
      </div>

      {/* When to Contact Info Box */}
      <div className="bg-blue-50/50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-900/30 p-5 md:p-6">
        <div className="flex items-center gap-3 mb-4">
          <Building className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0" />
          <h2 className="text-xl font-bold text-blue-900 dark:text-blue-100">
            {t('whenToContactTitle')}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
          <div className="flex gap-3">
            <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0"></div>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {t('contactReason1')}
            </p>
          </div>
          <div className="flex gap-3">
            <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0"></div>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {t('contactReason2')}
            </p>
          </div>
          <div className="flex gap-3">
            <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0"></div>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {t('contactReason3')}
            </p>
          </div>
          <div className="flex gap-3">
            <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0"></div>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {t('contactReason4')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
