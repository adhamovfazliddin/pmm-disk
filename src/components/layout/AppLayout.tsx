"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, LogOut, LayoutDashboard, Users, FileText, Sun, Moon, Settings, Building, BookOpen, Library, Link2, Package, DoorOpen } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { useLanguage } from "@/lib/i18n";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import MobileBottomNav from "./MobileBottomNav";

export default function AppLayout({ children, role, email, name, department, pendingCount = 0 }: { children: ReactNode, role: string, email?: string, name?: string, department?: string, pendingCount?: number }) {
  const { t, language, setLanguage } = useLanguage();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const adminLinks = [
    { href: "/admin", icon: LayoutDashboard, label: t('dashboard') },
    { href: "/admin/teachers", icon: Users, label: t('teachers') },
    { href: "/admin/departments", icon: Building, label: t('departments') },
    { href: "/admin/materials", icon: FileText, label: t('materials') },
    { href: "/admin/materials/pending", icon: FileText, label: t('pendingMaterialsTitle') || "Kutilayotganlar", badge: pendingCount },
    { href: "/admin/resources", icon: BookOpen, label: t('resources') },
    { href: "/admin/library", icon: Library, label: t('library') },
    { href: "/admin/inventory", icon: Package, label: t('inventory') },
    { href: "/admin/contact", icon: Users, label: t('contact') },
    { href: "/admin/settings", icon: Settings, label: t('settings') },
  ];

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  return (
    <div className="flex h-screen bg-transparent transition-colors print:block print:h-auto">
      {/* Sidebar (Desktop) */}
      {/* Mobile Overlay */}
        {isMobileMenuOpen && (
          <div 
            className="fixed inset-0 z-[60] bg-black/50 md:hidden backdrop-blur-sm animate-in fade-in print:hidden" 
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}
        
        <aside className={`fixed inset-y-0 left-0 z-[70] md:z-auto w-64 bg-gray-100 dark:bg-[#0D131F] border-r border-gray-200 shadow-2xl md:shadow-sm dark:border-slate-800/80 flex flex-col transition-transform duration-200 will-change-transform md:relative md:translate-x-0 print:hidden ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-3.5 border-b border-dashed border-gray-300 dark:border-gray-700 flex items-center gap-3 shrink-0">
          <Image src="/logo.png" alt="ARCPE Logo" width={36} height={36} className="rounded-md object-contain shrink-0" />
          <span className="font-bold text-gray-800 dark:text-gray-100 text-[13px] leading-snug">{t('title')}</span>
        </div>
        <nav className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2.5 space-y-0.5">
          {role === "SUPERADMIN" && adminLinks.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link onClick={() => setIsMobileMenuOpen(false)}
                key={item.href}
                href={item.href} 
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13.5px] leading-snug transition-all ${
                  isActive 
                    ? 'bg-blue-50 text-blue-600 font-semibold dark:bg-blue-900/30 dark:text-blue-400' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <item.icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm shrink-0 ml-2">
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
          {(role === "TEACHER" || role === "DEPARTMENT") && (
            <>
              <Link onClick={() => setIsMobileMenuOpen(false)}
                href="/dashboard" 
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  pathname === '/dashboard'
                    ? 'bg-blue-50 text-blue-600 font-semibold dark:bg-blue-900/30 dark:text-blue-400' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <LayoutDashboard className={`w-5 h-5 ${pathname === '/dashboard' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`} />
                {t('catalog')}
              </Link>
              <Link onClick={() => setIsMobileMenuOpen(false)}
                href="/dashboard/materials/new" 
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  pathname === '/dashboard/materials/new'
                    ? 'bg-blue-50 text-blue-600 font-semibold dark:bg-blue-900/30 dark:text-blue-400' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <FileText className={`w-5 h-5 ${pathname === '/dashboard/materials/new' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`} />
                {t('addMaterialTitle') || "Material qo'shish"}
              </Link>
              <Link onClick={() => setIsMobileMenuOpen(false)}
                href="/dashboard/my-materials" 
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  pathname === '/dashboard/my-materials'
                    ? 'bg-blue-50 text-blue-600 font-semibold dark:bg-blue-900/30 dark:text-blue-400' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Library className={`w-5 h-5 ${pathname === '/dashboard/my-materials' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`} />
                {t('myMaterialsTitle') || "Mening materiallarim"}
              </Link>
              <Link onClick={() => setIsMobileMenuOpen(false)}
                href="/dashboard/my-resources" 
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  pathname === '/dashboard/my-resources'
                    ? 'bg-blue-50 text-blue-600 font-semibold dark:bg-blue-900/30 dark:text-blue-400' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Link2 className={`w-5 h-5 ${pathname === '/dashboard/my-resources' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`} />
                {t('myResourcesTitle') || "Mening Resurslarim"}
              </Link>
              {role === "DEPARTMENT" && (
                <>
                  <Link onClick={() => setIsMobileMenuOpen(false)}
                    href="/dashboard/my-teachers"
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                      pathname === '/dashboard/my-teachers'
                        ? 'bg-blue-50 text-blue-600 font-semibold dark:bg-blue-900/30 dark:text-blue-400'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Users className={`w-5 h-5 ${pathname === '/dashboard/my-teachers' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`} />
                    {t('myTeachersTitle') || "Mening o'qituvchilarim"}
                  </Link>
                  <Link onClick={() => setIsMobileMenuOpen(false)}
                    href="/dashboard/rooms"
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                      pathname === '/dashboard/rooms'
                        ? 'bg-blue-50 text-blue-600 font-semibold dark:bg-blue-900/30 dark:text-blue-400'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <DoorOpen className={`w-5 h-5 ${pathname === '/dashboard/rooms' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`} />
                    {t('departmentRoomsTitle') || "Kafedra xonalari"}
                  </Link>
                </>
              )}
            </>
          )}

          {(role === "TEACHER" || role === "DEPARTMENT") && (
            <Link onClick={() => setIsMobileMenuOpen(false)}
              href="/dashboard/contact" 
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                pathname === '/dashboard/contact'
                  ? 'bg-blue-50 text-blue-600 font-semibold dark:bg-blue-900/30 dark:text-blue-400' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Users className={`w-5 h-5 ${pathname === '/dashboard/contact' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`} />
              {t('contactTitle')}
            </Link>
          )}
        </nav>
        
        {/* Toggles & Logout */}
        <div className="p-3 border-t border-dashed border-gray-300 dark:border-gray-700 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between bg-white dark:bg-gray-800/80 p-1 rounded-full border border-gray-200/50 dark:border-gray-700/50 shadow-sm">
            <div className="flex items-center gap-1">
              <button 
                onClick={() => setLanguage("UZ")} 
                className={`px-3 py-1 text-xs font-semibold rounded-full transition-all duration-300 ${language === 'UZ' ? 'bg-white dark:bg-gray-600 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
              >
                UZ
              </button>
              <button 
                onClick={() => setLanguage("RU")} 
                className={`px-3 py-1 text-xs font-semibold rounded-full transition-all duration-300 ${language === 'RU' ? 'bg-white dark:bg-gray-600 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
              >
                RU
              </button>
            </div>
            
            {mounted ? (
              <button
                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                className="p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 transition-colors mr-1"
                title={t('toggleTheme')}
                aria-label={t('toggleTheme')}
              >
                {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            ) : (
              <div className="w-7 h-7 mr-1"></div>
            )}
          </div>

          <div className="flex items-center gap-2.5 bg-white dark:bg-gray-800/50 p-2 rounded-2xl border border-gray-100 dark:border-gray-700/50 shadow-sm hover:shadow-md transition-shadow">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0 shadow-md ${
              role === 'SUPERADMIN' 
                ? 'bg-gradient-to-tr from-amber-500 to-indigo-600 shadow-amber-500/20 text-white font-bold' 
                : 'bg-gradient-to-tr from-blue-600 to-indigo-600 shadow-blue-500/20 text-white font-semibold'
            }`}>
              {name ? name.charAt(0).toUpperCase() : email ? email.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="flex-1 min-w-0 overflow-hidden flex flex-col justify-center">
              <p className="text-[13px] font-semibold text-gray-900 dark:text-gray-100 truncate leading-tight" title={name || email || ""}>
                {name || email || "Foydalanuvchi"}
              </p>
              <p
                className={`text-[11px] font-medium truncate mt-0.5 leading-tight ${role === 'SUPERADMIN' ? 'text-amber-600 dark:text-amber-400' : 'text-blue-600 dark:text-blue-400'}`}
                title={
                  role === 'SUPERADMIN'
                    ? t('roleSuperAdmin')
                    : role === 'DEPARTMENT'
                      ? t('roleDepartmentHead')
                      : (department || t('roleTeacher'))
                }
              >
                {role === 'SUPERADMIN'
                  ? t('roleSuperAdmin')
                  : role === 'DEPARTMENT'
                    ? t('roleDepartmentHead')
                    : (department || t('roleTeacher'))
                }
              </p>
            </div>
            <form action={logout}>
              <button className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-all cursor-pointer shrink-0" title={t('logout')}>
                <LogOut className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden print:block print:overflow-visible">
        {/* Mobile Header */}
        <header className="bg-white dark:bg-[#0D131F] border-b border-slate-200/80 dark:border-slate-800/80 shadow-sm p-4 flex justify-between items-center md:hidden transition-colors z-20 print:hidden">
           <div className="flex items-center gap-2">
             <button 
               onClick={() => setIsMobileMenuOpen(true)}
               className="p-1 -ml-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
               aria-label={t('openMenu')}
             >
               <Menu className="w-6 h-6" />
             </button>
             <Image src="/logo.png" alt="Logo" width={32} height={32} className="rounded-md object-contain" />
             <span className="font-bold text-gray-800 dark:text-gray-100">ARCPE</span>
           </div>
           
           <div className="flex items-center gap-3">
             <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800/80 p-1 rounded-full border border-gray-200/50 dark:border-gray-700/50 shadow-sm">
                <button 
                  onClick={() => setLanguage("UZ")} 
                  className={`px-2 py-1 text-xs font-semibold rounded-full transition-all duration-300 ${language === 'UZ' ? 'bg-white dark:bg-gray-600 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                >
                  UZ
                </button>
                <button 
                  onClick={() => setLanguage("RU")} 
                  className={`px-2 py-1 text-xs font-semibold rounded-full transition-all duration-300 ${language === 'RU' ? 'bg-white dark:bg-gray-600 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                >
                  RU
                </button>
                
                {mounted ? (
                  <button
                    onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                    className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 transition-colors mx-0.5"
                    title={t('toggleTheme')}
                    aria-label={t('toggleTheme')}
                  >
                    {resolvedTheme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  </button>
                ) : (
                  <div className="w-[22px] h-[22px] mx-0.5"></div>
                )}
             </div>

             <div className="flex items-center gap-2 pl-2 border-l border-gray-200 dark:border-gray-700">
               <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shadow-sm ${
                  role === 'SUPERADMIN' 
                    ? 'bg-gradient-to-tr from-amber-500 to-indigo-600 text-white font-bold' 
                    : 'bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-semibold'
               }`}>
                 {name ? name.charAt(0).toUpperCase() : email ? email.charAt(0).toUpperCase() : 'U'}
               </div>
               <form action={logout}>
                 <button className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-all cursor-pointer" title={t('logout')}>
                   <LogOut className="w-4 h-4" />
                 </button>
               </form>
             </div>
           </div>
        </header>
        <div className="flex-1 overflow-auto p-4 md:p-8 pb-20 md:pb-8 bg-transparent transition-colors print:overflow-visible print:p-0">
          {children}
        </div>
        
        <div className="print:hidden">
          <MobileBottomNav role={role} pendingCount={pendingCount} />
        </div>
      </main>
    </div>
  );
}
