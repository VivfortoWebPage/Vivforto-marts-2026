import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eye,
  FileEdit,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  COURSE_LIMITS,
  Course,
  CourseFormInput,
  CourseHighlight,
  PRESET_COURSE_IMAGES,
  validateCourseInput,
} from '../types/course';
import { CourseCard } from './CourseCard';
import { CourseImage } from './CourseImage';

interface AdminCourseEditorProps {
  initialCourse: Course | null;
  defaultSortOrder: number;
  saving: boolean;
  onCancel: () => void;
  onSave: (input: CourseFormInput) => Promise<void>;
}

export function AdminCourseEditor({
  initialCourse,
  defaultSortOrder,
  saving,
  onCancel,
  onSave,
}: AdminCourseEditorProps) {
  const [activeTab, setActiveTab] = useState<'form' | 'preview'>('form');
  const [form, setForm] = useState<CourseFormInput>(() =>
    initialCourse
      ? {
          level: initialCourse.level,
          title: initialCourse.title,
          dateTime: initialCourse.dateTime,
          price: initialCourse.price,
          location: initialCourse.location,
          address: initialCourse.address,
          description: initialCourse.description,
          highlights: initialCourse.highlights.map((h) => ({ ...h })),
          imageUrl: initialCourse.imageUrl,
          isPublished: initialCourse.isPublished,
          sortOrder: initialCourse.sortOrder,
        }
      : {
          level: 'BEGYNDER',
          title: '',
          dateTime: '',
          price: 'Gratis',
          location: '',
          address: '',
          description: '',
          highlights: [],
          imageUrl: PRESET_COURSE_IMAGES[0].url,
          isPublished: true,
          sortOrder: defaultSortOrder,
        },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const updateField = <K extends keyof CourseFormInput>(key: K, value: CourseFormInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const addHighlight = () => {
    if (form.highlights.length >= COURSE_LIMITS.highlightsMaxItems) return;
    updateField('highlights', [...form.highlights, { title: '', text: '' }]);
  };

  const updateHighlight = (index: number, patch: Partial<CourseHighlight>) => {
    const next = form.highlights.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item,
    );
    updateField('highlights', next);
    if (errors[`highlight_${index}`]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[`highlight_${index}`];
        return copy;
      });
    }
  };

  const moveHighlight = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= form.highlights.length) return;
    const next = [...form.highlights];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    updateField('highlights', next);
  };

  const removeHighlight = (index: number) => {
    updateField(
      'highlights',
      form.highlights.filter((_, idx) => idx !== index),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const result = validateCourseInput(form);
    if (!result.valid) {
      setErrors(result.errors);
      setActiveTab('form');
      return;
    }

    try {
      await onSave(result.sanitized);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Kunne ikke gemme kurset. Prøv venligst igen.',
      );
    }
  };

  const previewCourse: Course = {
    id: initialCourse?.id ?? 'preview',
    level: form.level.trim() || 'NIVEAU',
    title: form.title.trim() || 'Kursustitel',
    dateTime: form.dateTime.trim() || 'Oplysning følger',
    price: form.price.trim() || 'Oplysning følger',
    location: form.location.trim() || 'Oplysning følger',
    address: form.address.trim() || 'Oplysning følger',
    description: form.description.trim() || 'Her vises din beskrivelse af kurset.',
    highlights: form.highlights.filter((h) => h.title.trim() || h.text.trim()),
    imageUrl: form.imageUrl.trim(),
    isPublished: form.isPublished,
    sortOrder: form.sortOrder,
    createdBy: initialCourse?.createdBy ?? '',
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      {/* Editor Header */}
      <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Tilbage til kursusoversigt"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-slate-900 truncate">
              {initialCourse ? 'Rediger kursus' : 'Opret nyt kursus'}
            </h2>
            <p className="text-xs text-slate-500">
              Felterne følger præcis opbygningen på fanebladet Kurser
            </p>
          </div>
        </div>

        {/* Segmented Form / Preview Toggle */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('form')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'form'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileEdit className="w-3.5 h-3.5" />
            Formular
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'preview'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Forhåndsvisning
          </button>
        </div>
      </div>

      {activeTab === 'preview' ? (
        <div className="p-6 md:p-10">
          <div className="pb-6 mb-8 border-b border-slate-100 flex items-center justify-between gap-4">
            <p className="text-sm text-slate-500">
              Sådan vises kurset på fanebladet <span className="font-medium text-slate-800">Kurser</span>
              {' · '}
              <span className={form.isPublished ? 'text-green-700 font-medium' : 'text-amber-700 font-medium'}>
                {form.isPublished ? 'Publiceret' : 'Kladde (skjult)'}
              </span>
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('form')}
              className="text-sm font-medium text-brand hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Tilbage til redigering
            </button>
          </div>
          <CourseCard
            course={previewCourse}
            index={0}
            isLast={true}
            onRegister={() => {}}
          />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-8">
          {submitError && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {submitError}
            </div>
          )}

          {/* Section 1: Grundoplysninger */}
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900">Grundoplysninger</h3>
              {/* Publish status segmented control */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => updateField('isPublished', true)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    form.isPublished
                      ? 'bg-white text-green-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Publiceret (synlig)
                </button>
                <button
                  type="button"
                  onClick={() => updateField('isPublished', false)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    !form.isPublished
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Kladde (skjult)
                </button>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-slate-700">Niveau</label>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {form.level.length}/{COURSE_LIMITS.level.max}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={COURSE_LIMITS.level.max}
                  value={form.level}
                  onChange={(e) => updateField('level', e.target.value)}
                  placeholder="f.eks. BEGYNDER eller FORTSÆTTER"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm"
                />
                {errors.level && <p className="text-xs text-red-600 mt-1">{errors.level}</p>}
              </div>

              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-slate-700">Kursustitel</label>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {form.title.length}/{COURSE_LIMITS.title.max}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={COURSE_LIMITS.title.max}
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="f.eks. En introduktion til Martinus Åndsvidenskab"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm"
                />
                {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
              </div>
            </div>

            {/* 2x2 Praktiske detaljer */}
            <div className="grid md:grid-cols-2 gap-5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-slate-700">Dato og tid</label>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {form.dateTime.length}/{COURSE_LIMITS.dateTime.max}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={COURSE_LIMITS.dateTime.max}
                  value={form.dateTime}
                  onChange={(e) => updateField('dateTime', e.target.value)}
                  placeholder="f.eks. 29. november 2026 kl. 9-15"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm"
                />
                {errors.dateTime && <p className="text-xs text-red-600 mt-1">{errors.dateTime}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-slate-700">Pris</label>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {form.price.length}/{COURSE_LIMITS.price.max}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={COURSE_LIMITS.price.max}
                  value={form.price}
                  onChange={(e) => updateField('price', e.target.value)}
                  placeholder="f.eks. Gratis eller 450 kr."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm"
                />
                {errors.price && <p className="text-xs text-red-600 mt-1">{errors.price}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-slate-700">Sted</label>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {form.location.length}/{COURSE_LIMITS.location.max}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={COURSE_LIMITS.location.max}
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder="f.eks. MI eller København"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm"
                />
                {errors.location && <p className="text-xs text-red-600 mt-1">{errors.location}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-slate-700">Adresse</label>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {form.address.length}/{COURSE_LIMITS.address.max}
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={COURSE_LIMITS.address.max}
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  placeholder="f.eks. Mariendalsvej 96, Frederiksberg"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm"
                />
                {errors.address && <p className="text-xs text-red-600 mt-1">{errors.address}</p>}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-medium text-slate-700">Beskrivelse</label>
                <span className="text-xs text-slate-400 tabular-nums">
                  {form.description.length}/{COURSE_LIMITS.description.max}
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={COURSE_LIMITS.description.max}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Beskriv kursets indhold, opbygning og målgruppe..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm leading-relaxed"
              />
              {errors.description && (
                <p className="text-xs text-red-600 mt-1">{errors.description}</p>
              )}
            </div>
          </div>

          {/* Section 2: Hovedtemaer (punktopstilling) */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Hovedtemaer / punktopstilling (valgfri)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Vises som punktopstilling under beskrivelsen. Kan udelades hvis kurset ikke bruger punkter.
                </p>
              </div>
              <button
                type="button"
                onClick={addHighlight}
                disabled={form.highlights.length >= COURSE_LIMITS.highlightsMaxItems}
                className="px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Tilføj punkt ({form.highlights.length}/{COURSE_LIMITS.highlightsMaxItems})
              </button>
            </div>

            {errors.highlights && <p className="text-xs text-red-600">{errors.highlights}</p>}

            {form.highlights.length === 0 ? (
              <p className="text-xs text-slate-400 py-3">
                Ingen punkter tilføjet endnu. Klik på &quot;Tilføj punkt&quot;, hvis du vil fremhæve hovedtemaer.
              </p>
            ) : (
              <div className="space-y-3">
                {form.highlights.map((item, idx) => (
                  <div
                    key={`highlight-row-${idx}`}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-500 tabular-nums">
                        Punkt {idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveHighlight(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-white disabled:opacity-30 cursor-pointer"
                          aria-label="Flyt punkt op"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveHighlight(idx, 1)}
                          disabled={idx === form.highlights.length - 1}
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-white disabled:opacity-30 cursor-pointer"
                          aria-label="Flyt punkt ned"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeHighlight(idx)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-white cursor-pointer"
                          aria-label="Fjern punkt"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid md:grid-cols-3 gap-3">
                      <input
                        type="text"
                        maxLength={COURSE_LIMITS.highlightTitle.max}
                        value={item.title}
                        onChange={(e) => updateHighlight(idx, { title: e.target.value })}
                        placeholder="Overskrift (f.eks. Den fysiske verden)"
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm"
                      />
                      <input
                        type="text"
                        maxLength={COURSE_LIMITS.highlightText.max}
                        value={item.text}
                        onChange={(e) => updateHighlight(idx, { text: e.target.value })}
                        placeholder="Kort forklaring til temaet..."
                        className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-200 bg-white focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm"
                      />
                    </div>
                    {errors[`highlight_${idx}`] && (
                      <p className="text-xs text-red-600">{errors[`highlight_${idx}`]}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 3: Kursusbillede */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Kursusbillede</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Vælg et eksisterende Vivforto-billede eller indsæt din egen HTTPS-billede-URL (f.eks. fra Cloudinary).
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {PRESET_COURSE_IMAGES.map((preset) => {
                const isSelected = form.imageUrl.trim() === preset.url;
                return (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => updateField('imageUrl', preset.url)}
                    className={`group text-left rounded-xl overflow-hidden border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-brand ring-2 ring-brand/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="relative aspect-video bg-slate-100 overflow-hidden">
                      <CourseImage
                        src={preset.url}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                      />
                      {isSelected && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-brand text-white flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="px-2.5 py-2 text-xs font-medium text-slate-700 truncate">
                      {preset.label}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid md:grid-cols-3 gap-5 items-start">
              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-slate-700">Billede-URL (HTTPS)</label>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {form.imageUrl.length}/{COURSE_LIMITS.imageUrl.max}
                  </span>
                </div>
                <input
                  type="url"
                  maxLength={COURSE_LIMITS.imageUrl.max}
                  value={form.imageUrl}
                  onChange={(e) => updateField('imageUrl', e.target.value)}
                  placeholder="https://res.cloudinary.com/..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm font-mono"
                />
                {errors.imageUrl && <p className="text-xs text-red-600 mt-1">{errors.imageUrl}</p>}
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-500 mb-1.5">
                  Live forhåndsvisning
                </span>
                <CourseImage
                  src={form.imageUrl.trim()}
                  alt={form.title || 'Kursusbillede'}
                  className="w-full aspect-video object-cover rounded-xl border border-slate-200"
                />
              </div>
            </div>
          </div>

          {/* Footer actions */}
          <div className="pt-6 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="px-5 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Annuller
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-brand hover:bg-blue-700 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Gemmer...' : initialCourse ? 'Gem ændringer' : 'Opret kursus'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
