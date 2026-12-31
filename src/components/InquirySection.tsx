import {
  CheckCircle2,
  FileText,
  Mail,
  MapPin,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  SERVICE_LABELS,
  TIMEFRAME_LABELS,
  type InquiryServiceType,
  type InquiryTimeframe,
} from '../data/arStavData';
import {
  ACCEPTED_FILE_EXTENSIONS,
  formatBytes,
  MAX_ATTACHMENTS,
  MAX_FILE_BYTES,
  prepareAttachment,
  type PreparedAttachment,
} from '../lib/fileUtils';
import {
  db,
  generateDocId,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';

interface InquiryPrefill {
  serviceType?: InquiryServiceType;
  note?: string;
  key: number;
}

interface InquirySectionProps {
  prefill: InquiryPrefill | null;
}

const SERVICE_OPTIONS: InquiryServiceType[] = [
  'zemni-vykopove',
  'inzenyrske-site',
  'zaklady',
  'teren-upravy',
  'bazeny',
  'demolice',
  'autodoprava',
  'jine',
];

const TIMEFRAME_OPTIONS: InquiryTimeframe[] = [
  'co-nejdrive',
  'do-mesice',
  'do-3-mesicu',
  'planuji',
];

export function InquirySection({ prefill }: InquirySectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [serviceType, setServiceType] = useState<InquiryServiceType>('zemni-vykopove');
  const [timeframe, setTimeframe] = useState<InquiryTimeframe>('do-mesice');
  const [message, setMessage] = useState('');
  const [attachments, setAttachments] = useState<PreparedAttachment[]>([]);
  const [fileError, setFileError] = useState('');
  const [formError, setFormError] = useState('');
  const [processingFiles, setProcessingFiles] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<{ id: string; fileCount: number } | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.serviceType) setServiceType(prefill.serviceType);
    if (prefill.note) setMessage(prefill.note);
    setSubmittedRef(null);
  }, [prefill]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setFileError('');

    const remainingSlots = MAX_ATTACHMENTS - attachments.length;
    if (remainingSlots <= 0) {
      setFileError(`Lze připojit maximálně ${MAX_ATTACHMENTS} souborů.`);
      return;
    }

    const incomingFiles = Array.from(fileList).slice(0, remainingSlots);
    if (fileList.length > remainingSlots) {
      setFileError(`Přidáno prvních ${remainingSlots} souborů (limit je ${MAX_ATTACHMENTS}).`);
    }

    setProcessingFiles(true);
    const prepared: PreparedAttachment[] = [];
    const errors: string[] = [];

    for (const file of incomingFiles) {
      try {
        const item = await prepareAttachment(file, generateDocId('att'));
        prepared.push(item);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : 'Soubor nelze zpracovat.');
      }
    }

    if (prepared.length > 0) {
      setAttachments((prev) => [...prev, ...prepared].slice(0, MAX_ATTACHMENTS));
    }
    if (errors.length > 0) {
      setFileError(errors.join(' '));
    }
    setProcessingFiles(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    void handleFiles(e.dataTransfer.files);
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
    setFileError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanLocation = location.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      setFormError('Vyplňte prosím jméno nebo název firmy (2–100 znaků).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 120) {
      setFormError('Zadejte prosím platnou e-mailovou adresu.');
      return;
    }
    if (cleanPhone.length < 6 || cleanPhone.length > 30) {
      setFormError('Zadejte prosím platné telefonní číslo.');
      return;
    }
    if (cleanLocation.length < 2 || cleanLocation.length > 100) {
      setFormError('Uveďte prosím obec nebo lokalitu realizace.');
      return;
    }
    if (cleanMessage.length < 10 || cleanMessage.length > 3000) {
      setFormError('Popište prosím stručně rozsah prací (min. 10 znaků).');
      return;
    }

    setSubmitting(true);
    const inquiryId = generateDocId('pop');
    const attachmentsMeta = attachments.map((att) =>
      `${att.fileName} · ${formatBytes(att.sizeBytes)}`.slice(0, 240),
    );

    try {
      // Atomic batch write: parent inquiry + attachment subcollection docs
      const batch = writeBatch(db);
      const inquiryRef = doc(db, 'inquiries', inquiryId);
      batch.set(inquiryRef, {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        location: cleanLocation,
        serviceType,
        timeframe,
        message: cleanMessage,
        attachmentCount: attachments.length,
        attachmentsMeta,
        status: 'nova',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const att of attachments) {
        const attRef = doc(db, 'inquiries', inquiryId, 'attachments', att.id);
        batch.set(attRef, {
          inquiryId,
          fileName: att.fileName,
          mimeType: att.mimeType,
          sizeBytes: att.sizeBytes,
          dataUrl: att.dataUrl,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setSubmittedRef({
        id: inquiryId.slice(-8).toUpperCase(),
        fileCount: attachments.length,
      });

      setName('');
      setEmail('');
      setPhone('');
      setLocation('');
      setMessage('');
      setAttachments([]);
      setFileError('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `inquiries/${inquiryId}`);
      } catch {
        setFormError(
          'Poptávku se nepodařilo odeslat. Zkontrolujte prosím připojení a zkuste to znovu.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="poptavka" className="py-20 sm:py-24 bg-[#11161B] text-white">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        {/* Left editorial column */}
        <div className="lg:col-span-5">
          <p className="text-sm font-medium text-[#F59E0B] mb-3">Nezávazná poptávka</p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white mb-5">
            Pošlete nám zadání i s přílohami k nacenění
          </h2>
          <p className="text-[15px] text-slate-300 leading-relaxed mb-8">
            Přiložte fotky pozemku, náčrt, výkres nebo situaci stavby. Podle podkladů rychleji
            navrhneme vhodnou techniku a připravíme přesnější cenový odhad bez zbytečných
            dohadů na místě.
          </p>

          <div className="space-y-5 pt-6 border-t border-white/15 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold text-white">Oblast působení</p>
                <p className="text-slate-300">Liberec, Frýdlant v Čechách a okolí</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold text-white">Webová doména</p>
                <p className="text-slate-300 font-mono text-xs mt-0.5">ar-stav.cz</p>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-white/15">
            <p className="text-xs font-medium text-slate-300 mb-3">Co se vyplatí uvést</p>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>— Přibližné rozměry výkopu nebo plochy (m / m²)</li>
              <li>— Šířku vjezdu pro průjezd techniky na pozemek</li>
              <li>— Zda potřebujete i odvoz zeminy nebo dovoz štěrku</li>
              <li>— Preferovaný měsíc nebo týden realizace</li>
            </ul>
          </div>
        </div>

        {/* Right form surface */}
        <div className="lg:col-span-7 bg-white text-[#11161B] p-6 sm:p-9">
          {submittedRef ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="w-12 h-12 text-[#059669] mx-auto mb-4" />
              <h3 className="text-2xl font-semibold text-[#11161B] mb-2">
                Poptávka byla úspěšně odeslána
              </h3>
              <p className="text-sm text-[#475569] max-w-md mx-auto mb-6 leading-relaxed">
                Evidujeme vaše zadání pod číslem{' '}
                <span className="font-mono font-semibold text-[#11161B]">{submittedRef.id}</span>
                {submittedRef.fileCount > 0 &&
                  ` včetně ${submittedRef.fileCount} nahraných příloh`}
                . Ozveme se vám co nejdříve na uvedený kontakt.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedRef(null)}
                className="px-6 py-2.5 text-sm font-semibold bg-[#11161B] text-white hover:bg-[#232D36] transition-colors"
              >
                Odeslat další poptávku
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {formError && (
                <div
                  role="alert"
                  className="bg-[#FEF2F2] border border-[#DC2626]/30 text-[#991B1B] px-4 py-3 text-sm"
                >
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="inq-name"
                    className="block text-sm font-medium text-[#11161B] mb-1.5"
                  >
                    Jméno a příjmení / firma *
                  </label>
                  <input
                    id="inq-name"
                    type="text"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Např. Petr Dvořák"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inq-loc"
                    className="block text-sm font-medium text-[#11161B] mb-1.5"
                  >
                    Obec realizace *
                  </label>
                  <input
                    id="inq-loc"
                    type="text"
                    required
                    maxLength={100}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Liberec, Frýdlant…"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="inq-email"
                    className="block text-sm font-medium text-[#11161B] mb-1.5"
                  >
                    E-mail *
                  </label>
                  <input
                    id="inq-email"
                    type="email"
                    required
                    maxLength={120}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jmeno@domena.cz"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inq-phone"
                    className="block text-sm font-medium text-[#11161B] mb-1.5"
                  >
                    Telefon *
                  </label>
                  <input
                    id="inq-phone"
                    type="tel"
                    required
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+420 777 000 000"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="inq-service"
                    className="block text-sm font-medium text-[#11161B] mb-1.5"
                  >
                    Typ práce *
                  </label>
                  <select
                    id="inq-service"
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value as InquiryServiceType)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
                  >
                    {SERVICE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {SERVICE_LABELS[opt]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="inq-timeframe"
                    className="block text-sm font-medium text-[#11161B] mb-1.5"
                  >
                    Preferovaný termín
                  </label>
                  <select
                    id="inq-timeframe"
                    value={timeframe}
                    onChange={(e) => setTimeframe(e.target.value as InquiryTimeframe)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
                  >
                    {TIMEFRAME_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {TIMEFRAME_LABELS[opt]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="inq-message"
                  className="block text-sm font-medium text-[#11161B] mb-1.5"
                >
                  Popis zakázky *
                </label>
                <textarea
                  id="inq-message"
                  rows={4}
                  required
                  minLength={10}
                  maxLength={3000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Popište prosím požadované práce, přibližné rozměry, přístupnost pro techniku a případný odvoz materiálu…"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none resize-y"
                />
              </div>

              {/* File Upload Dropzone */}
              <div>
                <span className="block text-sm font-medium text-[#11161B] mb-1.5">
                  Přílohy (fotografie, PDF, výkresy)
                </span>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`border border-dashed p-5 text-center transition-colors cursor-pointer ${
                    dragActive
                      ? 'border-[#D97706] bg-[#FFFBEB]'
                      : 'border-[#94A3B8] bg-[#F5F6F7] hover:border-[#11161B]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={ACCEPTED_FILE_EXTENSIONS}
                    onChange={(e) => void handleFiles(e.target.files)}
                    className="sr-only"
                    aria-label="Nahrát přílohy k poptávce"
                  />
                  <Upload className="w-5 h-5 mx-auto mb-2 text-[#475569]" aria-hidden="true" />
                  <p className="text-sm font-medium text-[#11161B]">
                    {processingFiles
                      ? 'Zpracovávám vybrané soubory…'
                      : 'Klikněte nebo přetáhněte soubory sem'}
                  </p>
                  <p className="text-xs text-[#475569] mt-1">
                    Max. {MAX_ATTACHMENTS} souborů · PDF, JPG, PNG, DWG, DOC, XLS · do{' '}
                    {formatBytes(MAX_FILE_BYTES)} na soubor (fotky se automaticky zmenší)
                  </p>
                </div>

                {fileError && (
                  <p role="alert" className="text-xs text-[#B91C1C] mt-2">
                    {fileError}
                  </p>
                )}

                {attachments.length > 0 && (
                  <ul className="mt-3 divide-y divide-[#DDE2E8] border border-[#DDE2E8]">
                    {attachments.map((att) => (
                      <li
                        key={att.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm bg-white"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-[#D97706] shrink-0" />
                          <div className="min-w-0">
                            <p className="font-medium text-[#11161B] truncate">{att.fileName}</p>
                            <p className="text-xs text-[#475569] font-mono tabular-nums">
                              {formatBytes(att.sizeBytes)}
                              {att.compressed ? ' · optimalizováno' : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeAttachment(att.id);
                          }}
                          aria-label={`Odstranit soubor ${att.fileName}`}
                          className="p-1.5 text-[#475569] hover:text-[#DC2626] shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting || processingFiles}
                  className="w-full py-3.5 px-6 text-sm font-semibold bg-[#D97706] text-white hover:bg-[#B45309] disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Odesílám poptávku…' : 'Odeslat nezávaznou poptávku'}
                </button>
                <p className="text-xs text-[#475569] mt-3 text-center">
                  Odeslané údaje a soubory vidí pouze správce firmy pro účely vypracování nabídky.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
