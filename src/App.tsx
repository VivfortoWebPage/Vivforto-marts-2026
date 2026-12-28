/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, Mail, Youtube, X, Menu, AlertCircle, LogOut } from "lucide-react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { CourseCard } from "./components/CourseCard";
import { AdminView } from "./components/AdminView";
import { RegistrationModal } from "./components/RegistrationModal";
import { PrivacyPolicyView } from "./components/PrivacyPolicyView";
import { TermsView } from "./components/TermsView";
import { YouTubeVideoCard } from "./components/YouTubeVideoCard";
import { subscribePublishedCourses } from "./services/courses";
import {
  fetchPublishedVideos,
  getCachedPublishedVideos,
  prefetchPublishedVideos,
} from "./services/videos";
import { Course } from "./types/course";
import { VideoItem } from "./types/video";

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <span className="text-brand text-xs font-semibold tracking-widest uppercase mb-4 block">
    {children}
  </span>
);

type ViewType = 'forside' | 'kurser' | 'om' | 'videoer' | 'admin' | 'privatlivspolitik' | 'vilkaar';

function getViewFromHash(): ViewType {
  if (typeof window === 'undefined') return 'forside';
  const hash = window.location.hash;
  if (hash === '#videoer') return 'videoer';
  if (hash === '#kurser' || hash === '#kursus') return 'kurser';
  if (hash === '#om') return 'om';
  if (hash === '#admin') return 'admin';
  if (hash === '#privatlivspolitik') return 'privatlivspolitik';
  if (hash === '#vilkaar') return 'vilkaar';
  return 'forside';
}

