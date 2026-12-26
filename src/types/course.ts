import { Timestamp } from 'firebase/firestore';

export interface CourseHighlight {
  title: string;
  text: string;
}

export interface Course {
  id: string;
  level: string;
  title: string;
  dateTime: string;
  price: string;
  location: string;
  address: string;
  description: string;
  highlights: CourseHighlight[];
  imageUrl: string;
  isPublished: boolean;
  sortOrder: number;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CourseFormInput {
  level: string;
  title: string;
  dateTime: string;
  price: string;
  location: string;
  address: string;
  description: string;
  highlights: CourseHighlight[];
  imageUrl: string;
  isPublished: boolean;
  sortOrder: number;
}

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const COURSE_LIMITS = {
  level: { min: 1, max: 40 },
  title: { min: 1, max: 120 },
  dateTime: { min: 1, max: 120 },
  price: { min: 1, max: 60 },
  location: { min: 1, max: 80 },
  address: { min: 1, max: 160 },
  description: { min: 1, max: 2000 },
  highlightsMaxItems: 10,
  highlightTitle: { min: 1, max: 120 },
  highlightText: { min: 1, max: 500 },
  imageUrl: { min: 1, max: 500, pattern: /^https:\/\/.*/ },
  sortOrder: { min: 0, max: 10000 },
} as const;

export interface PresetCourseImage {
  label: string;
  url: string;
}

export const PRESET_COURSE_IMAGES: PresetCourseImage[] = [
  {
    label: 'Begynderkursus (standard)',
    url: 'https://res.cloudinary.com/duoz7qnsj/image/upload/v1775196457/WebBillede-2_qj7pwp.png',
  },
  {
    label: 'Avanceret kursus (standard)',
    url: 'https://res.cloudinary.com/duoz7qnsj/image/upload/v1775196650/WebBillede-3_wtyogw.png',
  },
  {
    label: 'Mælkebøtte (forside)',
    url: 'https://res.cloudinary.com/duoz7qnsj/image/upload/v1775152480/WebBillede-1_zjyhfs.jpg',
  },
  {
    label: 'Vivforto stemningsbillede',
    url: 'https://res.cloudinary.com/duoz7qnsj/image/upload/v1775197107/WebBillede-4_skioni.jpg',
  },
];

export const DEFAULT_SEED_COURSES: Omit<CourseFormInput, 'sortOrder'>[] = [
  {
    level: 'BEGYNDER',
    title: 'En introduktion til Martinus Åndsvidenskab',
    dateTime: '29. november 2026 kl. 9-15',
    price: 'Gratis',
    location: 'MI',
    address: 'Mariendalsvej 96, Frederiksberg',
    description:
      'Dette 1-dags-kursus er en let og praktisk introduktion til åndsvidenskaben. Vi kombinerer teori og øvelser og dykker ned i tre spændende hovedtemaer:',
    highlights: [
      {
        title: 'Den fysiske verden',
        text: 'Lær at skelne mellem objektive fakta og de subjektive historier, du selv danner.',
      },
      {
        title: 'De seks superkræfter',
        text: 'Forstå din livskraft gennem energierne instinkt, tyngde, følelse, intelligens, intuition og hukommelse.',
      },
      {
        title: 'Hvem er vi?',
        text: 'Bliv klogere på, hvordan vi selv er medskabere af vores oplevelser. Kend din personlighedstype og dine egne præferencer.',
      },
    ],
    imageUrl: 'https://res.cloudinary.com/duoz7qnsj/image/upload/v1775196457/WebBillede-2_qj7pwp.png',
    isPublished: true,
  },
  {
    level: 'FORTSÆTTER',
    title: 'Avanceret kursus i Martinus Åndsvidenskab',
    dateTime: 'Oplysning følger',
    price: 'Oplysning følger',
    location: 'Oplysning følger',
    address: 'Oplysning følger',
    description:
      "Dette kursus tilbyder en grundig og trinvis gennemgang af de vigtigste kosmiske analyser. Med afsæt i Martinus tanker og Per Bruus-Jensens metodik forklares begreberne ud fra en naturvidenskabelig vinkel. Vi følger en 'abstraktionsmodel', der guider dig sikkert fra det konkrete til det abstrakte.",
    highlights: [],
    imageUrl: 'https://res.cloudinary.com/duoz7qnsj/image/upload/v1775196650/WebBillede-3_wtyogw.png',
    isPublished: true,
  },
];

export interface CourseValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  sanitized: CourseFormInput;
}

