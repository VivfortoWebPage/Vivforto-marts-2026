import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  Youtube,
} from 'lucide-react';
import {
  createVideo,
  deleteVideo,
  importDefaultVideos,
  reorderVideos,
  toggleVideoPublished,
  updateVideo,
} from '../services/videos';
import {
  extractYouTubeId,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  validateVideoInput,
  VIDEO_LIMITS,
  VideoFormInput,
  VideoItem,
} from '../types/video';
import { CourseImage } from './CourseImage';

interface AdminVideosPanelProps {
  videos: VideoItem[];
  loading: boolean;
  loadError: string | null;
  adminUid: string;
  editorOpen: boolean;
  onEditorOpenChange: (open: boolean) => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

type StatusFilter = 'all' | 'published' | 'draft';

export function AdminVideosPanel({
  videos,
  loading,
  loadError,
  adminUid,
  editorOpen,
  onEditorOpenChange,
  onNotify,
}: AdminVideosPanelProps) {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editingVideo, setEditingVideo] = useState<VideoItem | null>(null);
  const [form, setForm] = useState<VideoFormInput>({
    youtubeInput: '',
    title: '',
    description: '',
    isPublished: true,
    sortOrder: 0,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<VideoItem | null>(null);

  const counts = useMemo(() => {
    const published = videos.filter((v) => v.isPublished).length;
    return {
      total: videos.length,
      published,
      drafts: videos.length - published,
    };
  }, [videos]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videos.filter((video) => {
      if (filter === 'published' && !video.isPublished) return false;
      if (filter === 'draft' && video.isPublished) return false;
      if (!q) return true;
      return (
        video.title.toLowerCase().includes(q) ||
        video.description.toLowerCase().includes(q) ||
        video.youtubeId.toLowerCase().includes(q)
      );
    });
  }, [videos, filter, searchQuery]);

  const canReorder = filter === 'all' && searchQuery.trim() === '';
  const detectedYouTubeId = useMemo(
    () => extractYouTubeId(form.youtubeInput),
    [form.youtubeInput],
  );

  const openCreateEditor = () => {
    const maxOrder = videos.reduce((max, v) => Math.max(max, v.sortOrder), -1);
    setEditingVideo(null);
    setForm({
      youtubeInput: '',
      title: '',
      description: '',
      isPublished: true,
      sortOrder: maxOrder + 1,
    });
    setFormErrors({});
    setSubmitError(null);
    onEditorOpenChange(true);
  };

  const openEditEditor = (video: VideoItem) => {
    setEditingVideo(video);
    setForm({
      youtubeInput: getYouTubeWatchUrl(video.youtubeId),
      title: video.title,
      description: video.description,
      isPublished: video.isPublished,
      sortOrder: video.sortOrder,
    });
    setFormErrors({});
    setSubmitError(null);
    onEditorOpenChange(true);
  };

  const closeEditor = () => {
    if (saving) return;
    setEditingVideo(null);
    setFormErrors({});
    setSubmitError(null);
    onEditorOpenChange(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const result = validateVideoInput(form);
    if (!result.valid || !result.sanitized) {
      setFormErrors(result.errors);
      return;
    }

    setSaving(true);
    try {
      if (editingVideo) {
        await updateVideo(editingVideo.id, form);
        onNotify('success', `Videoen "${result.sanitized.title}" blev opdateret.`);
      } else {
        const maxOrder = videos.reduce((max, v) => Math.max(max, v.sortOrder), -1);
        await createVideo({ ...form, sortOrder: maxOrder + 1 }, adminUid);
        onNotify('success', `Videoen "${result.sanitized.title}" blev tilføjet.`);
      }
      setEditingVideo(null);
      onEditorOpenChange(false);
    } catch {
      setSubmitError('Kunne ikke gemme videoen i databasen. Kontroller felterne og prøv igen.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (video: VideoItem) => {
    setBusyId(video.id);
    try {
      await toggleVideoPublished(video.id, !video.isPublished);
      onNotify(
        'success',
        !video.isPublished
          ? `"${video.title}" er nu publiceret på Videoer.`
          : `"${video.title}" er nu skjult som kladde.`,
      );
    } catch {
      onNotify('error', 'Kunne ikke ændre synlighed. Prøv igen.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= videos.length) return;
    setBusyId(videos[index].id);
    try {
      await reorderVideos(videos, index, targetIndex);
      onNotify('success', 'Videorækkefølgen er opdateret.');
    } catch {
      onNotify('error', 'Kunne ikke opdatere rækkefølgen. Prøv igen.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setBusyId(target.id);
    try {
      await deleteVideo(target.id);
      setDeleteTarget(null);
      onNotify('success', `Videoen "${target.title}" blev fjernet.`);
    } catch {
      onNotify('error', 'Kunne ikke slette videoen. Prøv igen.');
    } finally {
      setBusyId(null);
    }
  };

  const handleImportDefaults = async () => {
    setImporting(true);
    try {
      await importDefaultVideos(adminUid);
      onNotify('success', 'De 5 nuværende Vivforto-videoer er nu importeret.');
    } catch {
      onNotify('error', 'Kunne ikke importere videoerne. Prøv igen.');
    } finally {
      setImporting(false);
    }
  };

  if (editorOpen) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center gap-3">
          <button
            type="button"
            onClick={closeEditor}
            disabled={saving}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Tilbage til videooversigt"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {editingVideo ? 'Rediger YouTube-video' : 'Tilføj YouTube-video'}
            </h2>
            <p className="text-xs text-slate-500">
              Kun officielle YouTube-videoer understøttes på siden Videoer
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-6 md:p-8 space-y-6">
          {submitError && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {submitError}
            </div>
          )}

          {/* Visibility Switch */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <span className="text-sm font-semibold text-slate-900">Synlighed på Videoer</span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, isPublished: true }))}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  form.isPublished
                    ? 'bg-white text-green-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Publiceret (synlig)
              </button>
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, isPublished: false }))}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  !form.isPublished
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Kladde (skjult)
              </button>
            </div>
          </div>

