import { Timestamp } from 'firebase/firestore';

export type RegistrationStatus = 'new' | 'confirmed' | 'cancelled';

export interface Registration {
  id: string;
  courseId: string;
  courseTitle: string;
  courseDate: string;
  name: string;
  email: string;
  phone: string;
  note: string;
  consentAccepted: boolean;
  status: RegistrationStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RegistrationFormInput {
  courseId: string;
  courseTitle: string;
  courseDate: string;
  name: string;
  email: string;
  phone: string;
  note: string;
  consentAccepted: boolean;
}

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const REGISTRATION_LIMITS = {
  courseId: { min: 1, max: 128, pattern: /^[a-zA-Z0-9_\-]+$/ },
  courseTitle: { min: 1, max: 120 },
  courseDate: { min: 1, max: 120 },
  name: { min: 2, max: 100 },
  email: { min: 5, max: 160, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  phone: { min: 0, max: 30, pattern: /^[0-9+()\s-]*$/ },
  note: { min: 0, max: 500 },
} as const;

export const REGISTRATION_STATUS_LABELS: Record<RegistrationStatus, string> = {
  new: 'Ny',
  confirmed: 'Bekræftet',
  cancelled: 'Afmeldt',
};

/**
 * Strips invisible ASCII control characters and Unicode bidi override characters
 * to prevent spoofing and malformed plain-text records.
 */
export function sanitizePlainText(raw: string, allowNewlines = false): string {
  // Remove C0/C1 controls (keeping \n if allowed) and Unicode bidi overrides
  const withoutControls = allowNewlines
    ? raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, '')
    : raw.replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, ' ');
  return withoutControls.trim();
}

export interface RegistrationValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  sanitized: RegistrationFormInput;
}

export function validateRegistrationInput(
  input: RegistrationFormInput,
): RegistrationValidationResult {
  const errors: Record<string, string> = {};

  const courseId = input.courseId.trim();
  const courseTitle = sanitizePlainText(input.courseTitle);
  const courseDate = sanitizePlainText(input.courseDate);
  const name = sanitizePlainText(input.name);
  const email = sanitizePlainText(input.email).toLowerCase();
  const phone = sanitizePlainText(input.phone);
  const note = sanitizePlainText(input.note, true);
  const consentAccepted = Boolean(input.consentAccepted);

  if (!REGISTRATION_LIMITS.courseId.pattern.test(courseId) || courseId.length > REGISTRATION_LIMITS.courseId.max) {
    errors.courseId = 'Ugyldigt kursus valgt. Genindlæs siden og prøv igen.';
  }

  if (courseTitle.length < REGISTRATION_LIMITS.courseTitle.min || courseTitle.length > REGISTRATION_LIMITS.courseTitle.max) {
    errors.courseTitle = 'Kursustitel mangler.';
  }

  if (courseDate.length < REGISTRATION_LIMITS.courseDate.min || courseDate.length > REGISTRATION_LIMITS.courseDate.max) {
    errors.courseDate = 'Kursusdato mangler.';
  }

  if (name.length < REGISTRATION_LIMITS.name.min) {
    errors.name = 'Indtast venligst dit fulde navn (mindst 2 tegn).';
  } else if (name.length > REGISTRATION_LIMITS.name.max) {
    errors.name = `Navn må højst være ${REGISTRATION_LIMITS.name.max} tegn.`;
  }

  if (
    email.length < REGISTRATION_LIMITS.email.min ||
    email.length > REGISTRATION_LIMITS.email.max ||
    !REGISTRATION_LIMITS.email.pattern.test(email)
  ) {
    errors.email = 'Indtast venligst en gyldig e-mailadresse.';
  }

  if (phone.length > REGISTRATION_LIMITS.phone.max) {
    errors.phone = `Telefonnummer må højst være ${REGISTRATION_LIMITS.phone.max} tegn.`;
  } else if (phone.length > 0 && !REGISTRATION_LIMITS.phone.pattern.test(phone)) {
    errors.phone = 'Telefonnummer må kun indeholde cifre, mellemrum samt +, - og ().';
  }

  if (note.length > REGISTRATION_LIMITS.note.max) {
    errors.note = `Kommentaren må højst være ${REGISTRATION_LIMITS.note.max} tegn.`;
  }

  if (!consentAccepted) {
    errors.consentAccepted = 'Du skal give samtykke for at sende tilmeldingen.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      courseId,
      courseTitle,
      courseDate,
      name,
      email,
      phone,
      note,
      consentAccepted,
    },
  };
}

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) and formats an RFC-4180 CSV cell.
 */
function toSafeCsvCell(value: string): string {
  const cleaned = value.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const trimmedStart = cleaned.trimStart();
  const isFormulaRisk =
    /^[=+\-@\t\r]/.test(cleaned) || /^[=+\-@]/.test(trimmedStart);
  const neutralized = isFormulaRisk ? `'${cleaned}` : cleaned;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function formatRegistrationTimestamp(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return '—';
  const d = ts.toDate();
  return new Intl.DateTimeFormat('da-DK', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function exportRegistrationsToCsv(
  registrations: Registration[],
  filenamePrefix = 'vivforto-tilmeldinger',
): void {
  const headers = [
    'Tilmeldt dato',
    'Status',
    'Kursus',
    'Kursusdato',
    'Navn',
    'E-mail',
    'Telefon',
    'Kommentar',
    'Samtykke',
  ];

  const rows = registrations.map((r) => [
    formatRegistrationTimestamp(r.createdAt),
    REGISTRATION_STATUS_LABELS[r.status] ?? r.status,
    r.courseTitle,
    r.courseDate,
    r.name,
    r.email,
    r.phone || '',
    r.note || '',
    r.consentAccepted ? 'Ja' : 'Nej',
  ]);

  // Semicolon delimiter + UTF-8 BOM ensures clean column parsing & æøå in Danish Excel
  const csvLines = [
    headers.map(toSafeCsvCell).join(';'),
    ...rows.map((row) => row.map(toSafeCsvCell).join(';')),
  ];

  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}-${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
