import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Mail } from 'lucide-react';

interface TermsViewProps {
  onNavigateHome: () => void;
  onNavigateCourses: () => void;
  onNavigatePrivacy: () => void;
}

export function TermsView({
  onNavigateHome,
  onNavigateCourses,
  onNavigatePrivacy,
}: TermsViewProps) {
  return (
    <section className="py-16 lg:py-24 bg-white flex-grow">
      <motion.article
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="max-w-3xl mx-auto px-6"
      >
        {/* Header */}
        <header className="mb-12 pb-10 border-b border-slate-200">
          <span className="text-brand text-xs font-semibold tracking-widest uppercase mb-4 block">
            HANDELS- OG DELTAGELSESBETINGELSER
          </span>
          <h1 className="text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight mb-5 text-balance">
            Vilkår
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed mb-4">
            Her finder du de generelle vilkår for tilmelding til og deltagelse på kurser hos
            Vivforto samt brugen af hjemmesiden. Vilkårene er skrevet i et enkelt sprog, så du på
            forhånd ved, hvordan tilmelding, betaling, afbud og rettigheder fungerer.
          </p>
          <p className="text-xs text-slate-500">
            Senest opdateret: December 2026
          </p>
        </header>

        {/* Company Summary */}
        <div className="mb-12 p-6 md:p-7 rounded-2xl bg-slate-50 border border-slate-200">
          <h2 className="text-base font-bold text-slate-900 mb-3">
            Virksomhedsoplysninger
          </h2>
          <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Udbyder</dt>
              <dd className="font-medium text-slate-900">Vivforto v/ Kenneth Starup Ibsen</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">CVR-nummer</dt>
              <dd className="font-medium text-slate-900 tabular-nums">39676885</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">E-mail</dt>
              <dd className="font-medium text-slate-900">
                <a
                  href="mailto:kenneth@vivforto.dk"
                  className="text-brand hover:underline inline-flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  kenneth@vivforto.dk
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Hjemmeside</dt>
              <dd className="font-medium text-slate-900">vivforto.dk</dd>
            </div>
          </dl>
        </div>

        {/* Terms Sections */}
        <div className="space-y-10 text-slate-600 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900">
              1. Tilmelding og bekræftelse
            </h2>
            <p>
              Tilmelding til Vivfortos kurser foregår via tilmeldingsformularen på hjemmesiden.
              Når du sender formularen, registreres din forespørgsel om en plads på det valgte
              kursus.
            </p>
            <p>
              En kursustilmelding er først <span className="font-medium text-slate-900">bindende og endeligt bekræftet</span>,
              når Vivforto har sendt dig en skriftlig bekræftelse pr. e-mail, og betalingen er
              modtaget. Pladserne fordeles efter først-til-mølle-princippet.
            </p>
          </section>

          <section className="space-y-3 pt-8 border-t border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">
              2. Pris og betaling
            </h2>
            <p>
              Alle oplyste kursuspriser på hjemmesiden er i danske kroner (DKK) og{' '}
              <span className="font-medium text-slate-900">inkl. moms</span>. Hvad der er inkluderet
              i prisen (f.eks. undervisning, materiale eller forplejning) fremgår af den enkelte
              kursusbeskrivelse.
            </p>
            <p>
              Der betales ikke direkte på hjemmesiden ved tilmelding.{' '}
              <span className="font-medium text-slate-900">
                Oplysninger om betaling for et kursus udsendes til deltageren pr. e-mail efter
                tilmelding
              </span>{' '}
              sammen med din tilmeldingsbekræftelse. Betaling sker via faktura/bankoverførsel eller
              MobilePay inden kursusstart og senest på den betalingsfrist, der fremgår af
              bekræftelsen.
            </p>
          </section>

          <section className="space-y-3 pt-8 border-t border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">
              3. Afbud, overdragelse af plads og fortrydelsesret
            </h2>
            <p>
              Vi ved, at planer kan ændre sig, og tilbyder derfor klare og fair vilkår ved afbud:
            </p>
            <ul className="space-y-2.5 pl-5 list-disc marker:text-slate-400">
              <li>
                <span className="font-medium text-slate-900">Gratis afbud indtil 14 dage før kursusstart:</span>{' '}
                Melder du afbud skriftligt til{' '}
                <a href="mailto:kenneth@vivforto.dk" className="text-brand hover:underline">
                  kenneth@vivforto.dk
                </a>{' '}
                senest 14 dage før kursets startdato, er afbuddet gratis, og eventuelt indbetalt
                kursusgebyr tilbagebetales fuldt ud.
              </li>
              <li>
                <span className="font-medium text-slate-900">Afbud senere end 14 dage før kursusstart:</span>{' '}
                Ved afbud mindre end 14 dage før kursusstart eller ved udeblivelse refunderes
                kursusgebyret som udgangspunkt ikke. Du er dog altid velkommen til gratis at{' '}
                <span className="font-medium text-slate-900">overdrage din plads til en anden person</span>{' '}
                — giv blot besked pr. e-mail med den nye deltagers navn og kontaktoplysninger inden
                kurset starter.
              </li>
              <li>
                <span className="font-medium text-slate-900">Bemærkning om fortrydelsesret:</span>{' '}
                Fysiske kurser, der afholdes på en bestemt fastlagt dato eller i en bestemt periode,
                er som udgangspunkt undtaget fra den lovbestemte 14 dages fortrydelsesret i
                forbrugeraftaleloven (§ 18, stk. 2, nr. 12). Vivforto giver dog frivilligt den
                udvidede ret til gratis afbud indtil 14 dage før kursusstart som beskrevet ovenfor.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-8 border-t border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">
              4. Aflysning eller ændring fra Vivfortos side
            </h2>
            <p>
              Vivforto forbeholder sig ret til at aflyse eller flytte et kursus ved uforudsete
              hændelser, såsom undervisers sygdom eller for få tilmeldte deltagere. Du vil i så fald
              få besked pr. e-mail hurtigst muligt.
            </p>
            <p>
              Hvis et kursus aflyses eller flyttes af Vivforto, kan du frit vælge mellem{' '}
              <span className="font-medium text-slate-900">fuld tilbagebetaling</span> af det
              indbetalte kursusgebyr eller{' '}
              <span className="font-medium text-slate-900">gratis flytning til en ny kursusdato</span>.
              Vivforto dækker ikke eventuelle personlige følgeomkostninger såsom transport eller
              overnatning.
            </p>
          </section>

          <section className="space-y-3 pt-8 border-t border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">
              5. Ophavsret til kursusmateriale og videoer
            </h2>
            <p>
              Alt udleveret kursusmateriale, præsentationer, tekster og videoer fra Vivforto er
              beskyttet af ophavsret. Materialet stilles udelukkende til rådighed til dit eget{' '}
              <span className="font-medium text-slate-900">personlige brug</span> og må ikke
              kopieres, distribueres, offentliggøres eller videresælges uden forudgående skriftlig
              aftale med Vivforto.
            </p>
          </section>

          <section className="space-y-3 pt-8 border-t border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">
              6. Ansvarsfraskrivelse
            </h2>
            <p>
              Deltagelse på Vivfortos kurser samt brug af information, materiale og videoer på
              hjemmesiden sker på eget ansvar. Vivforto kan ikke holdes erstatningsansvarlig for
              indirekte tab eller følgeskader som følge af anvendelsen af indholdet.
            </p>
          </section>

          <section className="space-y-3 pt-8 border-t border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">
              7. Personoplysninger, kontakt og klageadgang
            </h2>
            <p>
              Du kan læse, hvordan vi behandler og beskytter dine oplysninger, i vores{' '}
              <button
                type="button"
                onClick={onNavigatePrivacy}
                className="text-brand font-medium hover:underline cursor-pointer"
              >
                privatlivspolitik
              </button>
              .
            </p>
            <p>
              Hvis du har spørgsmål eller er utilfreds med et kursus eller et forløb, opfordrer vi
              dig altid til at kontakte os direkte på{' '}
              <a href="mailto:kenneth@vivforto.dk" className="text-brand hover:underline">
                kenneth@vivforto.dk
              </a>
              , så vi sammen kan finde en god løsning. Lykkes det ikke at nå til enighed, har du som
              forbruger mulighed for at indgive en klage til Center for Klageløsning under Nævnenes
              Hus:
            </p>
            <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <span className="font-semibold text-slate-900 block">
                Nævnenes Hus – Center for Klageløsning
              </span>
              Toldboden 2, 8800 Viborg ·{' '}
              <a
                href="https://naevneneshus.dk"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand hover:underline"
              >
                naevneneshus.dk
              </a>
            </p>
          </section>
        </div>

        {/* Bottom Navigation */}
        <div className="mt-14 pt-8 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onNavigateHome}
            className="text-sm font-medium text-slate-600 hover:text-brand inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            Tilbage til forsiden
          </button>
          <button
            type="button"
            onClick={onNavigateCourses}
            className="bg-brand hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            Se aktuelle kurser
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </motion.article>
    </section>
  );
}