          {/* YouTube Link + Automatic ID detection */}
          <div className="grid md:grid-cols-3 gap-5 items-start">
            <div className="md:col-span-2">
              <label
                htmlFor="video-youtube-url"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                YouTube-link
              </label>
              <input
                id="video-youtube-url"
                type="text"
                value={form.youtubeInput}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, youtubeInput: e.target.value }));
                  if (formErrors.youtubeInput) {
                    setFormErrors((prev) => {
                      const next = { ...prev };
                      delete next.youtubeInput;
                      return next;
                    });
                  }
                }}
                placeholder="https://youtu.be/IIslA5y3VQw eller https://www.youtube.com/watch?v=..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm font-mono"
              />
              {formErrors.youtubeInput ? (
                <p className="text-xs text-red-600 mt-1.5">{formErrors.youtubeInput}</p>
              ) : detectedYouTubeId ? (
                <p className="text-xs text-green-700 mt-1.5 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  Gyldigt YouTube video-ID fundet:{' '}
                  <span className="font-mono font-semibold">{detectedYouTubeId}</span>
                </p>
              ) : (
                <p className="text-xs text-slate-400 mt-1.5">
                  Indsæt et link fra YouTube (f.eks. youtu.be, watch?v= eller shorts) — video-ID udtrækkes automatisk.
                </p>
              )}
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-500 mb-1.5">
                YouTube-miniature
              </span>
              {detectedYouTubeId ? (
                <CourseImage
                  src={getYouTubeThumbnailUrl(detectedYouTubeId)}
                  alt={form.title || 'YouTube-video'}
                  className="w-full aspect-video rounded-xl object-cover border border-slate-200"
                />
              ) : (
                <div className="w-full aspect-video rounded-xl border border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-slate-400 text-xs gap-1.5">
                  <Youtube className="w-5 h-5 text-slate-300" />
                  <span>Afventer YouTube-link</span>
                </div>
              )}
            </div>
          </div>

          {/* Title */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="video-title" className="text-sm font-medium text-slate-700">
                Videotitel
              </label>
              <span className="text-xs text-slate-400 tabular-nums">
                {form.title.length}/{VIDEO_LIMITS.title.max}
              </span>
            </div>
            <input
              id="video-title"
              type="text"
              maxLength={VIDEO_LIMITS.title.max}
              value={form.title}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, title: e.target.value }));
                if (formErrors.title) {
                  setFormErrors((prev) => {
                    const next = { ...prev };
                    delete next.title;
                    return next;
                  });
                }
              }}
              placeholder="f.eks. 5. Kosmisk bevidsthed i hverdagen"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm"
            />
            {formErrors.title && <p className="text-xs text-red-600 mt-1">{formErrors.title}</p>}
          </div>

          {/* Description */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="video-description" className="text-sm font-medium text-slate-700">
                Beskrivelse
              </label>
              <span className="text-xs text-slate-400 tabular-nums">
                {form.description.length}/{VIDEO_LIMITS.description.max}
              </span>
            </div>
            <textarea
              id="video-description"
              rows={3}
              maxLength={VIDEO_LIMITS.description.max}
              value={form.description}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, description: e.target.value }));
                if (formErrors.description) {
                  setFormErrors((prev) => {
                    const next = { ...prev };
                    delete next.description;
                    return next;
                  });
                }
              }}
              placeholder="Kort introduktion til hvad man lærer i videoen..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm leading-relaxed"
            />
            {formErrors.description && (
              <p className="text-xs text-red-600 mt-1">{formErrors.description}</p>
            )}
          </div>

          <div className="pt-5 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={closeEditor}
              disabled={saving}
              className="px-5 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              Annuller
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-brand hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Gemmer...' : editingVideo ? 'Gem ændringer' : 'Tilføj video'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Compact KPI / Summary Strip */}
      <div className="grid grid-cols-3 bg-white border border-slate-200 rounded-xl divide-x divide-slate-200">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Videoer i alt</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">{counts.total}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Publicerede</p>
          <p className="text-2xl font-bold text-green-700 tabular-nums mt-0.5">
            {counts.published}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Kladder (skjult)</p>
          <p className="text-2xl font-bold text-slate-700 tabular-nums mt-0.5">{counts.drafts}</p>
        </div>
      </div>

      {/* Filter, Search & Add Button */}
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
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Søg i videoer..."
              className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-200 bg-white focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm"
            />
          </div>

          <button
            type="button"
            onClick={openCreateEditor}
            className="px-4 py-2 rounded-lg bg-brand hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Tilføj video
          </button>
        </div>
      </div>

      {/* Main Video List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loadError ? (
          <div className="p-10 text-center">
            <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-3" />
            <p className="text-sm text-slate-700 font-medium">{loadError}</p>
          </div>
        ) : loading ? (
          <div className="divide-y divide-slate-100">
            {[0, 1, 2].map((row) => (
              <div key={row} className="p-5 flex items-center gap-4 animate-pulse">
                <div className="w-28 aspect-video rounded-lg bg-slate-200 shrink-0" />
                <div className="flex-grow space-y-2">
                  <div className="h-4 w-56 bg-slate-200 rounded" />
                  <div className="h-3 w-80 bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : videos.length === 0 ? (
          <div className="p-10 md:p-14 text-center max-w-lg mx-auto">
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              Ingen videoer i databasen endnu
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Du kan importere de 5 eksisterende Vivforto-videoer med ét klik, så du straks kan
              redigere, omarrangere eller fjerne dem — eller tilføje en ny YouTube-video.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleImportDefaults}
                disabled={importing}
                className="w-full sm:w-auto px-4 py-2.5 rounded-lg bg-brand hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                {importing ? 'Importerer...' : 'Importer nuværende 5 videoer'}
              </button>
              <button
                type="button"
                onClick={openCreateEditor}
                className="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Tilføj ny video
              </button>
            </div>
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600 mb-3">
              Ingen videoer matcher din nuværende filtrering.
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
            {filteredVideos.map((video, idx) => {
              const isBusy = busyId === video.id;
              return (
                <div
                  key={video.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center gap-5 hover:bg-slate-50/70 transition-colors"
                >
                  {/* Order & YouTube Thumbnail */}
                  <div className="flex items-center gap-3.5 shrink-0">
                    <span className="text-xs font-mono text-slate-400 w-5 text-right tabular-nums">
                      {idx + 1}.
                    </span>
                    <CourseImage
                      src={getYouTubeThumbnailUrl(video.youtubeId)}
                      alt={video.title}
                      className="w-28 aspect-video rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-grow min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-1">
                      <span
                        className={
                          video.isPublished
                            ? 'text-green-700 font-medium inline-flex items-center gap-1'
                            : 'text-amber-700 font-medium inline-flex items-center gap-1'
                        }
                      >
                        {video.isPublished ? (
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
                      <span aria-hidden="true">·</span>
                      <a
                        href={getYouTubeWatchUrl(video.youtubeId)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-slate-500 hover:text-brand font-mono"
                      >
                        <Youtube className="w-3.5 h-3.5 text-red-600" />
                        {video.youtubeId}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <h2 className="text-base font-bold text-slate-900 truncate">{video.title}</h2>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{video.description}</p>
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
                          aria-label={`Flyt ${video.title} op`}
                          title="Flyt op"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMove(idx, 1)}
                          disabled={idx === videos.length - 1 || isBusy}
                          className="p-2 border-l border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                          aria-label={`Flyt ${video.title} ned`}
                          title="Flyt ned"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleTogglePublished(video)}
                      disabled={isBusy}
                      className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {video.isPublished ? (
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
                      onClick={() => openEditEditor(video)}
                      disabled={isBusy}
                      className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Rediger
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(video)}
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

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div
            onClick={() => !busyId && setDeleteTarget(null)}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
          />
          <div className="relative bg-white border border-slate-200 rounded-2xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-2">Fjern video?</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Er du sikker på, at du vil fjerne{' '}
              <span className="font-semibold text-slate-900">&quot;{deleteTarget.title}&quot;</span>{' '}
              fra siden Videoer? (Selve videoen på YouTube påvirkes ikke.)
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={Boolean(busyId)}
                className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                Annuller
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={Boolean(busyId)}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                {busyId ? 'Sletter...' : 'Fjern video'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
