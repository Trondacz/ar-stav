import { ArrowDownRight, ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import { AdminPanel } from './components/AdminPanel';
import { EquipmentSection } from './components/EquipmentSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { InquirySection } from './components/InquirySection';
import { PortfolioSection } from './components/PortfolioSection';
import { ReviewsSection } from './components/ReviewsSection';
import { SafeImage } from './components/SafeImage';
import {
  DEFAULT_PROJECTS,
  DEFAULT_REVIEWS,
  IMAGE_MAP,
  SERVICES,
  type CustomerReview,
  type ImageKey,
  type InquiryServiceType,
  type PortfolioProject,
  type ServiceCategory,
} from './data/arStavData';
import {
  ADMIN_EMAIL,
  auth,
  db,
  testFirestoreConnection,
} from './lib/firebase';
import {
  EMPTY_PERMISSIONS,
  FULL_COLLABORATOR_PERMISSIONS,
  hasAnyPermission,
  normalizeEmailKey,
  type AccessContext,
  type CollaboratorPermissions,
} from './lib/permissions';

const NO_ACCESS: AccessContext = {
  isOwner: false,
  isCollaborator: false,
  active: false,
  roleLabel: 'Host',
  displayName: '',
  permissions: EMPTY_PERMISSIONS,
  canAccessAdmin: false,
};

function ARStavApp() {
  const [view, setView] = useState<'public' | 'admin'>('public');
  const [user, setUser] = useState<User | null>(null);
  const [access, setAccess] = useState<AccessContext>(NO_ACCESS);
  const [accessLoading, setAccessLoading] = useState(false);
  const [firestoreReviews, setFirestoreReviews] = useState<CustomerReview[]>([]);
  const [firestoreProjects, setFirestoreProjects] = useState<PortfolioProject[]>([]);
  const [inquiryPrefill, setInquiryPrefill] = useState<{
    serviceType?: InquiryServiceType;
    note?: string;
    key: number;
  } | null>(null);

  useEffect(() => {
    void testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser || !currentUser.email || !currentUser.emailVerified) {
        setAccess(NO_ACCESS);
        setAccessLoading(false);
        return;
      }

      const emailKey = normalizeEmailKey(currentUser.email);
      if (emailKey === ADMIN_EMAIL.toLowerCase()) {
        setAccess({
          isOwner: true,
          isCollaborator: false,
          active: true,
          roleLabel: 'Vlastník webu',
          displayName: currentUser.displayName || 'Vlastník',
          permissions: FULL_COLLABORATOR_PERMISSIONS,
          canAccessAdmin: true,
        });
        setAccessLoading(false);
        return;
      }

      setAccessLoading(true);
      try {
        const snap = await getDoc(doc(db, 'collaborators', emailKey));
        if (!snap.exists()) {
          setAccess(NO_ACCESS);
        } else {
          const data = snap.data();
          const rawPerms = (data.permissions || EMPTY_PERMISSIONS) as CollaboratorPermissions;
          const perms: CollaboratorPermissions = {
            readInquiries: Boolean(rawPerms.readInquiries),
            manageInquiries: Boolean(rawPerms.manageInquiries),
            deleteInquiries: Boolean(rawPerms.deleteInquiries),
            manageReviews: Boolean(rawPerms.manageReviews),
            manageProjects: Boolean(rawPerms.manageProjects),
          };
          const active = Boolean(data.active);
          setAccess({
            isOwner: false,
            isCollaborator: true,
            active,
            roleLabel: String(data.roleLabel || 'Spolupracovník'),
            displayName: String(data.displayName || currentUser.displayName || emailKey),
            permissions: active ? perms : EMPTY_PERMISSIONS,
            canAccessAdmin: active && hasAnyPermission(perms),
          });
        }
      } catch {
        setAccess(NO_ACCESS);
      } finally {
        setAccessLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const loadPublicData = useCallback(async () => {
    try {
      const [revSnap, projSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'reviews'),
            where('approved', '==', true),
            limit(30),
          ),
        ),
        getDocs(
          query(collection(db, 'projects'), limit(30)),
        ),
      ]);

      const loadedReviews = revSnap.docs
        .map((d) => {
          const data = d.data();
          const ts =
            data.createdAt && typeof data.createdAt === 'object' && 'toMillis' in data.createdAt
              ? (data.createdAt as { toMillis: () => number }).toMillis()
              : 0;
          return {
            ts,
            review: {
              id: d.id,
              authorName: String(data.authorName || ''),
              authorRole: typeof data.authorRole === 'string' ? data.authorRole : undefined,
              location: String(data.location || ''),
              projectType: (data.projectType as ServiceCategory) || 'zaklady',
              rating: Number(data.rating || 5),
              comment: String(data.comment || ''),
              completedDate: String(data.completedDate || '2026'),
              approved: true,
            } as CustomerReview,
          };
        })
        .sort((a, b) => b.ts - a.ts)
        .map((item) => item.review);

      setFirestoreReviews(loadedReviews);

      const loadedProjects = projSnap.docs
        .map((d) => {
          const data = d.data();
          const ts =
            data.createdAt && typeof data.createdAt === 'object' && 'toMillis' in data.createdAt
              ? (data.createdAt as { toMillis: () => number }).toMillis()
              : 0;
          return {
            ts,
            project: {
              id: d.id,
              title: String(data.title || ''),
              category: (data.category as ServiceCategory) || 'zaklady',
              location: String(data.location || ''),
              year: String(data.year || '2026'),
              summary: String(data.summary || ''),
              scopeMetric: typeof data.scopeMetric === 'string' ? data.scopeMetric : '',
              durationMetric: typeof data.durationMetric === 'string' ? data.durationMetric : '',
              machineUsed: typeof data.machineUsed === 'string' ? data.machineUsed : '',
              imageKey: (data.imageKey as ImageKey) || 'foundations',
            } as PortfolioProject,
          };
        })
        .sort((a, b) => b.ts - a.ts)
        .map((item) => item.project);

      setFirestoreProjects(loadedProjects);
    } catch (err) {
      // Keep bundled default showcase visible if index/network is not ready
      console.warn('Veřejná data z Firestore se nepodařilo načíst:', err);
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  const combinedProjects = [...firestoreProjects, ...DEFAULT_PROJECTS];
  const combinedReviews = [...firestoreReviews, ...DEFAULT_REVIEWS];

  const scrollToSection = (hash: string) => {
    if (view !== 'public') {
      setView('public');
      setTimeout(() => {
        const el = document.querySelector(hash);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    const el = document.querySelector(hash);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleInquireSimilar = (category: ServiceCategory, projectTitle: string) => {
    setInquiryPrefill({
      serviceType: category,
      note: `Mám zájem o podobnou realizaci jako „${projectTitle}“. `,
      key: Date.now(),
    });
    scrollToSection('#poptavka');
  };

  const handleRequestMachine = (machineName: string) => {
    setInquiryPrefill({
      serviceType: 'zemni-vykopove',
      note: `Mám zájem o nasazení techniky: ${machineName}. `,
      key: Date.now(),
    });
    scrollToSection('#poptavka');
  };

  const handleReviewAdded = (review: CustomerReview, publishedImmediately: boolean) => {
    if (publishedImmediately) {
      setFirestoreReviews((prev) => [review, ...prev]);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F7] text-[#11161B]">
      <Header
        activeSection={view}
        onOpenAdmin={() => {
          setView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigatePublic={scrollToSection}
      />

      {view === 'admin' ? (
        <AdminPanel
          user={user}
          access={access}
          accessLoading={accessLoading}
          onBack={() => setView('public')}
          onPublicDataChanged={() => void loadPublicData()}
        />
      ) : (
        <main className="flex-1">
          {/* Hero Section */}
          <section
            id="uvod"
            className="relative bg-[#11161B] text-white overflow-hidden"
          >
            <div className="absolute inset-0">
              <SafeImage
                src={IMAGE_MAP.hero}
                alt="Výkopové práce rypadlem v regionu Liberec a Frýdlant"
                className="w-full h-full object-cover object-center opacity-70"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#11161B] via-[#11161B]/65 to-[#11161B]/35" />
            </div>

            <div className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-8 pt-24 pb-20 sm:pt-32 sm:pb-24">
              <p className="text-sm font-medium text-[#F59E0B] mb-4">
                Liberec a Frýdlant v Čechách
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[60px] font-semibold tracking-tight leading-[1.08] max-w-3xl mb-6">
                Zemní, výkopové a bourací práce s vlastní technikou
              </h1>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl mb-10">
                Připravíme staveniště, vykopeme základy i inženýrské sítě, upravíme zahradu a
                zajistíme odvoz zeminy i dovoz kameniva vlastní nákladní autodopravou.
              </p>

              <div className="flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => scrollToSection('#poptavka')}
                  className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold bg-[#D97706] text-white hover:bg-[#B45309] transition-colors whitespace-nowrap"
                >
                  Poptat nacenění zdarma
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('#realizace')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-white border-b border-white/50 hover:border-white py-1 transition-colors whitespace-nowrap"
                >
                  Prohlédnout realizace
                  <ArrowDownRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Key facts strip directly under hero */}
            <div className="relative z-10 border-t border-white/15 bg-[#11161B]/90">
              <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
                <div>
                  <p className="font-mono text-2xl font-medium text-white tabular-nums">6</p>
                  <p className="text-xs text-slate-300 mt-1">hlavních stavebních činností</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-medium text-white tabular-nums">4</p>
                  <p className="text-xs text-slate-300 mt-1">kategorie vlastní mechanizace</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-medium text-white tabular-nums">2,7–14 t</p>
                  <p className="text-xs text-slate-300 mt-1">od minibagru po těžké rypadlo</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-medium text-white tabular-nums">
                    {combinedReviews.length}+
                  </p>
                  <p className="text-xs text-slate-300 mt-1">zveřejněných referencí zákazníků</p>
                </div>
              </div>
            </div>
          </section>

          {/* Services Section */}
          <section id="sluzby" className="py-20 sm:py-24 bg-white">
            <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
                <div className="max-w-2xl">
                  <p className="text-sm font-medium text-[#D97706] mb-2">Co zajišťujeme</p>
                  <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#11161B]">
                    Kompletní zemní práce od prvního výkopu po odvoz suti
                  </h2>
                </div>
                <p className="text-sm text-[#475569] max-w-sm leading-relaxed">
                  Vše řešíte s jedním dodavatelem bez čekání na externí dopravce nebo půjčovny
                  strojů.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#DDE2E8]">
                {SERVICES.map((service) => (
                  <div
                    key={service.id}
                    className="border-r border-b border-[#DDE2E8] p-7 sm:p-8 flex flex-col justify-between bg-white hover:bg-[#F5F6F7]/60 transition-colors"
                  >
                    <div>
                      <span className="font-mono text-xs text-[#D97706] font-medium tabular-nums block mb-4">
                        {service.index}.
                      </span>
                      <h3 className="text-xl font-semibold text-[#11161B] tracking-tight mb-3">
                        {service.title}
                      </h3>
                      <p className="text-sm text-[#475569] leading-relaxed mb-5">
                        {service.summary}
                      </p>
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#475569] pt-4 border-t border-[#DDE2E8]">
                      {service.details.map((detail) => (
                        <li key={detail}>— {detail}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Portfolio Section */}
          <PortfolioSection
            projects={combinedProjects}
            onInquireSimilar={handleInquireSimilar}
          />

          {/* Equipment Section */}
          <EquipmentSection onRequestMachine={handleRequestMachine} />

          {/* Customer Reviews & References Section */}
          <ReviewsSection
            reviews={combinedReviews}
            canManageReviews={access.permissions.manageReviews}
            onReviewAdded={handleReviewAdded}
          />

          {/* Inquiry Form with File Uploads */}
          <InquirySection prefill={inquiryPrefill} />
        </main>
      )}

      {/* Quiet Footer */}
      <footer className="bg-[#0B0F13] text-slate-400 border-t border-white/10">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-lg font-bold text-white tracking-tight">AR-STAV</p>
            <p className="text-xs text-slate-400 mt-1">
              Zemní, výkopové a bourací práce · Vnitrostátní nákladní autodoprava · Liberec a
              Frýdlant v Čechách
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <button
              type="button"
              onClick={() => scrollToSection('#sluzby')}
              className="hover:text-white transition-colors"
            >
              Služby
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('#realizace')}
              className="hover:text-white transition-colors"
            >
              Realizace
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('#technika')}
              className="hover:text-white transition-colors"
            >
              Technika
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('#reference')}
              className="hover:text-white transition-colors"
            >
              Reference
            </button>
            <button
              type="button"
              onClick={() => {
                setView('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-white transition-colors"
            >
              Správa webu
            </button>
            <span className="text-slate-500 font-mono">© {new Date().getFullYear()} ar-stav.cz</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ARStavApp />
    </ErrorBoundary>
  );
}
