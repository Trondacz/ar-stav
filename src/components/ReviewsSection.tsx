import { CheckCircle2, Plus, Star, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  SERVICE_LABELS,
  type CustomerReview,
  type ServiceCategory,
} from '../data/arStavData';
import {
  db,
  generateDocId,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';

interface ReviewsSectionProps {
  reviews: CustomerReview[];
  canManageReviews: boolean;
  onReviewAdded: (review: CustomerReview, publishedImmediately: boolean) => void;
}

const REVIEW_CATEGORIES: ServiceCategory[] = [
  'zaklady',
  'zemni-vykopove',
  'inzenyrske-site',
  'teren-upravy',
  'bazeny',
  'demolice',
  'autodoprava',
];

export function ReviewsSection({
  reviews,
  canManageReviews,
  onReviewAdded,
}: ReviewsSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [location, setLocation] = useState('');
  const [projectType, setProjectType] = useState<ServiceCategory>('zaklady');
  const [rating, setRating] = useState(5);
  const [completedDate, setCompletedDate] = useState('2026');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return '5,0';
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1).replace('.', ',');
  }, [reviews]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanName = authorName.trim();
    const cleanRole = authorRole.trim();
    const cleanLoc = location.trim();
    const cleanDate = completedDate.trim();
    const cleanComment = comment.trim();

    if (cleanName.length < 2 || cleanName.length > 80) {
      setErrorMsg('Zadejte prosím jméno (2 až 80 znaků).');
      return;
    }
    if (cleanLoc.length < 2 || cleanLoc.length > 60) {
      setErrorMsg('Zadejte prosím obec nebo lokalitu (2 až 60 znaků).');
      return;
    }
    if (cleanDate.length < 4 || cleanDate.length > 30) {
      setErrorMsg('Zadejte prosím období realizace (např. Jaro 2026).');
      return;
    }
    if (cleanComment.length < 10 || cleanComment.length > 1200) {
      setErrorMsg('Recenze musí mít alespoň 10 znaků (max. 1200 znaků).');
      return;
    }

    setSubmitting(true);
    const id = generateDocId('rev');
    const approved = canManageReviews;

    const payload: Record<string, unknown> = {
      authorName: cleanName,
      location: cleanLoc,
      projectType,
      rating,
      comment: cleanComment,
      completedDate: cleanDate,
      approved,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanRole) {
      payload.authorRole = cleanRole.slice(0, 80);
    }

    try {
      await setDoc(doc(db, 'reviews', id), payload);
      const localReview: CustomerReview = {
        id,
        authorName: cleanName,
        authorRole: cleanRole || undefined,
        location: cleanLoc,
        projectType,
        rating,
        comment: cleanComment,
        completedDate: cleanDate,
        approved,
      };
      onReviewAdded(localReview, approved);

      setAuthorName('');
      setAuthorRole('');
      setLocation('');
      setComment('');
      setRating(5);
      setCompletedDate('2026');
      setSuccessMsg(
        approved
          ? 'Reference byla úspěšně přidána a ihned zveřejněna.'
          : 'Děkujeme za hodnocení! Vaše recenze byla uložena a po kontrole se zobrazí na webu.',
      );
      setFormOpen(false);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `reviews/${id}`);
      } catch {
        setErrorMsg('Recenzi se nepodařilo uložit. Zkuste to prosím znovu.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reference" className="py-20 sm:py-24 bg-[#F5F6F7] border-t border-[#DDE2E8]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#D97706] mb-2">Reference a recenze</p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#11161B] mb-3">
              Zkušenosti zákazníků z dokončených staveb
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#475569]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#11161B] font-mono tabular-nums">
                <Star className="w-4 h-4 fill-[#D97706] text-[#D97706]" aria-hidden="true" />
                {avgRating} / 5
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{reviews.length} zveřejněných hodnocení</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSuccessMsg('');
              setErrorMsg('');
              setFormOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold border border-[#11161B] text-[#11161B] bg-white hover:bg-[#11161B] hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Přidat recenzi
          </button>
        </div>

        {successMsg && (
          <div
            role="status"
            className="mb-8 flex items-start gap-3 bg-white border border-[#059669]/40 p-4 text-sm text-[#11161B]"
          >
            <CheckCircle2 className="w-5 h-5 text-[#059669] shrink-0 mt-0.5" />
            <p>{successMsg}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reviews.map((review) => (
            <figure
              key={review.id}
              className="bg-white border border-[#DDE2E8] p-7 sm:p-8 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-4 mb-5">
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={`Hodnocení ${review.rating} z 5 hvězd`}
                  >
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${
                          idx < review.rating
                            ? 'fill-[#D97706] text-[#D97706]'
                            : 'text-[#CBD5E1]'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <span className="text-xs text-[#475569] font-mono tabular-nums">
                    {review.completedDate}
                  </span>
                </div>

                <blockquote className="text-[15px] text-[#11161B] leading-relaxed mb-6">
                  „{review.comment}“
                </blockquote>
              </div>

              <figcaption className="pt-4 border-t border-[#DDE2E8] flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <div>
                  <span className="font-semibold text-[#11161B]">{review.authorName}</span>
                  {review.authorRole && (
                    <span className="text-[#475569]"> · {review.authorRole}</span>
                  )}
                </div>
                <span className="text-xs text-[#475569]">
                  {SERVICE_LABELS[review.projectType]} · {review.location}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      {/* Add review modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#11161B]/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="bg-white w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-2">
              <h3 id="review-modal-title" className="text-2xl font-semibold text-[#11161B]">
                Přidat zákaznickou recenzi
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Zavřít formulář recenze"
                className="p-1.5 -mr-1.5 -mt-1.5 text-[#475569] hover:text-[#11161B] hover:bg-[#F5F6F7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#475569] mb-6">
              {canManageReviews
                ? 'Máte oprávnění správce referencí — nová reference se zveřejní okamžitě.'
                : 'Podělte se o svou zkušenost se spoluprací. Recenze se zobrazí po schválení správcem.'}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div
                  role="alert"
                  className="bg-[#FEF2F2] border border-[#DC2626]/30 text-[#991B1B] px-4 py-3 text-sm"
                >
                  {errorMsg}
                </div>
              )}

              <div>
                <span className="block text-sm font-medium text-[#11161B] mb-2">Hodnocení</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`${value} z 5 hvězd`}
                      className="p-1.5 hover:bg-[#F5F6F7] transition-colors"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          value <= rating
                            ? 'fill-[#D97706] text-[#D97706]'
                            : 'text-[#CBD5E1]'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-mono text-[#475569] tabular-nums">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="rev-name"
                    className="block text-sm font-medium text-[#11161B] mb-1.5"
                  >
                    Jméno *
                  </label>
                  <input
                    id="rev-name"
                    type="text"
                    required
                    maxLength={80}
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Např. Jan Svoboda"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="rev-role"
                    className="block text-sm font-medium text-[#11161B] mb-1.5"
                  >
                    Role / firma (nepovinné)
                  </label>
                  <input
                    id="rev-role"
                    type="text"
                    maxLength={80}
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value)}
                    placeholder="Soukromý investor"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="rev-loc"
                    className="block text-sm font-medium text-[#11161B] mb-1.5"
                  >
                    Lokalita *
                  </label>
                  <input
                    id="rev-loc"
                    type="text"
                    required
                    maxLength={60}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Liberec"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="rev-type"
                    className="block text-sm font-medium text-[#11161B] mb-1.5"
                  >
                    Typ práce
                  </label>
                  <select
                    id="rev-type"
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value as ServiceCategory)}
                    className="w-full px-3 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
                  >
                    {REVIEW_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {SERVICE_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="rev-date"
                    className="block text-sm font-medium text-[#11161B] mb-1.5"
                  >
                    Období *
                  </label>
                  <input
                    id="rev-date"
                    type="text"
                    required
                    maxLength={30}
                    value={completedDate}
                    onChange={(e) => setCompletedDate(e.target.value)}
                    placeholder="Jaro 2026"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="rev-comment"
                  className="block text-sm font-medium text-[#11161B] mb-1.5"
                >
                  Vaše zkušenost *
                </label>
                <textarea
                  id="rev-comment"
                  rows={4}
                  required
                  minLength={10}
                  maxLength={1200}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Jak probíhala domluva, termín a výsledek práce?"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none resize-y"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2.5 text-sm font-medium text-[#475569] hover:text-[#11161B]"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 text-sm font-semibold bg-[#D97706] text-white hover:bg-[#B45309] disabled:opacity-60 transition-colors"
                >
                  {submitting
                    ? 'Ukládám…'
                    : canManageReviews
                      ? 'Zveřejnit referenci'
                      : 'Odeslat recenzi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
