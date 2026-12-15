"use client";

import { useState, useMemo, useEffect } from "react";
import { Plus, X, Trash2, ExternalLink, Image as ImageIcon, Book, User, Tag, Link as LinkIcon, Save, Edit3, Calendar, FileText, AlignLeft, Search } from "lucide-react";
import { toast } from "sonner";
import { addLibraryBook, deleteLibraryBook, updateLibraryBook } from "@/app/actions/library";
import { useLanguage } from "@/lib/i18n";

interface LibraryBook {
  id: string;
  title: string;
  author: string | null;
  coverImage: string | null;
  driveUrl: string;
  category: string | null;
  publicationYear?: number | null;
  pageCount?: number | null;
  annotation?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export default function LibraryClient({ initialBooks }: { initialBooks: LibraryBook[] }) {
  const [books, setBooks] = useState<LibraryBook[]>(initialBooks);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const { t } = useLanguage();

  useEffect(() => {
    if (!isModalOpen && !deleteConfirmId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (deleteConfirmId) setDeleteConfirmId(null);
        else if (isModalOpen) handleCloseModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen, deleteConfirmId]);

  const categoryStats = useMemo(() => {
    const counts = new Map<string, number>();
    books.forEach((book) => {
      const cat = book.category?.trim();
      if (cat) {
        counts.set(cat, (counts.get(cat) || 0) + 1);
      }
    });
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return books.filter((book) => {
      const matchesCategory =
        selectedCategory === "ALL" || (book.category?.trim() || "") === selectedCategory;
      const matchesSearch =
        !q ||
        book.title.toLowerCase().includes(q) ||
        (book.author || "").toLowerCase().includes(q) ||
        (book.annotation || "").toLowerCase().includes(q) ||
        (book.category || "").toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [books, searchTerm, selectedCategory]);

  const [formData, setFormData] = useState({
    title: "",
    author: "",
    category: "",
    coverImage: "",
    driveUrl: "",
    publicationYear: "",
    pageCount: "",
    annotation: ""
  });

  const handleOpenModal = () => {
    setEditingId(null);
    setFormData({ title: "", author: "", category: "", coverImage: "", driveUrl: "", publicationYear: "", pageCount: "", annotation: "" });
    setIsModalOpen(true);
  };
  
  const handleEditClick = (book: LibraryBook) => {
    setEditingId(book.id);
    setFormData({
      title: book.title,
      author: book.author || "",
      category: book.category || "",
      coverImage: book.coverImage || "",
      driveUrl: book.driveUrl,
      publicationYear: book.publicationYear ? String(book.publicationYear) : "",
      pageCount: book.pageCount ? String(book.pageCount) : "",
      annotation: book.annotation || ""
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData({ title: "", author: "", category: "", coverImage: "", driveUrl: "", publicationYear: "", pageCount: "", annotation: "" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.driveUrl) {
      toast.error(t('bookTitleDriveRequired'));
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        const res = await updateLibraryBook(editingId, formData);
        if (res.success) {
          setBooks(books.map(b => b.id === editingId ? res.book : b));
          toast.success(t('bookSavedSuccess'));
          handleCloseModal();
        } else {
          toast.error(t('bookEditError'));
        }
      } else {
        const res = await addLibraryBook(formData);
        if (res.success) {
          setBooks([res.book, ...books]);
          toast.success(t('bookSavedSuccess'));
          handleCloseModal();
        } else {
          toast.error(t('bookAddError'));
        }
      }
    } catch (error) {
      toast.error(t('systemError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = (id: string) => {
    setDeleteConfirmId(id);
  };

  const handleDelete = async () => {
    if (!deleteConfirmId) return;
    
    setIsSubmitting(true);
    try {
      const res = await deleteLibraryBook(deleteConfirmId);
      if (res.success) {
        setBooks(books.filter(b => b.id !== deleteConfirmId));
        toast.success(t('deleted'));
        setDeleteConfirmId(null);
      } else {
        toast.error(t('errorOccurred'));
      }
    } catch (error) {
      toast.error(t('systemError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasActiveFilters = searchTerm.trim().length > 0 || selectedCategory !== "ALL";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white transition-colors">{t('libraryTitle')}</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{t('libraryDesc')}</p>
        </div>
        <button
          onClick={handleOpenModal}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-all shadow-sm shadow-blue-500/20 shrink-0"
        >
          <Plus className="w-4 h-4" /> {t('addBookBtn')}
        </button>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="bg-white/90 dark:bg-[#111827]/90 backdrop-blur-md p-4 rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800/80 space-y-3 transition-colors">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('searchBooksPlaceholder')}
              className="w-full pl-10 pr-9 py-2.5 bg-slate-50/70 dark:bg-[#1E293B]/60 border border-slate-200 dark:border-slate-700/60 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label={t('clearAction')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setSelectedCategory("ALL");
              }}
              className="px-3.5 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              {t('clearFilters')}
            </button>
          )}
        </div>

        {/* Dynamic Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("ALL")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
              selectedCategory === "ALL"
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/60 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            {t('all')} ({books.length})
          </button>
          {categoryStats.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                selectedCategory === cat
                  ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                  : "bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/60 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {cat} ({count})
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredBooks.length === 0 ? (
          <div className="col-span-full py-12 px-4 flex flex-col items-center justify-center text-center bg-white/50 dark:bg-[#111827]/50 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
            <Book className="w-12 h-12 text-slate-400 mb-3" />
            <h3 className="text-lg font-medium text-slate-900 dark:text-white">{t('noBooksFound')}</h3>
            <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm max-w-md">
              {books.length === 0 ? t('noBooksHint') : t('noBooksSearchHint')}
            </p>
            {hasActiveFilters && books.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCategory("ALL");
                }}
                className="mt-4 px-4 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 rounded-xl transition-colors"
              >
                {t('clearFilters')}
              </button>
            )}
          </div>
        ) : (
          filteredBooks.map(book => (
            <div key={book.id} className="bg-white dark:bg-[#111827]/90 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col group">
              <div className="aspect-[3/4] relative bg-slate-100 dark:bg-slate-800/50 flex items-center justify-center overflow-hidden">
                {book.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <ImageIcon className="w-12 h-12 text-slate-400" />
                )}
                <div className="absolute top-2 right-2 flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <a href={book.driveUrl} target="_blank" rel="noopener noreferrer" title={t('preview')} aria-label={t('preview')} className="p-2 bg-white/90 dark:bg-slate-800/90 hover:text-blue-600 rounded-lg shadow-sm backdrop-blur-sm transition-colors text-slate-700 dark:text-slate-300">
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button onClick={() => handleEditClick(book)} title={t('edit')} aria-label={t('edit')} className="p-2 bg-white/90 dark:bg-slate-800/90 hover:text-blue-600 rounded-lg shadow-sm backdrop-blur-sm transition-colors text-slate-700 dark:text-slate-300">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button onClick={() => confirmDelete(book.id)} title={t('delete')} aria-label={t('delete')} className="p-2 bg-white/90 dark:bg-slate-800/90 hover:text-red-600 rounded-lg shadow-sm backdrop-blur-sm transition-colors text-slate-700 dark:text-slate-300">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-4 flex flex-col flex-1">
                <h3 className="font-bold text-gray-900 dark:text-white line-clamp-2">{book.title}</h3>
                {book.author && <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-1">{book.author}</p>}
                {book.category && (
                  <div className="mt-auto pt-3 flex flex-wrap gap-1">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-200 dark:border-blue-800/50">
                      {book.category}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseModal();
          }}
        >
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl w-full max-w-3xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{editingId ? t('editBookModalTitle') : t('addBookModalTitle')}</h3>
              <button onClick={handleCloseModal} aria-label={t('close')} title={t('close')} className="p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">{t('titleField')} *</label>
                <div className="relative">
                  <Book className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    required
                    type="text" 
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    className="w-full pl-10 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-900 dark:text-white text-sm"
                    placeholder={t('bookTitlePlaceholder')}
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">{t('bookAuthorLabel')}</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="text" 
                    value={formData.author}
                    onChange={(e) => setFormData({...formData, author: e.target.value})}
                    className="w-full pl-10 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-900 dark:text-white text-sm"
                    placeholder={t('bookAuthorPlaceholder')}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">{t('deviceCategory')}</label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="text" 
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                    className="w-full pl-10 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-900 dark:text-white text-sm"
                    placeholder={t('bookCategoryPlaceholder')}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">{t('publicationYearLabel')}</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="number" 
                    value={formData.publicationYear}
                    onChange={(e) => setFormData({...formData, publicationYear: e.target.value})}
                    className="w-full pl-10 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-900 dark:text-white text-sm"
                    placeholder={t('publicationYearPlaceholder')}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">{t('pageCountLabel')}</label>
                <div className="relative">
                  <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="number" 
                    value={formData.pageCount}
                    onChange={(e) => setFormData({...formData, pageCount: e.target.value})}
                    className="w-full pl-10 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-900 dark:text-white text-sm"
                    placeholder={t('pageCountPlaceholder')}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">{t('coverImageUrlLabel')}</label>
                <div className="relative">
                  <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="url" 
                    value={formData.coverImage}
                    onChange={(e) => setFormData({...formData, coverImage: e.target.value})}
                    className="w-full pl-10 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-900 dark:text-white text-sm"
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">{t('driveUrlLabelRequired')}</label>
                <div className="relative">
                  <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    required
                    type="url" 
                    value={formData.driveUrl}
                    onChange={(e) => setFormData({...formData, driveUrl: e.target.value})}
                    className="w-full pl-10 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-900 dark:text-white text-sm"
                    placeholder="https://drive.google.com/..."
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1.5">{t('annotationLabel')}</label>
                <div className="relative">
                  <AlignLeft className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                  <textarea 
                    value={formData.annotation}
                    onChange={(e) => setFormData({...formData, annotation: e.target.value})}
                    className="w-full pl-10 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-slate-900 dark:text-white text-sm min-h-[100px] resize-y"
                    placeholder={t('annotationPlaceholder')}
                  />
                </div>
              </div>

              <div className="md:col-span-2 pt-4 flex justify-end gap-3 border-t border-gray-100 dark:border-gray-800/50 mt-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-5 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 text-sm font-medium bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl transition-all disabled:opacity-70 flex items-center gap-2 shadow-sm shadow-blue-500/20 hover:shadow-blue-500/30"
                >
                  <Save className="w-4 h-4" />
                  {isSubmitting ? t('savingText') : t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) setDeleteConfirmId(null);
          }}
        >
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl w-full max-w-sm overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200 p-6 text-center">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{t('confirmDeleteBookTitle')}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              {t('confirmDeleteBookMessage')}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                disabled={isSubmitting}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-all disabled:opacity-70 flex-1"
              >
                {t('cancel')}
              </button>
              <button
                onClick={handleDelete}
                disabled={isSubmitting}
                className="px-4 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 active:bg-red-800 rounded-xl transition-all disabled:opacity-70 flex items-center justify-center gap-2 flex-1 shadow-sm shadow-red-500/20"
              >
                {isSubmitting ? t('deletingText') : t('delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
