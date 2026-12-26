import { Timestamp } from 'firebase/firestore';
import { sanitizePlainText } from './registration';

export interface VideoItem {
  id: string;
  youtubeId: string;
  title: string;
  description: string;
  isPublished: boolean;
  sortOrder: number;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface VideoFormInput {
  youtubeInput: string;
  title: string;
  description: string;
  isPublished: boolean;
  sortOrder: number;
}

export interface SanitizedVideoPayload {
  youtubeId: string;
  title: string;
  description: string;
  isPublished: boolean;
  sortOrder: number;
}

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const VIDEO_LIMITS = {
  youtubeIdLength: 11,
  youtubeIdPattern: /^[a-zA-Z0-9_\-]{11}$/,
  title: { min: 1, max: 120 },
  description: { min: 1, max: 1000 },
  sortOrder: { min: 0, max: 10000 },
} as const;

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

/**
 * Extracts and strictly validates an 11-character YouTube video ID from any standard
 * YouTube URL (youtu.be, watch?v=, embed/, shorts/, live/) or raw 11-char ID.
 * Rejects all non-YouTube hosts and invalid IDs.
 */
export function extractYouTubeId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (VIDEO_LIMITS.youtubeIdPattern.test(trimmed)) {
    return trimmed;
  }

  let candidateUrl = trimmed;
  if (!/^https?:\/\//i.test(candidateUrl)) {
    if (/^(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(candidateUrl)) {
      candidateUrl = `https://${candidateUrl}`;
    } else {
      return null;
    }
  }

  try {
    const parsed = new URL(candidateUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!ALLOWED_YOUTUBE_HOSTS.has(hostname)) {
      return null;
    }

    let id: string | null = null;
    if (hostname === 'youtu.be' || hostname === 'www.youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
      id = seg;
    } else {
      const vParam = parsed.searchParams.get('v');
      if (vParam) {
        id = vParam;
      } else {
        const segments = parsed.pathname.split('/').filter(Boolean);
        if (
          segments.length >= 2 &&
          (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live' || segments[0] === 'v')
        ) {
          id = segments[1];
        }
      }
    }

    if (id && VIDEO_LIMITS.youtubeIdPattern.test(id)) {
      return id;
    }
    return null;
  } catch {
    return null;
  }
}

export function getYouTubeEmbedUrl(youtubeId: string, autoplay = false): string {
  const base = `https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}`;
  return autoplay ? `${base}?autoplay=1&rel=0` : `${base}?rel=0`;
}

export function getYouTubeWatchUrl(youtubeId: string): string {
  return `https://youtu.be/${encodeURIComponent(youtubeId)}`;
}

export function getYouTubeThumbnailUrl(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/hqdefault.jpg`;
}

export function getYouTubeMaxResThumbnailUrl(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/maxresdefault.jpg`;
}

export const DEFAULT_SEED_VIDEOS: Omit<SanitizedVideoPayload, 'sortOrder'>[] = [
  {
    youtubeId: 'IIslA5y3VQw',
    title: 'Introduktion til Vivforto',
    description:
      "Hør om Vivforto og missionen om at bygge bro mellem naturvidenskab og Martinus' åndsvidenskab.",
    isPublished: true,
  },
  {
    youtubeId: 'xB_egTOP8TY',
    title: '1. Vor oplevelse af verden',
    description: 'Rejsen begynder her...',
    isPublished: true,
  },
  {
    youtubeId: 'MS727GgG1c8',
    title: '2. Den fysiske verden',
    description: 'Hvordan kan man beskrive den fysiske verden?',
    isPublished: true,
  },
  {
    youtubeId: '9qZxhATv118',
    title: '3. De fem bevægelsesarter',
    description: 'Hvad er bevægelse?',
    isPublished: true,
  },
  {
    youtubeId: 'wp786SORL4U',
    title: '4. Stambevægelse, rum, tid, forvandling og materie',
    description: 'Hvordan vi subjektivt oplever noget objektivt',
    isPublished: true,
  },
];

export interface VideoValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  sanitized: SanitizedVideoPayload | null;
}

export function validateVideoInput(input: VideoFormInput): VideoValidationResult {
  const errors: Record<string, string> = {};

  const youtubeId = extractYouTubeId(input.youtubeInput);
  const title = sanitizePlainText(input.title);
  const description = sanitizePlainText(input.description, true);
  const sortOrder = Number.isFinite(input.sortOrder)
    ? Math.max(VIDEO_LIMITS.sortOrder.min, Math.min(VIDEO_LIMITS.sortOrder.max, Math.round(input.sortOrder)))
    : 0;

  if (!youtubeId) {
    errors.youtubeInput =
      'Indsæt et gyldigt YouTube-link (f.eks. https://youtu.be/... eller https://www.youtube.com/watch?v=...).';
  }

  if (title.length < VIDEO_LIMITS.title.min) {
    errors.title = 'Angiv venligst en videotitel.';
  } else if (title.length > VIDEO_LIMITS.title.max) {
    errors.title = `Titlen må højst være ${VIDEO_LIMITS.title.max} tegn.`;
  }

  if (description.length < VIDEO_LIMITS.description.min) {
    errors.description = 'Angiv venligst en kort beskrivelse af videoen.';
  } else if (description.length > VIDEO_LIMITS.description.max) {
    errors.description = `Beskrivelsen må højst være ${VIDEO_LIMITS.description.max} tegn.`;
  }

  if (Object.keys(errors).length > 0 || !youtubeId) {
    return { valid: false, errors, sanitized: null };
  }

  return {
    valid: true,
    errors,
    sanitized: {
      youtubeId,
      title,
      description,
      isPublished: Boolean(input.isPublished),
      sortOrder,
    },
  };
}
