import {
  ArrowLeft,
  Check,
  Download,
  LogOut,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  IMAGE_MAP,
  INQUIRY_STATUS_LABELS,
  SERVICE_LABELS,
  TIMEFRAME_LABELS,
  type CustomerReview,
  type ImageKey,
  type InquiryServiceType,
  type InquiryStatus,
  type InquiryTimeframe,
  type PortfolioProject,
  type ServiceCategory,
} from '../data/arStavData';
import { formatBytes } from '../lib/fileUtils';
import {
  ADMIN_EMAIL,
  auth,
  db,
  generateDocId,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  EMPTY_PERMISSIONS,
  summarizePermissions,
  type AccessContext,
  type CollaboratorPermissions,
  type CollaboratorRecord,
} from '../lib/permissions';
import { TeamManagementTab } from './TeamManagementTab';

interface AdminInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  serviceType: InquiryServiceType;
  timeframe: InquiryTimeframe;
  message: string;
  attachmentCount: number;
  attachmentsMeta: string[];
  status: InquiryStatus;
  adminNote?: string;
  createdAtLabel: string;
}

interface AttachmentDoc {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
}

interface AdminPanelProps {
  user: User | null;
  access: AccessContext;
  accessLoading: boolean;
  onBack: () => void;
  onPublicDataChanged: () => void;
}

type AdminTab = 'inquiries' | 'reviews' | 'projects' | 'team';

const CATEGORY_OPTIONS: ServiceCategory[] = [
  'zaklady',
  'zemni-vykopove',
  'inzenyrske-site',
  'teren-upravy',
  'bazeny',
  'demolice',
  'autodoprava',
];

const IMAGE_KEY_OPTIONS: { key: ImageKey; label: string }[] = [
  { key: 'hero', label: 'Rypadlo na výkopu základů' },
  { key: 'foundations', label: 'Základové pasy a deska' },
  { key: 'pool', label: 'Bazén a terénní úpravy' },
  { key: 'minibagr', label: 'Minibagr 2,7 t' },
  { key: 'loader', label: 'Kolový nakladač' },
  { key: 'tipper', label: 'Tříosý sklápěč 6×4' },
];

