import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Search,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { deleteRegistration, updateRegistrationStatus } from '../services/registrations';
import { Course } from '../types/course';
import {
  exportRegistrationsToCsv,
  formatRegistrationTimestamp,
  Registration,
  REGISTRATION_STATUS_LABELS,
  RegistrationStatus,
} from '../types/registration';

interface AdminRegistrationsPanelProps {
  registrations: Registration[];
  courses: Course[];
  loading: boolean;
  loadError: string | null;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

type StatusFilter = 'all' | RegistrationStatus;

export function AdminRegistrationsPanel({
  registrations,
  courses,
  loading,
  loadError,
  onNotify,
}: AdminRegistrationsPanelProps) {
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Registration | null>(null);

  // Build dropdown options from both active courses and any historical courseId present in registrations
  const courseOptions = useMemo(() => {
    const map = new Map<string, { id: string; title: string; count: number }>();
    courses.forEach((c) => {
      map.set(c.id, { id: c.id, title: c.title, count: 0 });
    });
    registrations.forEach((r) => {
      const existing = map.get(r.courseId);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(r.courseId, {
          id: r.courseId,
          title: r.courseTitle || 'Tidligere kursus',
          count: 1,
        });
      }
    });
    return Array.from(map.values());
  }, [courses, registrations]);

