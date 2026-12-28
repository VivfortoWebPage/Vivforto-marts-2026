import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Mail } from 'lucide-react';

interface PrivacyPolicyViewProps {
  onNavigateHome: () => void;
  onNavigateCourses: () => void;
}

export function PrivacyPolicyView({
  onNavigateHome,
  onNavigateCourses,
}: PrivacyPolicyViewProps) {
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
            DATABESKYTTELSE OG GDPR
          </span>
          <h1 className="text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight mb-5 text-balance">
            Privatlivspolitik
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed mb-4">
            Hos Vivforto tager vi beskyttelsen af dine personoplysninger alvorligt. Her kan du i et
            enkelt og gennemskueligt sprog læse, hvilke oplysninger vi indsamler i forbindelse med
            hjemmesiden og vores kurser, hvordan vi passer på dem, og hvilke rettigheder du har
            efter databeskyttelsesforordningen (GDPR) og den danske databeskyttelseslov.
          </p>
          <p className="text-xs text-slate-500">
            Senest opdateret: December 2026
          </p>
        </header>

        {/* Data Controller Summary */}
        <div className="mb-12 p-6 md:p-7 rounded-2xl bg-slate-50 border border-slate-200">
          <h2 className="text-base font-bold text-slate-900 mb-3">
            1. Dataansvarlig og kontakt
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            Vivforto er dataansvarlig for behandlingen af de personoplysninger, vi modtager om dig.
            Har du spørgsmål til denne privatlivspolitik eller ønsker du at gøre brug af dine
            rettigheder, er du altid velkommen til at kontakte os direkte:
          </p>
          <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Virksomhed</dt>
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

        {/* Policy Sections */}
        <div className="space-y-10 text-slate-600 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900">
              2. Hvilke personoplysninger vi indsamler — og hvorfor
            </h2>
            <p>
              Vi indsamler kun de almindelige kontaktoplysninger, der er nødvendige for at
              administrere din kursustilmelding og besvare dine henvendelser:
            </p>
            <ul className="space-y-2.5 pl-5 list-disc marker:text-slate-400">
              <li>
                <span className="font-medium text-slate-900">Ved kursustilmelding på hjemmesiden:</span>{' '}
                Fulde navn, e-mailadresse, valgt kursus og dato samt tidspunkt for dit samtykke.
                Derudover kan du valgfrit oplyse telefonnummer og skrive en kort kommentar eller et
                spørgsmål.
              </li>
              <li>
                <span className="font-medium text-slate-900">Ved direkte henvendelse pr. e-mail:</span>{' '}
                De oplysninger, du selv sender til os, så vi kan svare dig på spørgsmål om kurser
                eller praktiske forhold.
              </li>
              <li>
                <span className="font-medium text-slate-900">Ved fakturering og betaling:</span>{' '}
                De oplysninger, der er nødvendige for at udstede faktura og overholde dansk
                regnskabslovgivning.
              </li>
            </ul>
            <p>
              Vi indsamler <span className="font-medium text-slate-900">ikke</span> følsomme
              personoplysninger (såsom helbredsoplysninger, politisk eller religiøs overbevisning)
              eller CPR-nummer. Vi opfordrer dig derfor til ikke at skrive følsomme oplysninger i
              tilmeldingsformularens kommentarfelt.
            </p>
          </section>

          <section className="space-y-3 pt-8 border-t border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">
              3. Retsgrundlag for behandlingen
            </h2>
            <p>
              Når Vivforto behandler dine personoplysninger, sker det altid på et gyldigt juridisk
              grundlag i databeskyttelsesforordningen (GDPR artikel 6, stk. 1):
            </p>
            <ul className="space-y-2.5 pl-5 list-disc marker:text-slate-400">
              <li>
                <span className="font-medium text-slate-900">Opfyldelse af aftale (art. 6, stk. 1, litra b):</span>{' '}
                Behandling af dine kontaktoplysninger for at registrere din tilmelding, sende
                praktisk information om tid, sted og kursusmateriale samt gennemføre kurset.
              </li>
              <li>
                <span className="font-medium text-slate-900">Samtykke (art. 6, stk. 1, litra a):</span>{' '}
                Dit aktive og frivillige samtykke i tilmeldingsformularen, som du til enhver tid kan
                trække tilbage.
              </li>
              <li>
                <span className="font-medium text-slate-900">Retlig forpligtelse (art. 6, stk. 1, litra c):</span>{' '}
                Opbevaring af faktura- og bogføringsbilag i henhold til den danske bogføringslov.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-8 border-t border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">
              4. Opbevaring og sletning af dine oplysninger
            </h2>
            <p>
              Vi opbevarer ikke dine personoplysninger længere end nødvendigt:
            </p>
            <ul className="space-y-2.5 pl-5 list-disc marker:text-slate-400">
              <li>
                <span className="font-medium text-slate-900">Kursustilmeldinger:</span>{' '}
                Deltageroplysninger fra tilmeldingsformularen (navn, e-mail, telefon og kommentar)
                slettes fra vores tilmeldingsoversigt, når kurset er afsluttet og eventuel praktisk
                opfølgning er overstået — eller tidligere, hvis du afmelder dig eller beder om
                sletning.
              </li>
              <li>
                <span className="font-medium text-slate-900">Regnskabs- og fakturaoplysninger:</span>{' '}
                Fakturaer og tilhørende regnskabsbilag opbevares i 5 år efter udgangen af det
                regnskabsår, bilaget vedrører, som påkrævet efter den danske bogføringslov.
              </li>
              <li>
                <span className="font-medium text-slate-900">Generelle e-mailhenvendelser:</span>{' '}
                Slettes løbende, når dialogen er afsluttet og ikke længere har et sagligt formål.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-8 border-t border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">
              5. Databehandlere, sikkerhed og overførsel til tredjelande
            </h2>
            <p>
              Vivforto sælger eller videregiver <span className="font-medium text-slate-900">aldrig</span>{' '}
              dine personoplysninger til tredjeparter til markedsføring. For at drive hjemmesiden
              sikkert benytter vi udvalgte, betroede tekniske leverandører (databehandlere):
            </p>
            <ul className="space-y-2.5 pl-5 list-disc marker:text-slate-400">
              <li>
                <span className="font-medium text-slate-900">Google Cloud / Firebase:</span>{' '}
                Sikker database til lagring af kursustilmeldinger samt beskyttet administrator-login.
                Tilmeldinger er strengt adskilt fra offentlige data, så ingen andre besøgende kan
                se dine oplysninger — kun den dataansvarlige har adgang via verificeret login.
              </li>
              <li>
                <span className="font-medium text-slate-900">Netlify:</span>{' '}
                Hosting og sikker levering af hjemmesiden over krypteret forbindelse (HTTPS).
              </li>
            </ul>
            <p>
              I det omfang tekniske leverandører behandler data uden for EU/EØS (f.eks. i USA), sker
              det udelukkende på et gyldigt overførselsgrundlag efter GDPR kapitel V, herunder
              EU-U.S. Data Privacy Framework og/eller EU-Kommissionens standardkontraktbestemmelser
              (SCC). Vi anvender desuden tekniske sikkerhedsforanstaltninger såsom krypteret
              datatrafik (HTTPS), streng adgangskontrol, inputvalidering og beskyttelse mod
              automatiseret misbrug.
            </p>
          </section>

          <section className="space-y-3 pt-8 border-t border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">
              6. Cookies, lokal lagring og indlejrede YouTube-videoer
            </h2>
            <p>
              Vivforto anvender <span className="font-medium text-slate-900">ingen</span>{' '}
              markedsførings-, reklame- eller statistikcookies til at spore dig på tværs af
              internettet.
            </p>
            <ul className="space-y-2.5 pl-5 list-disc marker:text-slate-400">
              <li>
                <span className="font-medium text-slate-900">Teknisk mellemlagring i browseren:</span>{' '}
                Hjemmesiden gemmer midlertidigt en offentlig liste over videoer lokalt i din browser
                udelukkende for, at siden åbner hurtigere. Der gemmes ingen personoplysninger om
                dig i denne lagring.
              </li>
              <li>
                <span className="font-medium text-slate-900">YouTube-videoer:</span>{' '}
                På siderne <em>Videoer</em> og <em>Om</em> vises indlejrede videoer fra YouTube
                (Google). På <em>Videoer</em>-siden indlæses selve YouTube-afspilleren først, når du
                aktivt klikker for at afspille en video. Når en YouTube-video indlæses eller
                afspilles, kan Google/YouTube sætte egne cookies og behandle tekniske oplysninger
                (f.eks. IP-adresse) i overensstemmelse med Googles egen privatlivspolitik.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-8 border-t border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">
              7. Dine rettigheder
            </h2>
            <p>
              Du har en række lovsikrede rettigheder i forhold til vores behandling af oplysninger om
              dig:
            </p>
            <ul className="space-y-2.5 pl-5 list-disc marker:text-slate-400">
              <li>
                <span className="font-medium text-slate-900">Ret til indsigt:</span>{' '}
                Du kan få oplyst, hvilke personoplysninger vi har registreret om dig.
              </li>
              <li>
                <span className="font-medium text-slate-900">Ret til berigtigelse:</span>{' '}
                Du har ret til at få urigtige eller ufuldstændige oplysninger rettet.
              </li>
              <li>
                <span className="font-medium text-slate-900">Ret til sletning:</span>{' '}
                Du kan bede om at få dine oplysninger slettet, medmindre vi efter lovgivningen
                (f.eks. bogføringsloven) er forpligtet til at opbevare dem.
              </li>
              <li>
                <span className="font-medium text-slate-900">Ret til begrænsning, indsigelse og dataportabilitet:</span>{' '}
                Du har i visse tilfælde ret til at få behandlingen begrænset, gøre indsigelse mod
                behandlingen eller få dine oplysninger udleveret i et almindeligt læsbart format.
              </li>
              <li>
                <span className="font-medium text-slate-900">Tilbagetrækning af samtykke:</span>{' '}
                Har du givet samtykke ved tilmelding, kan du til enhver tid trække det tilbage ved
                at sende en e-mail til{' '}
                <a href="mailto:kenneth@vivforto.dk" className="text-brand hover:underline">
                  kenneth@vivforto.dk
                </a>
                . Det påvirker ikke lovligheden af behandlingen før tilbagetrækningen.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-8 border-t border-slate-100">
            <h2 className="text-xl font-bold text-slate-900">
              8. Klage til Datatilsynet
            </h2>
            <p>
              Hvis du er uenig i eller utilfreds med måden, vi behandler dine personoplysninger på,
              håber vi, at du vil kontakte os først, så vi kan finde en løsning. Du har derudover
              altid ret til at indgive en klage til den danske tilsynsmyndighed:
            </p>
            <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <span className="font-semibold text-slate-900 block">Datatilsynet</span>
              Carl Jacobsens Vej 35, 2500 Valby ·{' '}
              <a
                href="https://www.datatilsynet.dk"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand hover:underline"
              >
                www.datatilsynet.dk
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