export function validateCourseInput(input: CourseFormInput): CourseValidationResult {
  const errors: Record<string, string> = {};

  const level = input.level.trim();
  const title = input.title.trim();
  const dateTime = input.dateTime.trim();
  const price = input.price.trim();
  const location = input.location.trim();
  const address = input.address.trim();
  const description = input.description.trim();
  const imageUrl = input.imageUrl.trim();
  const sortOrder = Number.isFinite(input.sortOrder)
    ? Math.max(COURSE_LIMITS.sortOrder.min, Math.min(COURSE_LIMITS.sortOrder.max, Math.round(input.sortOrder)))
    : 0;

  if (level.length < COURSE_LIMITS.level.min) {
    errors.level = 'Angiv venligst niveau (f.eks. BEGYNDER eller FORTSÆTTER).';
  } else if (level.length > COURSE_LIMITS.level.max) {
    errors.level = `Niveau må højst være ${COURSE_LIMITS.level.max} tegn.`;
  }

  if (title.length < COURSE_LIMITS.title.min) {
    errors.title = 'Angiv venligst en kursustitel.';
  } else if (title.length > COURSE_LIMITS.title.max) {
    errors.title = `Titlen må højst være ${COURSE_LIMITS.title.max} tegn.`;
  }

  if (dateTime.length < COURSE_LIMITS.dateTime.min) {
    errors.dateTime = 'Angiv venligst dato og tid (eller "Oplysning følger").';
  } else if (dateTime.length > COURSE_LIMITS.dateTime.max) {
    errors.dateTime = `Dato og tid må højst være ${COURSE_LIMITS.dateTime.max} tegn.`;
  }

  if (price.length < COURSE_LIMITS.price.min) {
    errors.price = 'Angiv venligst pris (f.eks. "Gratis" eller "Oplysning følger").';
  } else if (price.length > COURSE_LIMITS.price.max) {
    errors.price = `Pris må højst være ${COURSE_LIMITS.price.max} tegn.`;
  }

  if (location.length < COURSE_LIMITS.location.min) {
    errors.location = 'Angiv venligst sted eller by.';
  } else if (location.length > COURSE_LIMITS.location.max) {
    errors.location = `Sted må højst være ${COURSE_LIMITS.location.max} tegn.`;
  }

  if (address.length < COURSE_LIMITS.address.min) {
    errors.address = 'Angiv venligst adresse (eller "Oplysning følger").';
  } else if (address.length > COURSE_LIMITS.address.max) {
    errors.address = `Adresse må højst være ${COURSE_LIMITS.address.max} tegn.`;
  }

  if (description.length < COURSE_LIMITS.description.min) {
    errors.description = 'Angiv venligst en beskrivelse af kurset.';
  } else if (description.length > COURSE_LIMITS.description.max) {
    errors.description = `Beskrivelsen må højst være ${COURSE_LIMITS.description.max} tegn.`;
  }

  if (imageUrl.length < COURSE_LIMITS.imageUrl.min) {
    errors.imageUrl = 'Vælg et billede eller indsæt en gyldig HTTPS billede-URL.';
  } else if (imageUrl.length > COURSE_LIMITS.imageUrl.max) {
    errors.imageUrl = `Billede-URL må højst være ${COURSE_LIMITS.imageUrl.max} tegn.`;
  } else if (!COURSE_LIMITS.imageUrl.pattern.test(imageUrl)) {
    errors.imageUrl = 'Billede-URL skal starte med https://';
  }

  const sanitizedHighlights: CourseHighlight[] = [];
  if (input.highlights.length > COURSE_LIMITS.highlightsMaxItems) {
    errors.highlights = `Der kan højst tilføjes ${COURSE_LIMITS.highlightsMaxItems} hovedtemaer.`;
  }

  input.highlights.forEach((item, index) => {
    const hTitle = item.title.trim();
    const hText = item.text.trim();
    if (!hTitle && !hText) {
      return;
    }
    if (hTitle.length < COURSE_LIMITS.highlightTitle.min || hTitle.length > COURSE_LIMITS.highlightTitle.max) {
      errors[`highlight_${index}`] = `Punkt ${index + 1}: Overskrift skal være mellem 1 og ${COURSE_LIMITS.highlightTitle.max} tegn.`;
    } else if (hText.length < COURSE_LIMITS.highlightText.min || hText.length > COURSE_LIMITS.highlightText.max) {
      errors[`highlight_${index}`] = `Punkt ${index + 1}: Beskrivelse skal være mellem 1 og ${COURSE_LIMITS.highlightText.max} tegn.`;
    } else {
      sanitizedHighlights.push({ title: hTitle, text: hText });
    }
  });

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      level,
      title,
      dateTime,
      price,
      location,
      address,
      description,
      highlights: sanitizedHighlights.slice(0, COURSE_LIMITS.highlightsMaxItems),
      imageUrl,
      isPublished: Boolean(input.isPublished),
      sortOrder,
    },
  };
}