  const counts = useMemo(() => {
    const base =
      selectedCourseId === 'all'
        ? registrations
        : registrations.filter((r) => r.courseId === selectedCourseId);
    return {
      total: base.length,
      newCount: base.filter((r) => r.status === 'new').length,
      confirmed: base.filter((r) => r.status === 'confirmed').length,
      cancelled: base.filter((r) => r.status === 'cancelled').length,
    };
  }, [registrations, selectedCourseId]);

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((r) => {
      if (selectedCourseId !== 'all' && r.courseId !== selectedCourseId) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.note.toLowerCase().includes(q) ||
        r.courseTitle.toLowerCase().includes(q)
      );
    });
  }, [registrations, selectedCourseId, statusFilter, searchQuery]);

  const handleStatusChange = async (reg: Registration, nextStatus: RegistrationStatus) => {
    if (reg.status === nextStatus) return;
    setBusyId(reg.id);
    try {
      await updateRegistrationStatus(reg.id, nextStatus);
      onNotify(
        'success',
        `Status for ${reg.name} ændret til "${REGISTRATION_STATUS_LABELS[nextStatus]}".`,
      );
    } catch {
      onNotify('error', 'Kunne ikke opdatere status. Prøv igen.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setBusyId(target.id);
    try {
      await deleteRegistration(target.id);
      setDeleteTarget(null);
      onNotify('success', `Tilmeldingen fra ${target.name} blev slettet permanent.`);
    } catch {
      onNotify('error', 'Kunne ikke slette tilmeldingen. Prøv igen.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    if (filteredRegistrations.length === 0) {
      onNotify('error', 'Ingen tilmeldinger at eksportere med det nuværende filter.');
      return;
    }
    const courseOption = courseOptions.find((c) => c.id === selectedCourseId);
    const slug = courseOption
      ? courseOption.title
          .toLowerCase()
          .replace(/[^a-z0-9æøå]+/gi, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 40)
      : 'alle-kurser';
    exportRegistrationsToCsv(filteredRegistrations, `vivforto-tilmeldinger-${slug}`);
    onNotify(
      'success',
      `Eksporterede ${filteredRegistrations.length} ${
        filteredRegistrations.length === 1 ? 'tilmelding' : 'tilmeldinger'
      } til CSV.`,
    );
  };

  return (
    <div className="space-y-6">
      {/* Compact 4-Column Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Tilmeldinger i alt</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">{counts.total}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Nye</p>
          <p className="text-2xl font-bold text-brand tabular-nums mt-0.5">{counts.newCount}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Bekræftede</p>
          <p className="text-2xl font-bold text-green-700 tabular-nums mt-0.5">
            {counts.confirmed}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Afmeldte</p>
          <p className="text-2xl font-bold text-slate-500 tabular-nums mt-0.5">
            {counts.cancelled}
          </p>
        </div>
      </div>

      {/* Controls: Course Selector, Status Filter, Search & CSV Export */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <select
            aria-label="Filtrer efter kursus"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm text-slate-800 max-w-xs"
          >
            <option value="all">Alle kurser ({registrations.length})</option>
            {courseOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.count})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
            {(
              [
                { id: 'all', label: `Alle (${counts.total})` },
                { id: 'new', label: `Nye (${counts.newCount})` },
                { id: 'confirmed', label: `Bekræftede (${counts.confirmed})` },
                { id: 'cancelled', label: `Afmeldte (${counts.cancelled})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Søg navn, e-mail, tlf..."
              className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-200 bg-white focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRegistrations.length === 0}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-brand" />
            Eksporter CSV (Excel)
          </button>
        </div>
      </div>

      {/* Registrations List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {loadError ? (
          <div className="p-10 text-center">
            <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-3" />
            <p className="text-sm text-slate-700 font-medium">{loadError}</p>
          </div>
        ) : loading ? (
          <div className="divide-y divide-slate-100">
            {[0, 1, 2].map((row) => (
              <div key={row} className="p-5 animate-pulse space-y-2.5">
                <div className="h-4 w-48 bg-slate-200 rounded" />
                <div className="h-3 w-80 bg-slate-100 rounded" />
              </div>
            ))}
          </div>
        ) : registrations.length === 0 ? (
          <div className="p-12 text-center max-w-md mx-auto">
            <UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <h2 className="text-base font-bold text-slate-900 mb-1.5">
              Ingen tilmeldinger endnu
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Når besøgende tilmelder sig et kursus under fanebladet Kurser, dukker deres
              tilmeldinger automatisk op her.
            </p>
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600 mb-3">
              Ingen tilmeldinger matcher din nuværende filtrering.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCourseId('all');
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="text-sm font-medium text-brand hover:underline cursor-pointer"
            >
              Nulstil filtre
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredRegistrations.map((reg) => {
              const isBusy = busyId === reg.id;
              return (
                <div
                  key={reg.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 flex-grow space-y-1.5">
                    {/* Top unboxed metadata row */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">{reg.courseTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{reg.courseDate}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatRegistrationTimestamp(reg.createdAt)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-medium inline-flex items-center gap-1 ${
                          reg.status === 'confirmed'
                            ? 'text-green-700'
                            : reg.status === 'cancelled'
                              ? 'text-slate-500'
                              : 'text-brand'
                        }`}
                      >
                        {reg.status === 'confirmed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : reg.status === 'cancelled' ? (
                          <XCircle className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {REGISTRATION_STATUS_LABELS[reg.status]}
                      </span>
                    </div>

                    {/* Participant name + contact info */}
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="text-base font-bold text-slate-900">{reg.name}</h3>
                      <span className="text-sm text-slate-600">{reg.email}</span>
                      {reg.phone && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-sm text-slate-600 tabular-nums">{reg.phone}</span>
                        </>
                      )}
                    </div>

                    {/* Optional participant note (strictly escaped plain text) */}
                    {reg.note && (
                      <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200/80 rounded-lg px-3.5 py-2.5 leading-relaxed whitespace-pre-line max-w-2xl mt-2">
                        {reg.note}
                      </p>
                    )}

                    <p className="text-xs text-slate-400">
                      Samtykke til behandling af oplysninger: {reg.consentAccepted ? 'Ja' : 'Nej'}
                    </p>
                  </div>

                  {/* Row Actions: Status Switcher & GDPR Delete */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div
                      className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
                      role="group"
                      aria-label={`Skift status for ${reg.name}`}
                    >
                      {(['new', 'confirmed', 'cancelled'] as const).map((statusOption) => (
                        <button
                          key={statusOption}
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(reg, statusOption)}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 ${
                            reg.status === statusOption
                              ? statusOption === 'confirmed'
                                ? 'bg-white text-green-700 shadow-xs'
                                : statusOption === 'cancelled'
                                  ? 'bg-white text-slate-700 shadow-xs'
                                  : 'bg-white text-brand shadow-xs'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          {REGISTRATION_STATUS_LABELS[statusOption]}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDeleteTarget(reg)}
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
            <h3 className="text-lg font-bold text-slate-900 mb-2">Slet tilmelding (GDPR)?</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Er du sikker på, at du vil slette tilmeldingen fra{' '}
              <span className="font-semibold text-slate-900">{deleteTarget.name}</span> (
              {deleteTarget.email}) til{' '}
              <span className="font-medium text-slate-900">{deleteTarget.courseTitle}</span>? Alle
              oplysninger fjernes permanent fra databasen.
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
                {busyId ? 'Sletter...' : 'Slet permanent'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