function AppContent() {
  const { isAdmin, logout, authBusy } = useAuth();
  const [modalConfig, setModalConfig] = useState({
    isOpen: false,
    courseId: "",
    courseTitle: "",
    courseDate: "",
  });
  const [currentView, setCurrentView] = useState<ViewType>(() => getViewFromHash());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [publishedCourses, setPublishedCourses] = useState<Course[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState<string | null>(null);

  const [publishedVideos, setPublishedVideos] = useState<VideoItem[]>(
    () => getCachedPublishedVideos() ?? [],
  );
  const [videosLoading, setVideosLoading] = useState(
    () => getCachedPublishedVideos() === null,
  );
  const [videosError, setVideosError] = useState<string | null>(null);

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentView(getViewFromHash());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => {
    if (currentView !== 'kurser') return;
    setCoursesLoading(true);
    setCoursesError(null);
    const unsubscribe = subscribePublishedCourses(
      (courses) => {
        setPublishedCourses(courses);
        setCoursesLoading(false);
      },
      () => {
        setCoursesError("Kunne ikke hente kurser lige nu. Prøv venligst at genindlæse siden.");
        setCoursesLoading(false);
      },
    );
    return unsubscribe;
  }, [currentView]);

  // Warm the videos cache in the background shortly after initial page load
  useEffect(() => {
    const timer = window.setTimeout(() => {
      prefetchPublishedVideos();
    }, 600);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (currentView !== 'videoer') return;
    let active = true;

    const cached = getCachedPublishedVideos();
    if (cached !== null) {
      setPublishedVideos(cached);
      setVideosLoading(false);
    } else {
      setVideosLoading(true);
    }
    setVideosError(null);

    fetchPublishedVideos(true)
      .then((videos) => {
        if (!active) return;
        setPublishedVideos(videos);
        setVideosLoading(false);
      })
      .catch(() => {
        if (!active) return;
        if (getCachedPublishedVideos() === null) {
          setVideosError("Kunne ikke hente videoer lige nu. Prøv venligst at genindlæse siden.");
        }
        setVideosLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentView]);

  const openModal = (courseId: string, courseTitle: string, courseDate: string) => {
    setModalConfig({ isOpen: true, courseId, courseTitle, courseDate });
  };

  const navigateTo = (view: ViewType) => {
    setCurrentView(view);
    setMobileMenuOpen(false);
    window.location.hash = view;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <RegistrationModal
        isOpen={modalConfig.isOpen}
        onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
        courseId={modalConfig.courseId}
        courseTitle={modalConfig.courseTitle}
        courseDate={modalConfig.courseDate}
      />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md z-50 border-b border-slate-100">
        {currentView === 'admin' ? (
          <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between gap-8">
            <div className="flex items-center gap-2 shrink-0">
              <img 
                src="https://res.cloudinary.com/duoz7qnsj/image/upload/v1775205367/Logo_kxswjc.png" 
                alt="Vivforto Logo" 
                className="h-10 w-auto"
                referrerPolicy="no-referrer"
              />
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={logout}
                disabled={authBusy}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-4 h-4" />
                Log ud
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
              <button onClick={() => navigateTo('forside')} className="flex items-center gap-2 cursor-pointer">
                <img 
                  src="https://res.cloudinary.com/duoz7qnsj/image/upload/v1775205367/Logo_kxswjc.png" 
                  alt="Vivforto Logo" 
                  className="h-10 w-auto"
                  referrerPolicy="no-referrer"
                />
              </button>

              {/* Desktop Navigation */}
              <nav className="hidden md:flex items-center gap-8">
                <button 
                  onClick={() => navigateTo('forside')} 
                  className={`font-medium transition-colors cursor-pointer ${currentView === 'forside' ? 'text-brand font-semibold' : 'text-slate-600 hover:text-brand'}`}
                >
                  Forside
                </button>
                <button 
                  onClick={() => navigateTo('kurser')} 
                  className={`font-medium transition-colors cursor-pointer ${currentView === 'kurser' ? 'text-brand font-semibold' : 'text-slate-600 hover:text-brand'}`}
                >
                  Kurser
                </button>
                <button 
                  onClick={() => navigateTo('om')} 
                  className={`font-medium transition-colors cursor-pointer ${currentView === 'om' ? 'text-brand font-semibold' : 'text-slate-600 hover:text-brand'}`}
                >
                  Om
                </button>
                <button 
                  onClick={() => navigateTo('videoer')} 
                  onMouseEnter={prefetchPublishedVideos}
                  onFocus={prefetchPublishedVideos}
                  className={`font-medium transition-colors cursor-pointer ${currentView === 'videoer' ? 'text-brand font-semibold' : 'text-slate-600 hover:text-brand'}`}
                >
                  Videoer
                </button>
              </nav>

              {/* Mobile Menu Button */}
              <button 
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 text-slate-700 hover:text-brand transition-colors cursor-pointer rounded-lg hover:bg-slate-50"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>

            {/* Mobile Navigation Dropdown */}
            <AnimatePresence>
              {mobileMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="md:hidden bg-white border-b border-slate-100 overflow-hidden px-6 py-4 flex flex-col gap-2 shadow-lg"
                >
                  <button 
                    onClick={() => navigateTo('forside')} 
                    className={`text-left py-2 px-3 rounded-lg font-medium transition-colors cursor-pointer ${currentView === 'forside' ? 'text-brand bg-brand/5 font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-brand'}`}
                  >
                    Forside
                  </button>
                  <button 
                    onClick={() => navigateTo('kurser')} 
                    className={`text-left py-2 px-3 rounded-lg font-medium transition-colors cursor-pointer ${currentView === 'kurser' ? 'text-brand bg-brand/5 font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-brand'}`}
                  >
                    Kurser
                  </button>
                  <button 
                    onClick={() => navigateTo('om')} 
                    className={`text-left py-2 px-3 rounded-lg font-medium transition-colors cursor-pointer ${currentView === 'om' ? 'text-brand bg-brand/5 font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-brand'}`}
                  >
                    Om
                  </button>
                  <button 
                    onClick={() => navigateTo('videoer')} 
                    className={`text-left py-2 px-3 rounded-lg font-medium transition-colors cursor-pointer ${currentView === 'videoer' ? 'text-brand bg-brand/5 font-semibold' : 'text-slate-600 hover:bg-slate-50 hover:text-brand'}`}
                  >
                    Videoer
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </header>

      <main className="flex-grow pt-20 flex flex-col">
        {currentView === 'forside' ? (
          <section className="py-16 lg:py-24">
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-12 items-center"
            >
              <div>
                <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold text-slate-900 leading-tight mb-8 break-words">
                  Udforsk Martinus Åndsvidenskab
                </h1>
                <p className="text-xl text-slate-600 mb-8 leading-relaxed">
                  Naturvidenskab møder åndsvidenskab
                </p>
                <p className="text-lg text-slate-500 mb-10 leading-relaxed max-w-lg">
                  Har du en dyb interesse for naturvidenskab, men samtidig mærker en nysgerrighed efter, hvad der ligger ud over den fysiske verden? Så er du kommet til det rette sted. Hos Vivforto kombinerer vi det bedste fra de to verdener.
                </p>
              </div>
              <div>
                <img 
                  src="https://res.cloudinary.com/duoz7qnsj/image/upload/v1775152480/WebBillede-1_zjyhfs.jpg" 
                  alt="Vivforto - Mælkebøtte bryder gennem asfalt" 
                  className="rounded-3xl shadow-2xl w-full aspect-[4/3] object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
            </motion.div>
          </section>
        ) : currentView === 'kurser' ? (
          <section className="py-16 lg:py-24">
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="max-w-7xl mx-auto px-6"
            >
              <div className="text-center mb-20">
                <SectionLabel>VIVFORTOS KURSER</SectionLabel>
                <h1 className="text-4xl lg:text-5xl font-bold text-slate-900">Kurser på flere niveauer</h1>
              </div>

              {coursesError ? (
                <div className="max-w-xl mx-auto text-center py-12 px-6 rounded-2xl border border-slate-200 bg-slate-50">
                  <AlertCircle className="w-7 h-7 text-red-500 mx-auto mb-3" />
                  <p className="text-slate-700 font-medium mb-4">{coursesError}</p>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="text-sm font-medium text-brand hover:underline cursor-pointer"
                  >
                    Genindlæs siden
                  </button>
                </div>
              ) : coursesLoading ? (
                <div className="space-y-24">
                  {[0, 1].map((idx) => (
                    <div key={idx} className="grid lg:grid-cols-2 gap-16 items-center animate-pulse">
                      <div
                        className={`rounded-3xl bg-slate-200 w-full aspect-video ${
                          idx % 2 === 1 ? 'order-1 lg:order-2' : ''
                        }`}
                      />
                      <div className={`space-y-4 ${idx % 2 === 1 ? 'order-2 lg:order-1' : ''}`}>
                        <div className="h-3 w-24 bg-slate-200 rounded" />
                        <div className="h-9 w-3/4 bg-slate-200 rounded" />
                        <div className="grid grid-cols-2 gap-4 py-3">
                          <div className="h-4 bg-slate-100 rounded" />
                          <div className="h-4 bg-slate-100 rounded" />
                          <div className="h-4 bg-slate-100 rounded" />
                          <div className="h-4 bg-slate-100 rounded" />
                        </div>
                        <div className="h-20 bg-slate-100 rounded" />
                        <div className="h-11 w-32 bg-slate-200 rounded-lg" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : publishedCourses.length === 0 ? (
                <div className="max-w-xl mx-auto text-center py-14 px-6 rounded-2xl border border-slate-200 bg-slate-50/70">
                  <h2 className="text-xl font-bold text-slate-900 mb-3">
                    Ingen planlagte kurser lige nu
                  </h2>
                  <p className="text-slate-600 leading-relaxed mb-6">
                    Der er i øjeblikket ingen offentliggjorte kurser på listen. Kontakt os gerne på{' '}
                    <span className="font-medium text-slate-800">kenneth@vivforto.dk</span> for at høre om kommende hold.
                  </p>
                  {isAdmin && (
                    <a
                      href="#admin"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-brand hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium inline-flex items-center gap-2 transition-colors"
                    >
                      Gå til Admin for at oprette eller importere kurser <ArrowRight className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ) : (
                publishedCourses.map((course, idx) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    index={idx}
                    isLast={idx === publishedCourses.length - 1}
                    onRegister={openModal}
                  />
                ))
              )}
            </motion.div>
          </section>
        ) : currentView === 'admin' ? (
          <AdminView />
        ) : currentView === 'privatlivspolitik' ? (
          <PrivacyPolicyView
            onNavigateHome={() => navigateTo('forside')}
            onNavigateCourses={() => navigateTo('kurser')}
          />
        ) : currentView === 'vilkaar' ? (
          <TermsView
            onNavigateHome={() => navigateTo('forside')}
            onNavigateCourses={() => navigateTo('kurser')}
            onNavigatePrivacy={() => navigateTo('privatlivspolitik')}
          />
        ) : currentView === 'om' ? (
          <section className="py-16 lg:py-24">
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="max-w-7xl mx-auto px-6"
            >
              <div className="text-center mb-20">
                <SectionLabel>BAG OM VIVFORTO</SectionLabel>
                <h1 className="text-4xl lg:text-5xl font-bold text-slate-900">Hvad er Vivforto?</h1>
              </div>
              
              <div className="grid lg:grid-cols-2 gap-16 items-center mb-32">
                <img 
                  src="https://res.cloudinary.com/duoz7qnsj/image/upload/v1775197107/WebBillede-4_skioni.jpg" 
                  alt="Hvad er Vivforto?" 
                  className="rounded-3xl shadow-xl w-full aspect-video object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="space-y-6 text-slate-600 leading-relaxed">
                  <p>
                    Vivforto er etableret med det formål at formidle Martinus' åndsvidenskab til naturvidenskabeligt interesserede ved at skære unødvendig kompleksitet væk. Virksomhedens mission er at bygge bro mellem naturvidenskab og åndsvidenskab gennem en letforståelig og pædagogisk formidlingsmetode, så denne visdom ikke blot forbliver teoretisk, men kan anvendes i praksis i en nutidig kontekst.
                  </p>
                  <p>
                    Visionen bag er at skabe inspirerende fysiske kurser med fokus på nærvær og fællesskab, hvor teorien, gennem stærke pædagogiske principper, omsættes til en håndgribelig forståelse af livets principper, der støtter den enkeltes personlige udvikling.
                  </p>
                </div>
              </div>

              {/* Video Section */}
              <div className="mb-32">
                <div className="text-center mb-12">
                  <SectionLabel>SE MERE</SectionLabel>
                  <h2 className="text-4xl font-bold">Introduktion til Vivforto</h2>
                </div>
                <div className="max-w-3xl mx-auto">
                  <div className="relative rounded-3xl overflow-hidden shadow-2xl aspect-video bg-slate-900">
                    <iframe 
                      className="absolute inset-0 w-full h-full"
                      src="https://www.youtube.com/embed/IIslA5y3VQw" 
                      title="YouTube video player" 
                      frameBorder="0" 
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                      referrerPolicy="strict-origin-when-cross-origin" 
                      allowFullScreen
                    ></iframe>
                  </div>
                </div>
              </div>

              {/* Teacher Section */}
              <div className="grid lg:grid-cols-2 gap-16 items-center mb-32">
                <div className="space-y-6 text-slate-600 leading-relaxed">
                  <p>
                    Vivfortos underviser er Kenneth Starup Ibsen, der i mere end 30 år har beskæftiget sig intenst med Martinus' åndsvidenskab. Denne dybe interesse har ført til en solid baggrund og en stor viden, som han formidler med en naturlig sans for pædagogik og klarhed.
                  </p>
                  <p>
                    Han er en velkendt skikkelse i miljøet og har holdt foredrag på både Martinus Institut i København og Martinus Center i Klint. Tidligere har han også været en del af rådet i Martinus-sagen.
                  </p>
                  <p>
                    Kenneth er særligt god til at beskrive essensen i Martinus' åndsvidenskab på en konkret og logisk måde, der taler til den moderne tænker. Han har en særlig forkærlighed for Per Bruus-Jensens systematik, som han anser for at være en effektiv metode til at gøre det komplekse stof let at tilgå.
                  </p>
                </div>
                <img 
                  src="https://res.cloudinary.com/duoz7qnsj/image/upload/v1775197480/WebBillede-5_f2zh10.png" 
                  alt="Underviser Kenneth Starup Ibsen" 
                  className="rounded-3xl shadow-xl w-full aspect-video object-contain bg-slate-100"
                  referrerPolicy="no-referrer"
                />
              </div>

              {/* Inspiration Section */}
              <div className="pt-16 border-t border-slate-100">
                <div className="text-center mb-20">
                  <SectionLabel>INSPIRATIONSKILDER</SectionLabel>
                  <h2 className="text-4xl lg:text-5xl font-bold text-slate-900">Martinus og Per Bruus-Jensen</h2>
                </div>

                <div className="grid lg:grid-cols-2 gap-16 items-center mb-32">
                  <img 
                    src="https://res.cloudinary.com/duoz7qnsj/image/upload/v1775198612/WebBillede-61_d994kd.jpg" 
                    alt="Martinus" 
                    className="rounded-3xl shadow-xl w-full aspect-video object-contain bg-slate-100"
                    referrerPolicy="no-referrer"
                  />
                  <div className="space-y-6 text-slate-600 leading-relaxed">
                    <p>
                      Martinus (1890–1981) voksede op under beskedne kår som plejebarn i den nordjyske by Sindal og havde kun en kort skolegang bag sig. Efter i sine yngre år at have arbejdet som blandt andet mejerist, vagtmand og postbud, oplevede han i 1921 som 30-årig en skelsættende "kosmisk indvielse" under en meditation. Denne oplevelse gav ham indsigt i den åndelige verden og overbeviste ham om, at alt liv dybest set er styret af kærlighed.
                    </p>
                    <p>
                      Resten af sit liv dedikerede han til utrætteligt at formulere og nedskrive et optimistisk og åndsvidenskabeligt verdensbillede. Han forfattede en lang række bøger, hvoraf hans hovedværk er Livets Bog i syv bind.
                    </p>
                  </div>
                </div>

                <div className="grid lg:grid-cols-2 gap-16 items-center">
                  <div className="space-y-6 text-slate-600 leading-relaxed order-2 lg:order-1">
                    <p>
                      Per Bruus-Jensen (1932–2022) var elev hos Martinus i en tiårig periode fra 1958 til 1968. I løbet af denne tid modtog han eneundervisning og fik en dybdegående indsigt i Martinus' tænkning.
                    </p>
                    <p>
                      Under elevtiden besvarede Martinus Pers mange spørgsmål, især om kosmologiens forenelighed med naturvidenskaben. I 1959 fik Per til opgave at udarbejde et korrespondancekursus, der systematisk fremstillede Martinus' verdensbillede. Dette førte til udviklingen af en række nye begreber, som i sidste ende resulterede i Pers hovedværk i fire bind, også kaldet "X-bøgerne".
                    </p>
                  </div>
                  <img 
                    src="https://res.cloudinary.com/duoz7qnsj/image/upload/v1775199015/WebBillede-71_brqkh2.jpg" 
                    alt="Per Bruus-Jensen" 
                    className="rounded-3xl shadow-xl w-full aspect-video object-contain bg-slate-100 order-1 lg:order-2"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            </motion.div>
          </section>
        ) : (
          <section className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="mb-12 text-center lg:text-left">
                <SectionLabel>VIDEOER</SectionLabel>
                <h1 className="text-4xl lg:text-5xl font-bold text-slate-900 mb-4">
                  Lær om livet
                </h1>
                <p className="text-lg text-slate-600 max-w-2xl leading-relaxed">
                  Udforsk de seneste videoer og oplæg om Martinus Åndsvidenskab og brobygningen til naturvidenskab.
                </p>
              </div>

              {videosError ? (
                <div className="max-w-xl mx-auto text-center py-12 px-6 rounded-2xl border border-slate-200 bg-slate-50">
                  <AlertCircle className="w-7 h-7 text-red-500 mx-auto mb-3" />
                  <p className="text-slate-700 font-medium mb-4">{videosError}</p>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="text-sm font-medium text-brand hover:underline cursor-pointer"
                  >
                    Genindlæs siden
                  </button>
                </div>
              ) : videosLoading ? (
                <div className="flex flex-col gap-10 max-w-4xl mx-auto">
                  {[0, 1].map((idx) => (
                    <div
                      key={idx}
                      className="bg-white rounded-3xl p-6 shadow-xl border border-slate-100 animate-pulse"
                    >
                      <div className="rounded-2xl aspect-video bg-slate-200 mb-6" />
                      <div className="h-7 w-2/3 bg-slate-200 rounded mb-3" />
                      <div className="h-4 w-full bg-slate-100 rounded mb-6" />
                      <div className="pt-4 border-t border-slate-100">
                        <div className="h-4 w-32 bg-slate-100 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : publishedVideos.length === 0 ? (
                <div className="max-w-xl mx-auto text-center py-14 px-6 rounded-2xl border border-slate-200 bg-slate-50/70">
                  <h2 className="text-xl font-bold text-slate-900 mb-3">
                    Ingen videoer offentliggjort lige nu
                  </h2>
                  <p className="text-slate-600 leading-relaxed mb-6">
                    Der er i øjeblikket ingen videoer på listen. Kig forbi igen snart eller besøg vores YouTube-kanal.
                  </p>
                  {isAdmin && (
                    <a
                      href="#admin"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-brand hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium inline-flex items-center gap-2 transition-colors"
                    >
                      Gå til Admin for at tilføje eller importere videoer <ArrowRight className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-10 max-w-4xl mx-auto">
                  {publishedVideos.map((video, idx) => (
                    <YouTubeVideoCard key={video.id} video={video} priority={idx < 2} />
                  ))}
                </div>
              )}
            </motion.div>
          </section>
        )}
      </main>

      {/* Footer */}
      {currentView !== 'admin' && (
        <footer className="bg-slate-900 text-white py-20 mt-auto">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid md:grid-cols-3 gap-12 mb-16">
              <div>
                <button onClick={() => navigateTo('forside')} className="flex items-center gap-2 mb-4 cursor-pointer">
                  <img 
                    src="https://res.cloudinary.com/duoz7qnsj/image/upload/v1775205367/Logo_kxswjc.png" 
                    alt="Vivforto Logo" 
                    className="h-10 w-auto brightness-0 invert"
                    referrerPolicy="no-referrer"
                  />
                </button>
                <p className="text-slate-400">Viden om livet</p>
              </div>
              
              <div>
                <h4 className="text-lg font-bold mb-6">Navigation</h4>
                <ul className="space-y-4 text-slate-400">
                  <li>
                    <button onClick={() => navigateTo('forside')} className="hover:text-white transition-colors cursor-pointer">
                      Forside
                    </button>
                  </li>
                  <li>
                    <button onClick={() => navigateTo('kurser')} className="hover:text-white transition-colors cursor-pointer">
                      Kurser
                    </button>
                  </li>
                  <li>
                    <button onClick={() => navigateTo('om')} className="hover:text-white transition-colors cursor-pointer">
                      Om
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => navigateTo('videoer')}
                      onMouseEnter={prefetchPublishedVideos}
                      onFocus={prefetchPublishedVideos}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      Videoer
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="text-lg font-bold mb-6">Kontakt</h4>
                <ul className="space-y-4 text-slate-400">
                  <li className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    <button 
                      onClick={() => {
                        const user = "kenneth";
                        const domain = "vivforto.dk";
                        window.open(`mailto:${user}@${domain}`, '_blank');
                      }}
                      className="hover:text-white transition-colors cursor-pointer text-left"
                    >
                      kenneth@vivforto.dk
                    </button>
                  </li>
                  <li>CVR: 39676885</li>
                  <li className="flex items-center gap-2">
                    <Youtube className="w-4 h-4" />
                    <a href="https://youtu.be/IIslA5y3VQw" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">YouTube</a>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-slate-500">
              <p>© 2024 Vivforto. Alle rettigheder forbeholdes.</p>
              <div className="flex items-center gap-8">
                <button
                  type="button"
                  onClick={() => navigateTo('privatlivspolitik')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Privatlivspolitik
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('vilkaar')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Vilkår
                </button>
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}
