import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, ArrowRight, CheckCircle2, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { submitCourseRegistration } from '../services/registrations';
import { REGISTRATION_LIMITS, validateRegistrationInput } from '../types/registration';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  courseTitle: string;
  courseDate: string;
}

interface MathChallenge {
  a: number;
  b: number;
  answer: number;
}

function generateMathChallenge(): MathChallenge {
  const a = Math.floor(Math.random() * 8) + 2; // 2..9
  const b = Math.floor(Math.random() * 8) + 1; // 1..8
  return { a, b, answer: a + b };
}

const MIN_HUMAN_FILL_MS = 1500;
const SUBMIT_COOLDOWN_MS = 15000;

export function RegistrationModal({
  isOpen,
  onClose,
  courseId,
  courseTitle,
  courseDate,
}: RegistrationModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  // Anti-spam controls
  const [honeypot, setHoneypot] = useState('');
  const [challenge, setChallenge] = useState<MathChallenge>(() => generateMathChallenge());
  const [challengeInput, setChallengeInput] = useState('');
  const openedAtRef = useRef<number>(Date.now());
  const lastSubmittedAtRef = useRef<number>(0);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedDetails, setConfirmedDetails] = useState<{
    name: string;
    email: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      openedAtRef.current = Date.now();
      setChallenge(generateMathChallenge());
      setChallengeInput('');
      setHoneypot('');
      setErrors({});
      setSubmitError(null);
      setConfirmedDetails(null);
    }
  }, [isOpen, courseId]);

  const clearFieldError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const resetAndClose = () => {
    if (submitting) return;
    setName('');
    setEmail('');
    setPhone('');
    setNote('');
    setConsentAccepted(false);
    setChallengeInput('');
    setHoneypot('');
    setErrors({});
    setSubmitError(null);
    setConfirmedDetails(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    // 1. Silent honeypot check — reject bots without revealing mechanism
    if (honeypot.trim().length > 0) {
      setConfirmedDetails({ name: name.trim() || 'Deltager', email: email.trim() });
      return;
    }

    // 2. Minimum human fill-time & anti-flood cooldown
    const now = Date.now();
    if (now - openedAtRef.current < MIN_HUMAN_FILL_MS) {
      setSubmitError('Vent et kort øjeblik og prøv at sende tilmeldingen igen.');
      return;
    }
    if (lastSubmittedAtRef.current > 0 && now - lastSubmittedAtRef.current < SUBMIT_COOLDOWN_MS) {
      setSubmitError('Du har netop sendt en tilmelding. Vent et par sekunder før du prøver igen.');
      return;
    }

    // 3. Validate all fields against Firestore schema bounds
    const validation = validateRegistrationInput({
      courseId,
      courseTitle,
      courseDate,
      name,
      email,
      phone,
      note,
      consentAccepted,
    });

    const nextErrors: Record<string, string> = { ...validation.errors };

    // 4. Verify arithmetic human check
    const parsedAnswer = Number.parseInt(challengeInput.trim(), 10);
    if (!Number.isFinite(parsedAnswer) || parsedAnswer !== challenge.answer) {
      nextErrors.challenge = 'Forkert svar på regnestykket. Prøv venligst igen.';
      setChallenge(generateMathChallenge());
      setChallengeInput('');
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await submitCourseRegistration(validation.sanitized);
      lastSubmittedAtRef.current = Date.now();
      setConfirmedDetails({
        name: validation.sanitized.name,
        email: validation.sanitized.email,
      });
      setName('');
      setEmail('');
      setPhone('');
      setNote('');
      setConsentAccepted(false);
      setChallengeInput('');
    } catch {
      setSubmitError(
        'Tilmeldingen kunne desværre ikke gemmes lige nu. Tjek din internetforbindelse og prøv igen.',
      );
      setChallenge(generateMathChallenge());
      setChallengeInput('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={resetAndClose}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto my-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="registration-modal-title"
          >
            <button
              type="button"
              onClick={resetAndClose}
              disabled={submitting}
              className="absolute top-5 right-5 p-2 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
              aria-label="Luk tilmeldingsvindue"
            >
              <X className="w-5 h-5 text-slate-400" />
            </button>

            {confirmedDetails ? (
              <div className="p-8 md:p-10 text-center">
                <div className="w-14 h-14 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center mx-auto mb-5">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <span className="text-brand text-xs font-semibold tracking-widest uppercase mb-2 block">
                  TILMELDING MODTAGET
                </span>
                <h3
                  id="registration-modal-title"
                  className="text-2xl font-bold text-slate-900 mb-3"
                >
                  Tak for din tilmelding, {confirmedDetails.name}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  Vi har registreret din tilmelding til{' '}
                  <span className="font-semibold text-slate-900">{courseTitle}</span> ({courseDate}
                  ). Kenneth kontakter dig på{' '}
                  <span className="font-medium text-slate-900">{confirmedDetails.email}</span> med
                  praktiske oplysninger.
                </p>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="bg-brand hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer"
                >
                  Luk vindue
                </button>
              </div>
            ) : (
              <div className="p-7 md:p-9">
                <span className="text-brand text-xs font-semibold tracking-widest uppercase mb-2 block">
                  TILMELDING
                </span>
                <h3
                  id="registration-modal-title"
                  className="text-2xl font-bold text-slate-900 pr-8 mb-1"
                >
                  {courseTitle}
                </h3>
                <p className="text-sm text-slate-500 mb-6">{courseDate}</p>

                {submitError && (
                  <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  {/* Invisible honeypot field */}
                  <div
                    aria-hidden="true"
                    className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden"
                  >
                    <label htmlFor="reg-website">Website</label>
                    <input
                      id="reg-website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-sm font-medium text-slate-700 mb-1"
                    >
                      Fulde navn <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="reg-name"
                      required
                      type="text"
                      maxLength={REGISTRATION_LIMITS.name.max}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        clearFieldError('name');
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition-all text-sm"
                      placeholder="f.eks. Ida Jensen"
                    />
                    {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        E-mailadresse <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="reg-email"
                        required
                        type="email"
                        maxLength={REGISTRATION_LIMITS.email.max}
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          clearFieldError('email');
                        }}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition-all text-sm"
                        placeholder="din@email.dk"
                      />
                      {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                    </div>

                    <div>
                      <label
                        htmlFor="reg-phone"
                        className="block text-sm font-medium text-slate-700 mb-1"
                      >
                        Telefonnummer <span className="text-slate-400 font-normal">(valgfrit)</span>
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        maxLength={REGISTRATION_LIMITS.phone.max}
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          clearFieldError('phone');
                        }}
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition-all text-sm"
                        placeholder="f.eks. +45 12 34 56 78"
                      />
                      {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="reg-note" className="text-sm font-medium text-slate-700">
                        Kommentar eller spørgsmål{' '}
                        <span className="text-slate-400 font-normal">(valgfrit)</span>
                      </label>
                      <span className="text-xs text-slate-400 tabular-nums">
                        {note.length}/{REGISTRATION_LIMITS.note.max}
                      </span>
                    </div>
                    <textarea
                      id="reg-note"
                      rows={3}
                      maxLength={REGISTRATION_LIMITS.note.max}
                      value={note}
                      onChange={(e) => {
                        setNote(e.target.value);
                        clearFieldError('note');
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none transition-all text-sm leading-relaxed"
                      placeholder="Skriv gerne hvis du har spørgsmål til kurset..."
                    />
                    {errors.note && <p className="text-xs text-red-600 mt-1">{errors.note}</p>}
                  </div>

                  {/* Simple arithmetic anti-bot verification */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <label
                        htmlFor="reg-challenge"
                        className="text-xs font-medium text-slate-700 inline-flex items-center gap-1.5"
                      >
                        <ShieldCheck className="w-4 h-4 text-brand shrink-0" />
                        Sikkerhedstjek: Hvad er{' '}
                        <span className="font-bold text-slate-900 tabular-nums">
                          {challenge.a} + {challenge.b}
                        </span>
                        ?
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setChallenge(generateMathChallenge());
                          setChallengeInput('');
                          clearFieldError('challenge');
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                        aria-label="Nyt regnestykke"
                        title="Nyt regnestykke"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      id="reg-challenge"
                      required
                      inputMode="numeric"
                      type="text"
                      maxLength={4}
                      value={challengeInput}
                      onChange={(e) => {
                        setChallengeInput(e.target.value);
                        clearFieldError('challenge');
                      }}
                      className="w-28 px-3 py-2 rounded-lg border border-slate-200 bg-white focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none text-sm tabular-nums"
                      placeholder="Svar"
                    />
                    {errors.challenge && (
                      <p className="text-xs text-red-600 mt-1.5">{errors.challenge}</p>
                    )}
                  </div>

                  {/* Explicit GDPR consent */}
                  <div>
                    <label className="flex items-start gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={consentAccepted}
                        onChange={(e) => {
                          setConsentAccepted(e.target.checked);
                          clearFieldError('consentAccepted');
                        }}
                        className="mt-0.5 w-4 h-4 rounded border-slate-300 text-brand focus:ring-brand cursor-pointer shrink-0"
                      />
                      <span className="text-xs text-slate-600 leading-relaxed">
                        Jeg accepterer{' '}
                        <a
                          href="#vilkaar"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-brand font-medium hover:underline"
                        >
                          vilkårene
                        </a>{' '}
                        og giver samtykke til, at Vivforto gemmer mine kontaktoplysninger med
                        henblik på denne kursustilmelding og praktisk information om kurset, jf.{' '}
                        <a
                          href="#privatlivspolitik"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-brand font-medium hover:underline"
                        >
                          privatlivspolitikken
                        </a>
                        .
                      </span>
                    </label>
                    {errors.consentAccepted && (
                      <p className="text-xs text-red-600 mt-1">{errors.consentAccepted}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-brand hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer mt-2"
                  >
                    {submitting ? 'Sender tilmelding...' : 'Send tilmelding'}
                    {!submitting && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
