import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ADMIN_EMAIL } from '../firebase';
import {
  createCourse,
  deleteCourse,
  importDefaultCourses,
  reorderCourses,
  subscribeAllCoursesAdmin,
  toggleCoursePublished,
  updateCourse,
} from '../services/courses';
import { subscribeAllRegistrationsAdmin } from '../services/registrations';
import { subscribeAllVideosAdmin } from '../services/videos';
import { Course, CourseFormInput } from '../types/course';
import { Registration } from '../types/registration';
import { VideoItem } from '../types/video';
import { AdminCourseEditor } from './AdminCourseEditor';
import { AdminRegistrationsPanel } from './AdminRegistrationsPanel';
import { AdminVideosPanel } from './AdminVideosPanel';
import { CourseImage } from './CourseImage';

interface AdminViewProps {
  onViewCourses: () => void;
  onViewVideos: () => void;
}

type StatusFilter = 'all' | 'published' | 'draft';

export function AdminView({ onViewCourses, onViewVideos }: AdminViewProps) {
  const { user, authReady, isAdmin, authError, authBusy, signInAsAdmin, logout, clearAuthError } =
    useAuth();

  const [adminSection, setAdminSection] = useState<'courses' | 'videos' | 'registrations'>(
    'courses',
  );

  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [videosError, setVideosError] = useState<string | null>(null);
  const [videoEditorOpen, setVideoEditorOpen] = useState(false);

  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loadingRegistrations, setLoadingRegistrations] = useState(true);
  const [registrationsError, setRegistrationsError] = useState<string | null>(null);

  const [filter, setFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editorMode, setEditorMode] = useState<'closed' | 'create' | 'edit'>('closed');
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyCourseId, setBusyCourseId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setCourses([]);
      setLoadingCourses(false);
      setVideos([]);
      setLoadingVideos(false);
      setRegistrations([]);
      setLoadingRegistrations(false);
      return;
    }

    setLoadingCourses(true);
    setLoadError(null);
    const unsubCourses = subscribeAllCoursesAdmin(
      (data) => {
        setCourses(data);
        setLoadingCourses(false);
      },
      () => {
        setLoadError('Kunne ikke hente kurser fra databasen. Tjek din forbindelse og prøv igen.');
        setLoadingCourses(false);
      },
    );

    setLoadingVideos(true);
    setVideosError(null);
    const unsubVideos = subscribeAllVideosAdmin(
      (data) => {
        setVideos(data);
        setLoadingVideos(false);
      },
      () => {
        setVideosError(
          'Kunne ikke hente videoer fra databasen. Tjek din forbindelse og prøv igen.',
        );
        setLoadingVideos(false);
      },
    );

    setLoadingRegistrations(true);
    setRegistrationsError(null);
    const unsubRegistrations = subscribeAllRegistrationsAdmin(
      (data) => {
        setRegistrations(data);
        setLoadingRegistrations(false);
      },
      () => {
        setRegistrationsError(
          'Kunne ikke hente tilmeldinger fra databasen. Tjek din forbindelse og prøv igen.',
        );
        setLoadingRegistrations(false);
      },
    );

    return () => {
      unsubCourses();
      unsubVideos();
      unsubRegistrations();
    };
  }, [authReady, isAdmin]);

  const newRegistrationsCount = useMemo(
    () => registrations.filter((r) => r.status === 'new').length,
    [registrations],
  );

  const counts = useMemo(() => {
    const published = courses.filter((c) => c.isPublished).length;
    return {
      total: courses.length,
      published,
      drafts: courses.length - published,
    };
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((course) => {
      if (filter === 'published' && !course.isPublished) return false;
      if (filter === 'draft' && course.isPublished) return false;
      if (!q) return true;
      return (
        course.title.toLowerCase().includes(q) ||
        course.level.toLowerCase().includes(q) ||
        course.location.toLowerCase().includes(q) ||
        course.dateTime.toLowerCase().includes(q)
      );
    });
  }, [courses, filter, searchQuery]);

  const canReorder = filter === 'all' && searchQuery.trim() === '';

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
  };

  const handleSaveCourse = async (input: CourseFormInput) => {
    if (!user) return;
    setSaving(true);
    try {
      if (editorMode === 'edit' && editingCourse) {
        await updateCourse(editingCourse.id, input);
        showToast('success', `Kurset "${input.title}" blev opdateret.`);
      } else {
        const maxOrder = courses.reduce((max, c) => Math.max(max, c.sortOrder), -1);
        await createCourse({ ...input, sortOrder: maxOrder + 1 }, user.uid);
        showToast('success', `Kurset "${input.title}" blev oprettet.`);
      }
      setEditorMode('closed');
      setEditingCourse(null);
    } catch {
      throw new Error('Kunne ikke gemme kurset i databasen. Kontroller felterne og prøv igen.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (course: Course) => {
    setBusyCourseId(course.id);
    try {
      await toggleCoursePublished(course.id, !course.isPublished);
      showToast(
        'success',
        !course.isPublished
          ? `"${course.title}" er nu publiceret på Kurser.`
          : `"${course.title}" er nu skjult som kladde.`,
      );
    } catch {
      showToast('error', 'Kunne ikke ændre synlighed. Prøv igen.');
    } finally {
      setBusyCourseId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= courses.length) return;
    const movingId = courses[index].id;
    setBusyCourseId(movingId);
    try {
      await reorderCourses(courses, index, targetIndex);
      showToast('success', 'Rækkefølgen er opdateret.');
    } catch {
      showToast('error', 'Kunne ikke opdatere rækkefølgen. Prøv igen.');
    } finally {
      setBusyCourseId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setBusyCourseId(target.id);
    try {
      await deleteCourse(target.id);
      setDeleteTarget(null);
      showToast('success', `Kurset "${target.title}" blev slettet.`);
    } catch {
      showToast('error', 'Kunne ikke slette kurset. Prøv igen.');
    } finally {
      setBusyCourseId(null);
    }
  };

  const handleImportDefaults = async () => {
    if (!user) return;
    setImporting(true);
    try {
      await importDefaultCourses(user.uid);
      showToast('success', 'De 2 nuværende Vivforto-kurser er nu importeret.');
    } catch {
      showToast('error', 'Kunne ikke importere kurserne. Prøv igen.');
    } finally {
      setImporting(false);
    }
  };

  // Loading auth state
  if (!authReady) {
    return (
      <section className="py-20 bg-slate-50/60 flex-grow">
        <div className="max-w-md mx-auto px-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 animate-pulse space-y-4">
            <div className="h-5 w-32 bg-slate-200 rounded" />
            <div className="h-8 w-56 bg-slate-200 rounded" />
            <div className="h-4 w-full bg-slate-100 rounded" />
            <div className="h-11 w-full bg-slate-200 rounded-lg mt-6" />
          </div>
        </div>
      </section>
    );
  }

  // Unauthenticated / Login Gate
  if (!isAdmin) {
    return (
      <section className="py-20 lg:py-28 bg-slate-50/60 flex-grow">
        <div className="max-w-md mx-auto px-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 md:p-10">
            <div className="w-11 h-11 rounded-xl bg-brand-light text-brand flex items-center justify-center mb-6">
              <Lock className="w-5 h-5" />
            </div>
            <p className="text-xs font-medium text-slate-500 mb-1">Vivforto Administration</p>
            <h1 className="text-2xl font-bold text-slate-900 mb-3">Admin-login</h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Log ind med din Google-konto for at oprette, redigere og slette kurser på siden.
              Adgangen er begrænset til{' '}
              <span className="font-medium text-slate-900">{ADMIN_EMAIL}</span>.
            </p>

            {authError && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
                <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                <div className="text-xs text-red-700 leading-relaxed flex-grow">{authError}</div>
                <button
                  type="button"
                  onClick={clearAuthError}
                  className="text-red-500 hover:text-red-700 cursor-pointer"
                  aria-label="Luk fejlbesked"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={signInAsAdmin}
              disabled={authBusy}
              className="w-full py-3 px-4 rounded-lg bg-brand hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.24-.93 2.29-1.98 3v2.48h3.2c1.88-1.73 2.96-4.28 2.96-7.28 0-.4-.04-.79-.27-1.18z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 22c2.7 0 4.96-.9 6.62-2.44l-3.2-2.48c-.89.6-2.03.96-3.42.96-2.63 0-4.86-1.77-5.65-4.16H3.22v2.56C4.87 19.72 8.26 22 12.17 22z"
                />
                <path
                  fill="currentColor"
                  d="M6.52 13.88a6.03 6.03 0 0 1 0-3.76V7.56H3.22a9.99 9.99 0 0 0 0 8.88l3.3-2.56z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 5.96c1.47 0 2.79.5 3.83 1.5l2.87-2.87C17.13 2.98 14.87 2 12.17 2 8.26 2 4.87 4.28 3.22 7.56l3.3 2.56c.79-2.39 3.02-4.16 5.65-4.16z"
                />
              </svg>
              {authBusy ? 'Logger ind...' : 'Log ind med Google'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Authenticated Admin Workspace
  return (
    <section className="py-10 lg:py-14 bg-slate-50/60 flex-grow">
      <div className="max-w-6xl mx-auto px-6 space-y-6">
        {/* Top Workspace Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500 mb-1">
              Vivforto / Admin /{' '}
              {adminSection === 'courses'
                ? 'Kurser'
                : adminSection === 'videos'
                  ? 'Videoer'
                  : 'Tilmeldinger'}
            </p>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">
              {adminSection === 'courses'
                ? 'Kursusadministration'
                : adminSection === 'videos'
                  ? 'Videoadministration'
                  : 'Kursustilmeldinger'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Logget ind som <span className="font-medium text-slate-700">{user?.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={adminSection === 'videos' ? onViewVideos : onViewCourses}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {adminSection === 'videos' ? 'Se Videoer' : 'Se Kurser'}
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={logout}
              disabled={authBusy}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log ud
            </button>
            {adminSection === 'courses' && editorMode === 'closed' && (
              <button
                type="button"
                onClick={() => {
                  setEditingCourse(null);
                  setEditorMode('create');
                }}
                className="px-4 py-2 rounded-lg bg-brand hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Opret kursus
              </button>
            )}
          </div>
        </div>

        {/* Workspace Section Switcher: Kurser | Videoer | Tilmeldinger */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => {
              setAdminSection('courses');
              setVideoEditorOpen(false);
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
              adminSection === 'courses'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Kurser ({courses.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setAdminSection('videos');
              setEditorMode('closed');
              setEditingCourse(null);
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
              adminSection === 'videos'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Videoer ({videos.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setAdminSection('registrations');
              setEditorMode('closed');
              setEditingCourse(null);
              setVideoEditorOpen(false);
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
              adminSection === 'registrations'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tilmeldinger ({registrations.length}
            {newRegistrationsCount > 0 ? ` · ${newRegistrationsCount} nye` : ''})
          </button>
        </div>

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            className={`px-4 py-3 rounded-xl border text-sm flex items-center justify-between gap-3 ${
              toast.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-green-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              )}
              <span>{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Luk besked"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {adminSection === 'registrations' ? (
          <AdminRegistrationsPanel
            registrations={registrations}
            courses={courses}
            loading={loadingRegistrations}
            loadError={registrationsError}
            onNotify={showToast}
          />
        ) : adminSection === 'videos' ? (
          <AdminVideosPanel
            videos={videos}
            loading={loadingVideos}
            loadError={videosError}
            adminUid={user?.uid ?? ''}
            editorOpen={videoEditorOpen}
            onEditorOpenChange={setVideoEditorOpen}
            onNotify={showToast}
          />
        ) : editorMode !== 'closed' ? (
          <AdminCourseEditor
            initialCourse={editingCourse}
            defaultSortOrder={courses.length}
            saving={saving}
            onCancel={() => {
              setEditorMode('closed');
              setEditingCourse(null);
            }}
            onSave={handleSaveCourse}
          />
        ) : (
          <>
            {/* Compact KPI / Summary Strip */}
            <div className="grid grid-cols-3 bg-white border border-slate-200 rounded-xl divide-x divide-slate-200">
              <div className="px-5 py-4">
                <p className="text-xs text-slate-500">Kurser i alt</p>
                <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                  {counts.total}
                </p>
              </div>
              <div className="px-5 py-4">
                <p className="text-xs text-slate-500">Publicerede</p>
                <p className="text-2xl font-bold text-green-700 tabular-nums mt-0.5">
                  {counts.published}
                </p>
              </div>
              <div className="px-5 py-4">
                <p className="text-xs text-slate-500">Kladder (skjult)</p>
                <p className="text-2xl font-bold text-slate-700 tabular-nums mt-0.5">
                  {counts.drafts}
                </p>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
                {(
                  [
                    { id: 'all', label: `Alle (${counts.total})` },
                    { id: 'published', label: `Publicerede (${counts.published})` },
                    { id: 'draft', label: `Kladder (${counts.drafts})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                      filter === tab.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Søg i kurser..."
                  className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-200 bg-white focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm"
                />
              </div>
            </div>

            {/* Main Course List Container */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              {loadError ? (
                <div className="p-10 text-center">
                  <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-3" />
                  <p className="text-sm text-slate-700 font-medium">{loadError}</p>
                </div>
              ) : loadingCourses ? (
                <div className="divide-y divide-slate-100">
                  {[0, 1].map((row) => (
                    <div key={row} className="p-5 flex items-center gap-4 animate-pulse">
                      <div className="w-24 aspect-video rounded-lg bg-slate-200 shrink-0" />
                      <div className="flex-grow space-y-2">
                        <div className="h-4 w-56 bg-slate-200 rounded" />
                        <div className="h-3 w-80 bg-slate-100 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : courses.length === 0 ? (
                <div className="p-10 md:p-14 text-center max-w-lg mx-auto">
                  <h2 className="text-lg font-bold text-slate-900 mb-2">
                    Ingen kurser i databasen endnu
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    Du kan importere de to nuværende Vivforto-kurser med ét klik, så du straks kan
                    redigere eller opdatere dem — eller oprette et helt nyt kursus fra bunden.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleImportDefaults}
                      disabled={importing}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-brand hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      {importing ? 'Importerer...' : 'Importer nuværende 2 kurser'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCourse(null);
                        setEditorMode('create');
                      }}
                      className="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      Opret nyt kursus
                    </button>
                  </div>
                </div>
              ) : filteredCourses.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="text-sm text-slate-600 mb-3">
                    Ingen kurser matcher din nuværende filtrering.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFilter('all');
                      setSearchQuery('');
                    }}
                    className="text-sm font-medium text-brand hover:underline cursor-pointer"
                  >
                    Nulstil filtre
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {filteredCourses.map((course, idx) => {
                    const isBusy = busyCourseId === course.id;
                    return (
                      <div
                        key={course.id}
                        className="p-5 flex flex-col lg:flex-row lg:items-center gap-5 hover:bg-slate-50/70 transition-colors"
                      >
                        {/* Order & Thumbnail */}
                        <div className="flex items-center gap-3.5 shrink-0">
                          <span className="text-xs font-mono text-slate-400 w-5 text-right tabular-nums">
                            {idx + 1}.
                          </span>
                          <CourseImage
                            src={course.imageUrl}
                            alt={course.title}
                            className="w-28 aspect-video rounded-lg object-cover border border-slate-200 shrink-0"
                          />
                        </div>

                        {/* Course Info (Zero-pill clean typographic metadata) */}
                        <div className="flex-grow min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-1">
                            <span className="font-semibold text-brand">{course.level}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                course.isPublished
                                  ? 'text-green-700 font-medium inline-flex items-center gap-1'
                                  : 'text-amber-700 font-medium inline-flex items-center gap-1'
                              }
                            >
                              {course.isPublished ? (
                                <>
                                  <Eye className="w-3.5 h-3.5" />
                                  Publiceret
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" />
                                  Kladde (skjult)
                                </>
                              )}
                            </span>
                            {course.highlights.length > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {course.highlights.length} hovedtemaer
                                </span>
                              </>
                            )}
                          </div>

                          <h2 className="text-base font-bold text-slate-900 truncate">
                            {course.title}
                          </h2>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-1">
                            <span>{course.dateTime}</span>
                            <span aria-hidden="true">·</span>
                            <span>{course.location}</span>
                            <span aria-hidden="true">·</span>
                            <span>{course.price}</span>
                          </div>
                        </div>

                        {/* Row Actions */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {canReorder && (
                            <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden">
                              <button
                                type="button"
                                onClick={() => handleMove(idx, -1)}
                                disabled={idx === 0 || isBusy}
                                className="p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                                aria-label={`Flyt ${course.title} op`}
                                title="Flyt op"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMove(idx, 1)}
                                disabled={idx === courses.length - 1 || isBusy}
                                className="p-2 border-l border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                                aria-label={`Flyt ${course.title} ned`}
                                title="Flyt ned"
                              >
                                <ArrowDown className="w-4 h-4" />
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => handleTogglePublished(course)}
                            disabled={isBusy}
                            className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {course.isPublished ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                Skjul
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                Publicer
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingCourse(course);
                              setEditorMode('edit');
                            }}
                            disabled={isBusy}
                            className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Rediger
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(course)}
                            disabled={isBusy}
                            className="px-3 py-2 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-xs font-medium text-red-700 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Slet
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Delete Confirmation Modal (No browser window.confirm) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div
            onClick={() => !busyCourseId && setDeleteTarget(null)}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
          />
          <div className="relative bg-white border border-slate-200 rounded-2xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Slet kursus?</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Er du sikker på, at du vil slette{' '}
              <span className="font-semibold text-slate-900">&quot;{deleteTarget.title}&quot;</span>?
              Handlingen kan ikke fortrydes.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={Boolean(busyCourseId)}
                className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                Annuller
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={Boolean(busyCourseId)}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                {busyCourseId ? 'Sletter...' : 'Slet permanent'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