export function AdminPanel({
  user,
  access,
  accessLoading,
  onBack,
  onPublicDataChanged,
}: AdminPanelProps) {
  const canReadInq = access.permissions.readInquiries;
  const canManageInq = access.permissions.manageInquiries;
  const canDeleteInq = access.permissions.deleteInquiries;
  const canManageReviews = access.permissions.manageReviews;
  const canManageProjects = access.permissions.manageProjects;

  const firstAllowedTab = (): AdminTab => {
    if (canReadInq) return 'inquiries';
    if (canManageReviews) return 'reviews';
    if (canManageProjects) return 'projects';
    return 'team';
  };

  const [tab, setTab] = useState<AdminTab>(firstAllowedTab);
  const [inquiries, setInquiries] = useState<AdminInquiry[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [collaborators, setCollaborators] = useState<CollaboratorRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [attachmentsCache, setAttachmentsCache] = useState<Record<string, AttachmentDoc[]>>({});
  const [loadingAttId, setLoadingAttId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  // New Review Form
  const [revName, setRevName] = useState('');
  const [revRole, setRevRole] = useState('');
  const [revLocation, setRevLocation] = useState('');
  const [revCategory, setRevCategory] = useState<ServiceCategory>('zaklady');
  const [revDate, setRevDate] = useState('Jaro 2026');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');

  // New Project Form
  const [projTitle, setProjTitle] = useState('');
  const [projCategory, setProjCategory] = useState<ServiceCategory>('zaklady');
  const [projLocation, setProjLocation] = useState('');
  const [projYear, setProjYear] = useState('2026');
  const [projScope, setProjScope] = useState('');
  const [projDuration, setProjDuration] = useState('');
  const [projMachine, setProjMachine] = useState('');
  const [projImageKey, setProjImageKey] = useState<ImageKey>('foundations');
  const [projSummary, setProjSummary] = useState('');

  // Ensure active tab is permitted whenever permissions change
  useEffect(() => {
    const allowed: Record<AdminTab, boolean> = {
      inquiries: canReadInq,
      reviews: canManageReviews,
      projects: canManageProjects,
      team: access.isOwner,
    };
    if (!allowed[tab]) {
      setTab(firstAllowedTab());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canReadInq, canManageReviews, canManageProjects, access.isOwner]);

  const formatTimestamp = (value: unknown): string => {
    if (value && typeof value === 'object' && 'toDate' in value) {
      const date = (value as { toDate: () => Date }).toDate();
      return date.toLocaleString('cs-CZ', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    return 'Právě přidáno';
  };

  const loadAuthorizedData = useCallback(async () => {
    if (!access.canAccessAdmin) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const tasks: Promise<void>[] = [];

      if (canReadInq) {
        tasks.push(
          getDocs(
            query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(50)),
          ).then((inqSnap) => {
            const nextInq: AdminInquiry[] = inqSnap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                name: String(data.name || ''),
                email: String(data.email || ''),
                phone: String(data.phone || ''),
                location: String(data.location || ''),
                serviceType: (data.serviceType as InquiryServiceType) || 'jine',
                timeframe: (data.timeframe as InquiryTimeframe) || 'planuji',
                message: String(data.message || ''),
                attachmentCount: Number(data.attachmentCount || 0),
                attachmentsMeta: Array.isArray(data.attachmentsMeta)
                  ? data.attachmentsMeta
                  : [],
                status: (data.status as InquiryStatus) || 'nova',
                adminNote: typeof data.adminNote === 'string' ? data.adminNote : '',
                createdAtLabel: formatTimestamp(data.createdAt),
              };
            });
            setInquiries(nextInq);
            const drafts: Record<string, string> = {};
            nextInq.forEach((i) => {
              drafts[i.id] = i.adminNote || '';
            });
            setNoteDrafts(drafts);
          }),
        );
      }

      if (canManageReviews) {
        tasks.push(
          getDocs(query(collection(db, 'reviews'), limit(50))).then((revSnap) => {
            const mapped = revSnap.docs
              .map((d) => {
                const data = d.data();
                const ts =
                  data.createdAt &&
                  typeof data.createdAt === 'object' &&
                  'toMillis' in data.createdAt
                    ? (data.createdAt as { toMillis: () => number }).toMillis()
                    : 0;
                return {
                  ts,
                  review: {
                    id: d.id,
                    authorName: String(data.authorName || ''),
                    authorRole:
                      typeof data.authorRole === 'string' ? data.authorRole : undefined,
                    location: String(data.location || ''),
                    projectType: (data.projectType as ServiceCategory) || 'zaklady',
                    rating: Number(data.rating || 5),
                    comment: String(data.comment || ''),
                    completedDate: String(data.completedDate || '2026'),
                    approved: Boolean(data.approved),
                  } as CustomerReview,
                };
              })
              .sort((a, b) => b.ts - a.ts)
              .map((item) => item.review);
            setReviews(mapped);
          }),
        );
      }

      if (canManageProjects) {
        tasks.push(
          getDocs(query(collection(db, 'projects'), limit(50))).then((projSnap) => {
            const mapped = projSnap.docs
              .map((d) => {
                const data = d.data();
                const ts =
                  data.createdAt &&
                  typeof data.createdAt === 'object' &&
                  'toMillis' in data.createdAt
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
                    scopeMetric:
                      typeof data.scopeMetric === 'string' ? data.scopeMetric : '',
                    durationMetric:
                      typeof data.durationMetric === 'string' ? data.durationMetric : '',
                    machineUsed:
                      typeof data.machineUsed === 'string' ? data.machineUsed : '',
                    imageKey: (data.imageKey as ImageKey) || 'foundations',
                  } as PortfolioProject,
                };
              })
              .sort((a, b) => b.ts - a.ts)
              .map((item) => item.project);
            setProjects(mapped);
          }),
        );
      }

      if (access.isOwner) {
        tasks.push(
          getDocs(query(collection(db, 'collaborators'), limit(50))).then((colSnap) => {
            setCollaborators(
              colSnap.docs.map((d) => {
                const data = d.data();
                const perms = (data.permissions || EMPTY_PERMISSIONS) as CollaboratorPermissions;
                return {
                  id: d.id,
                  email: String(data.email || d.id),
                  displayName: String(data.displayName || d.id),
                  roleLabel: String(data.roleLabel || 'Spolupracovník'),
                  active: Boolean(data.active),
                  permissions: {
                    readInquiries: Boolean(perms.readInquiries),
                    manageInquiries: Boolean(perms.manageInquiries),
                    deleteInquiries: Boolean(perms.deleteInquiries),
                    manageReviews: Boolean(perms.manageReviews),
                    manageProjects: Boolean(perms.manageProjects),
                  },
                  note: typeof data.note === 'string' ? data.note : undefined,
                };
              }),
            );
          }),
        );
      }

      await Promise.all(tasks);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'admin');
      } catch {
        setErrorMsg('Nepodařilo se načíst data ze správy.');
      }
    } finally {
      setLoading(false);
    }
  }, [access.canAccessAdmin, access.isOwner, canReadInq, canManageReviews, canManageProjects]);

  useEffect(() => {
    if (access.canAccessAdmin && !accessLoading) {
      void loadAuthorizedData();
    }
  }, [access.canAccessAdmin, accessLoading, loadAuthorizedData]);

  const handleLogin = async () => {
    setErrorMsg('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setErrorMsg('Přihlášení se nezdařilo nebo bylo zrušeno.');
    }
  };

  const handleUpdateInquiryStatus = async (id: string, status: InquiryStatus) => {
    if (!canManageInq) return;
    const path = `inquiries/${id}`;
    try {
      await updateDoc(doc(db, 'inquiries', id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSaveNote = async (id: string) => {
    if (!canManageInq) return;
    const note = (noteDrafts[id] || '').trim().slice(0, 1000);
    const path = `inquiries/${id}`;
    try {
      await updateDoc(doc(db, 'inquiries', id), {
        adminNote: note,
        updatedAt: serverTimestamp(),
      });
      setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, adminNote: note } : i)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    if (!canDeleteInq) return;
    const path = `inquiries/${id}`;
    try {
      const attSnap = await getDocs(collection(db, 'inquiries', id, 'attachments'));
      await Promise.all(attSnap.docs.map((d) => deleteDoc(d.ref)));
      await deleteDoc(doc(db, 'inquiries', id));
      setInquiries((prev) => prev.filter((i) => i.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleLoadAttachments = async (inquiryId: string) => {
    if (!canReadInq) return;
    setLoadingAttId(inquiryId);
    const path = `inquiries/${inquiryId}/attachments`;
    try {
      const snap = await getDocs(collection(db, 'inquiries', inquiryId, 'attachments'));
      const list: AttachmentDoc[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          fileName: String(data.fileName || 'priloha'),
          mimeType: String(data.mimeType || 'application/octet-stream'),
          sizeBytes: Number(data.sizeBytes || 0),
          dataUrl: String(data.dataUrl || ''),
        };
      });
      setAttachmentsCache((prev) => ({ ...prev, [inquiryId]: list }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    } finally {
      setLoadingAttId(null);
    }
  };

  const handleToggleReviewApproval = async (review: CustomerReview) => {
    if (!canManageReviews) return;
    const path = `reviews/${review.id}`;
    try {
      await updateDoc(doc(db, 'reviews', review.id), {
        approved: !review.approved,
        updatedAt: serverTimestamp(),
      });
      setReviews((prev) =>
        prev.map((r) => (r.id === review.id ? { ...r, approved: !r.approved } : r)),
      );
      onPublicDataChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeleteReview = async (id: string) => {
    if (!canManageReviews) return;
    const path = `reviews/${id}`;
    try {
      await deleteDoc(doc(db, 'reviews', id));
      setReviews((prev) => prev.filter((r) => r.id !== id));
      onPublicDataChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleAddReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManageReviews) return;
    const id = generateDocId('rev');
    const cleanRole = revRole.trim();
    const payload: Record<string, unknown> = {
      authorName: revName.trim(),
      location: revLocation.trim(),
      projectType: revCategory,
      rating: revRating,
      comment: revComment.trim(),
      completedDate: revDate.trim(),
      approved: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanRole) payload.authorRole = cleanRole;

    try {
      await setDoc(doc(db, 'reviews', id), payload);
      setReviews((prev) => [
        {
          id,
          authorName: revName.trim(),
          authorRole: cleanRole || undefined,
          location: revLocation.trim(),
          projectType: revCategory,
          rating: revRating,
          comment: revComment.trim(),
          completedDate: revDate.trim(),
          approved: true,
        },
        ...prev,
      ]);
      setRevName('');
      setRevRole('');
      setRevLocation('');
      setRevComment('');
      onPublicDataChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reviews/${id}`);
    }
  };

  const handleAddProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManageProjects) return;
    const id = generateDocId('proj');
    const payload: Record<string, unknown> = {
      title: projTitle.trim(),
      category: projCategory,
      location: projLocation.trim(),
      year: projYear.trim(),
      summary: projSummary.trim(),
      imageKey: projImageKey,
      createdAt: serverTimestamp(),
    };
    if (projScope.trim()) payload.scopeMetric = projScope.trim();
    if (projDuration.trim()) payload.durationMetric = projDuration.trim();
    if (projMachine.trim()) payload.machineUsed = projMachine.trim();

    try {
      await setDoc(doc(db, 'projects', id), payload);
      setProjects((prev) => [
        {
          id,
          title: projTitle.trim(),
          category: projCategory,
          location: projLocation.trim(),
          year: projYear.trim(),
          summary: projSummary.trim(),
          scopeMetric: projScope.trim(),
          durationMetric: projDuration.trim(),
          machineUsed: projMachine.trim(),
          imageKey: projImageKey,
        },
        ...prev,
      ]);
      setProjTitle('');
      setProjLocation('');
      setProjScope('');
      setProjDuration('');
      setProjMachine('');
      setProjSummary('');
      onPublicDataChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `projects/${id}`);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!canManageProjects) return;
    try {
      await deleteDoc(doc(db, 'projects', id));
      setProjects((prev) => prev.filter((p) => p.id !== id));
      onPublicDataChanged();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
    }
  };

  const pendingReviewsCount = reviews.filter((r) => !r.approved).length;
  const newInquiriesCount = inquiries.filter((i) => i.status === 'nova').length;
  const permissionSummary = summarizePermissions(access.permissions);

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F5F6F7] py-12">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#475569] hover:text-[#11161B]"
          >
            <ArrowLeft className="w-4 h-4" />
            Zpět na web
          </button>

          {user && (
            <div className="flex items-center gap-4 text-sm">
              <span className="text-[#475569] hidden sm:inline">
                {user.email} · <strong className="text-[#11161B]">{access.roleLabel}</strong>
              </span>
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="inline-flex items-center gap-1.5 text-[#11161B] font-medium hover:text-[#D97706]"
              >
                <LogOut className="w-4 h-4" />
                Odhlásit
              </button>
            </div>
          )}
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-[#11161B] mb-2">
          Správa webu AR-STAV
        </h1>
        <p className="text-sm text-[#475569] mb-8">
          {access.isOwner
            ? 'Přehled poptávek s přílohami, schvalování recenzí, rozšiřování realizací a správa přístupů týmu.'
            : access.canAccessAdmin
              ? `Vaše přiřazená role: ${access.roleLabel} (${permissionSummary.join(' · ')}).`
              : 'Přihlášení pro vlastníka a pověřené spolupracovníky AR-STAV.'}
        </p>

        {!user ? (
          <div className="bg-white border border-[#DDE2E8] p-10 max-w-lg">
            <ShieldCheck className="w-8 h-8 text-[#D97706] mb-4" />
            <h2 className="text-xl font-semibold text-[#11161B] mb-2">
              Přihlášení do správy
            </h2>
            <p className="text-sm text-[#475569] mb-6 leading-relaxed">
              Přihlaste se svým účtem Google. Vlastník webu nebo osoba s přidělenou rolí automaticky
              uvidí jen ty sekce, které jí byly povoleny.
            </p>
            {errorMsg && <p className="text-sm text-[#B91C1C] mb-4">{errorMsg}</p>}
            <button
              type="button"
              onClick={() => void handleLogin()}
              className="px-6 py-3 text-sm font-semibold bg-[#11161B] text-white hover:bg-[#232D36] transition-colors"
            >
              Přihlásit přes Google
            </button>
          </div>
        ) : accessLoading ? (
          <div className="bg-white border border-[#DDE2E8] p-10 text-sm text-[#475569]">
            Ověřuji vaše oprávnění…
          </div>
        ) : !access.canAccessAdmin ? (
          <div className="bg-white border border-[#DDE2E8] p-10 max-w-lg">
            <h2 className="text-xl font-semibold text-[#11161B] mb-2">
              {access.isCollaborator && !access.active
                ? 'Váš přístup je momentálně pozastaven'
                : 'Tento účet nemá přidělená oprávnění'}
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed mb-6">
              Jste přihlášen jako <strong>{user.email}</strong>.{' '}
              {access.isCollaborator && !access.active
                ? 'Vlastník webu váš přístup dočasně pozastavil. Pro obnovení kontaktujte správce.'
                : `Požádejte vlastníka webu (${ADMIN_EMAIL}), aby váš e-mail přidal v sekci Tým a role a určil vám potřebná oprávnění.`}
            </p>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="px-5 py-2.5 text-sm font-semibold border border-[#11161B] text-[#11161B] hover:bg-[#11161B] hover:text-white transition-colors"
            >
              Přepnout účet
            </button>
          </div>
        ) : (
          <div>
            {/* Role-filtered Admin Tab Bar */}
            <div className="flex flex-wrap border-b border-[#DDE2E8] mb-8 gap-6">
              {canReadInq && (
                <button
                  type="button"
                  onClick={() => setTab('inquiries')}
                  className={`pb-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    tab === 'inquiries'
                      ? 'border-[#D97706] text-[#11161B]'
                      : 'border-transparent text-[#475569] hover:text-[#11161B]'
                  }`}
                >
                  Poptávky ({inquiries.length}
                  {newInquiriesCount > 0 ? ` · ${newInquiriesCount} nových` : ''})
                </button>
              )}

              {canManageReviews && (
                <button
                  type="button"
                  onClick={() => setTab('reviews')}
                  className={`pb-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    tab === 'reviews'
                      ? 'border-[#D97706] text-[#11161B]'
                      : 'border-transparent text-[#475569] hover:text-[#11161B]'
                  }`}
                >
                  Reference ({reviews.length}
                  {pendingReviewsCount > 0 ? ` · ${pendingReviewsCount} čeká` : ''})
                </button>
              )}

              {canManageProjects && (
                <button
                  type="button"
                  onClick={() => setTab('projects')}
                  className={`pb-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    tab === 'projects'
                      ? 'border-[#D97706] text-[#11161B]'
                      : 'border-transparent text-[#475569] hover:text-[#11161B]'
                  }`}
                >
                  Přidané realizace ({projects.length})
                </button>
              )}

              {access.isOwner && (
                <button
                  type="button"
                  onClick={() => setTab('team')}
                  className={`pb-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    tab === 'team'
                      ? 'border-[#D97706] text-[#11161B]'
                      : 'border-transparent text-[#475569] hover:text-[#11161B]'
                  }`}
                >
                  Tým a role ({collaborators.length + 1})
                </button>
              )}
            </div>

            {errorMsg && (
              <div className="mb-6 bg-[#FEF2F2] border border-[#DC2626]/30 text-[#991B1B] px-4 py-3 text-sm">
                {errorMsg}
              </div>
            )}

            {loading ? (
              <div className="bg-white border border-[#DDE2E8] p-10 text-sm text-[#475569]">
                Načítám data…
              </div>
            ) : tab === 'team' && access.isOwner ? (
              <TeamManagementTab
                collaborators={collaborators}
                onChanged={setCollaborators}
              />
            ) : tab === 'inquiries' && canReadInq ? (
              inquiries.length === 0 ? (
                <div className="bg-white border border-[#DDE2E8] p-10 text-sm text-[#475569]">
                  Zatím nedorazily žádné poptávky. Jakmile zákazník odešle formulář na webu, zobrazí
                  se zde i se všemi přiloženými soubory.
                </div>
              ) : (
                <div className="space-y-5">
                  {inquiries.map((inq) => {
                    const loadedFiles = attachmentsCache[inq.id];
                    return (
                      <article
                        key={inq.id}
                        className="bg-white border border-[#DDE2E8] p-6 sm:p-7"
                      >
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569] mb-1.5">
                              <span className="font-semibold text-[#11161B]">
                                {INQUIRY_STATUS_LABELS[inq.status]}
                              </span>
                              <span>·</span>
                              <span>{SERVICE_LABELS[inq.serviceType]}</span>
                              <span>·</span>
                              <span>{TIMEFRAME_LABELS[inq.timeframe]}</span>
                              <span>·</span>
                              <span className="font-mono tabular-nums">{inq.createdAtLabel}</span>
                            </div>
                            <h3 className="text-lg font-semibold text-[#11161B]">{inq.name}</h3>
                            <p className="text-sm text-[#475569] mt-0.5">
                              {inq.location} ·{' '}
                              <a
                                href={`mailto:${inq.email}`}
                                className="text-[#11161B] underline underline-offset-2"
                              >
                                {inq.email}
                              </a>{' '}
                              · <span className="font-mono tabular-nums">{inq.phone}</span>
                            </p>
                          </div>

                          {(canManageInq || canDeleteInq) && (
                            <div className="flex items-center gap-2 shrink-0">
                              {canManageInq && (
                                <select
                                  aria-label={`Stav poptávky ${inq.name}`}
                                  value={inq.status}
                                  onChange={(e) =>
                                    void handleUpdateInquiryStatus(
                                      inq.id,
                                      e.target.value as InquiryStatus,
                                    )
                                  }
                                  className="px-3 py-1.5 text-xs font-medium border border-[#DDE2E8] bg-white text-[#11161B]"
                                >
                                  {Object.entries(INQUIRY_STATUS_LABELS).map(([k, label]) => (
                                    <option key={k} value={k}>
                                      {label}
                                    </option>
                                  ))}
                                </select>
                              )}
                              {canDeleteInq && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteInquiry(inq.id)}
                                  aria-label={`Smazat poptávku ${inq.name}`}
                                  className="p-2 text-[#475569] hover:text-[#DC2626] border border-[#DDE2E8]"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <p className="text-sm text-[#11161B] leading-relaxed whitespace-pre-wrap mb-4">
                          {inq.message}
                        </p>

                        {inq.attachmentCount > 0 && (
                          <div className="pt-4 border-t border-[#DDE2E8] mb-4">
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                              <span className="text-xs font-medium text-[#475569]">
                                Přiložené soubory ({inq.attachmentCount})
                              </span>
                              {!loadedFiles && (
                                <button
                                  type="button"
                                  onClick={() => void handleLoadAttachments(inq.id)}
                                  disabled={loadingAttId === inq.id}
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D97706] hover:text-[#B45309]"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  {loadingAttId === inq.id
                                    ? 'Načítám přílohy…'
                                    : 'Načíst přílohy ke stažení'}
                                </button>
                              )}
                            </div>

                            {loadedFiles ? (
                              <div className="flex flex-wrap gap-3">
                                {loadedFiles.map((file) => (
                                  <a
                                    key={file.id}
                                    href={file.dataUrl}
                                    download={file.fileName}
                                    className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium bg-[#F5F6F7] border border-[#DDE2E8] hover:border-[#11161B] text-[#11161B]"
                                  >
                                    <Download className="w-3.5 h-3.5 text-[#D97706]" />
                                    {file.fileName} ({formatBytes(file.sizeBytes)})
                                  </a>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-[#475569] font-mono">
                                {inq.attachmentsMeta.join(' · ')}
                              </p>
                            )}
                          </div>
                        )}

                        {canManageInq ? (
                          <div className="pt-4 border-t border-[#DDE2E8] flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={noteDrafts[inq.id] ?? ''}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                              }
                              placeholder="Interní poznámka k zakázce…"
                              maxLength={1000}
                              className="flex-1 px-3 py-2 text-xs border border-[#DDE2E8] bg-[#F5F6F7] focus:bg-white focus:border-[#11161B] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => void handleSaveNote(inq.id)}
                              className="px-4 py-2 text-xs font-semibold bg-[#11161B] text-white hover:bg-[#232D36] shrink-0"
                            >
                              Uložit poznámku
                            </button>
                          </div>
                        ) : (
                          inq.adminNote && (
                            <p className="pt-3 border-t border-[#DDE2E8] text-xs text-[#475569]">
                              <strong className="text-[#11161B]">Interní poznámka:</strong>{' '}
                              {inq.adminNote}
                            </p>
                          )
                        )}
                      </article>
                    );
                  })}
                </div>
              )
            ) : tab === 'reviews' && canManageReviews ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <form
                  onSubmit={handleAddReview}
                  className="lg:col-span-5 bg-white border border-[#DDE2E8] p-6 space-y-4 h-fit"
                >
                  <h2 className="text-lg font-semibold text-[#11161B] flex items-center gap-2">
                    <Plus className="w-4 h-4 text-[#D97706]" />
                    Přidat novou referenci
                  </h2>
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder="Jméno zákazníka *"
                    className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8]"
                  />
                  <input
                    maxLength={80}
                    value={revRole}
                    onChange={(e) => setRevRole(e.target.value)}
                    placeholder="Role / firma (nepovinné)"
                    className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8]"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      required
                      minLength={2}
                      maxLength={60}
                      value={revLocation}
                      onChange={(e) => setRevLocation(e.target.value)}
                      placeholder="Obec *"
                      className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8]"
                    />
                    <input
                      required
                      minLength={4}
                      maxLength={30}
                      value={revDate}
                      onChange={(e) => setRevDate(e.target.value)}
                      placeholder="Období *"
                      className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={revCategory}
                      onChange={(e) => setRevCategory(e.target.value as ServiceCategory)}
                      className="w-full px-3 py-2 text-sm border border-[#DDE2E8] bg-white"
                    >
                      {CATEGORY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {SERVICE_LABELS[c]}
                        </option>
                      ))}
                    </select>
                    <select
                      value={revRating}
                      onChange={(e) => setRevRating(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-[#DDE2E8] bg-white"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} / 5 hvězd
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    required
                    minLength={10}
                    maxLength={1200}
                    rows={4}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="Text reference *"
                    className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8]"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 text-sm font-semibold bg-[#D97706] text-white hover:bg-[#B45309]"
                  >
                    Zveřejnit referenci na webu
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-4">
                  {reviews.length === 0 ? (
                    <div className="bg-white border border-[#DDE2E8] p-8 text-sm text-[#475569]">
                      Zatím nejsou uloženy žádné uživatelské recenze. Na webu jsou zobrazeny
                      výchozí ukázkové reference.
                    </div>
                  ) : (
                    reviews.map((rev) => (
                      <div key={rev.id} className="bg-white border border-[#DDE2E8] p-5">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div>
                            <div className="flex items-center gap-2 text-xs text-[#475569] mb-1">
                              <span
                                className={`font-semibold ${
                                  rev.approved ? 'text-[#059669]' : 'text-[#D97706]'
                                }`}
                              >
                                {rev.approved ? 'Zveřejněno' : 'Čeká na schválení'}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5 font-mono">
                                <Star className="w-3 h-3 fill-[#D97706] text-[#D97706]" />
                                {rev.rating}/5
                              </span>
                              <span>·</span>
                              <span>{rev.completedDate}</span>
                            </div>
                            <h3 className="font-semibold text-[#11161B]">
                              {rev.authorName} ({rev.location})
                            </h3>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleToggleReviewApproval(rev)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#DDE2E8] hover:border-[#11161B]"
                            >
                              <Check className="w-3.5 h-3.5" />
                              {rev.approved ? 'Skrýt' : 'Schválit'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteReview(rev.id)}
                              aria-label={`Smazat recenzi ${rev.authorName}`}
                              className="p-1.5 text-[#475569] hover:text-[#DC2626] border border-[#DDE2E8]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-[#475569] leading-relaxed">„{rev.comment}“</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : tab === 'projects' && canManageProjects ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <form
                  onSubmit={handleAddProject}
                  className="lg:col-span-5 bg-white border border-[#DDE2E8] p-6 space-y-4 h-fit"
                >
                  <h2 className="text-lg font-semibold text-[#11161B] flex items-center gap-2">
                    <Plus className="w-4 h-4 text-[#D97706]" />
                    Přidat realizaci do portfolia
                  </h2>
                  <input
                    required
                    minLength={3}
                    maxLength={120}
                    value={projTitle}
                    onChange={(e) => setProjTitle(e.target.value)}
                    placeholder="Název realizace *"
                    className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8]"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={projCategory}
                      onChange={(e) => setProjCategory(e.target.value as ServiceCategory)}
                      className="w-full px-3 py-2 text-sm border border-[#DDE2E8] bg-white"
                    >
                      {CATEGORY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {SERVICE_LABELS[c]}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      minLength={4}
                      maxLength={10}
                      value={projYear}
                      onChange={(e) => setProjYear(e.target.value)}
                      placeholder="Rok *"
                      className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8]"
                    />
                  </div>
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    value={projLocation}
                    onChange={(e) => setProjLocation(e.target.value)}
                    placeholder="Obec / lokalita *"
                    className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8]"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      maxLength={60}
                      value={projScope}
                      onChange={(e) => setProjScope(e.target.value)}
                      placeholder="Rozsah (např. 180 m³)"
                      className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8]"
                    />
                    <input
                      maxLength={60}
                      value={projDuration}
                      onChange={(e) => setProjDuration(e.target.value)}
                      placeholder="Trvání (např. 3 dny)"
                      className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8]"
                    />
                  </div>
                  <input
                    maxLength={100}
                    value={projMachine}
                    onChange={(e) => setProjMachine(e.target.value)}
                    placeholder="Použitá technika"
                    className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8]"
                  />
                  <select
                    value={projImageKey}
                    onChange={(e) => setProjImageKey(e.target.value as ImageKey)}
                    className="w-full px-3 py-2 text-sm border border-[#DDE2E8] bg-white"
                  >
                    {IMAGE_KEY_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        Foto: {opt.label}
                      </option>
                    ))}
                  </select>
                  <textarea
                    required
                    minLength={10}
                    maxLength={500}
                    rows={3}
                    value={projSummary}
                    onChange={(e) => setProjSummary(e.target.value)}
                    placeholder="Stručný popis zakázky *"
                    className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8]"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 text-sm font-semibold bg-[#D97706] text-white hover:bg-[#B45309]"
                  >
                    Uložit realizaci
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-4">
                  {projects.length === 0 ? (
                    <div className="bg-white border border-[#DDE2E8] p-8 text-sm text-[#475569]">
                      Zatím nejsou přidané žádné vlastní realizace. Na webu je zobrazeno 6
                      výchozích zakázek.
                    </div>
                  ) : (
                    projects.map((proj) => (
                      <div
                        key={proj.id}
                        className="bg-white border border-[#DDE2E8] p-4 flex items-center gap-4"
                      >
                        <img
                          src={IMAGE_MAP[proj.imageKey]}
                          alt={proj.title}
                          referrerPolicy="no-referrer"
                          className="w-24 h-20 object-cover shrink-0 bg-[#1A222A]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-[#475569]">
                            {SERVICE_LABELS[proj.category]} · {proj.location} · {proj.year}
                          </p>
                          <h3 className="font-semibold text-[#11161B] truncate">{proj.title}</h3>
                          <p className="text-xs text-[#475569] line-clamp-2 mt-1">
                            {proj.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProject(proj.id)}
                          aria-label={`Smazat realizaci ${proj.title}`}
                          className="p-2 text-[#475569] hover:text-[#DC2626] border border-[#DDE2E8] shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </main>
  );
}
