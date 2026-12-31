import {
  Check,
  Pencil,
  Plus,
  Power,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  detectPresetLabel,
  hasAnyPermission,
  normalizeEmailKey,
  normalizePermissions,
  PERMISSION_DEFINITIONS,
  ROLE_PRESETS,
  summarizePermissions,
  type CollaboratorPermissions,
  type CollaboratorRecord,
} from '../lib/permissions';

interface TeamManagementTabProps {
  collaborators: CollaboratorRecord[];
  onChanged: (next: CollaboratorRecord[]) => void;
}

const EMAIL_PATTERN = /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/;

export function TeamManagementTab({ collaborators, onChanged }: TeamManagementTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [roleLabel, setRoleLabel] = useState(ROLE_PRESETS[0].label);
  const [permissions, setPermissions] = useState<CollaboratorPermissions>({
    ...ROLE_PRESETS[0].permissions,
  });
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setEmail('');
    setDisplayName('');
    setRoleLabel(ROLE_PRESETS[0].label);
    setPermissions({ ...ROLE_PRESETS[0].permissions });
    setNote('');
    setErrorMsg('');
  };

  const applyPreset = (presetId: string) => {
    const preset = ROLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setPermissions({ ...preset.permissions });
    setRoleLabel(preset.label);
  };

  const togglePermission = (key: keyof CollaboratorPermissions) => {
    setPermissions((prev) => {
      const nextRaw = { ...prev, [key]: !prev[key] };
      if (key === 'readInquiries' && !nextRaw.readInquiries) {
        nextRaw.manageInquiries = false;
        nextRaw.deleteInquiries = false;
      }
      const normalized = normalizePermissions(nextRaw);
      setRoleLabel(detectPresetLabel(normalized));
      return normalized;
    });
  };

  const handleEditStart = (person: CollaboratorRecord) => {
    setErrorMsg('');
    setSuccessMsg('');
    setEditingId(person.id);
    setEmail(person.email);
    setDisplayName(person.displayName);
    setRoleLabel(person.roleLabel);
    setPermissions({ ...person.permissions });
    setNote(person.note || '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const normalizedEmail = normalizeEmailKey(email);
    const cleanName = displayName.trim();
    const cleanRoleLabel = roleLabel.trim() || detectPresetLabel(permissions);
    const cleanNote = note.trim().slice(0, 300);
    const normalizedPerms = normalizePermissions(permissions);

    if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 120) {
      setErrorMsg('Zadejte prosím platný Google e-mail uživatele.');
      return;
    }
    if (normalizedEmail === ADMIN_EMAIL.toLowerCase()) {
      setErrorMsg('Vlastník webu má automaticky plná oprávnění — nelze jej přidat jako spolupracovníka.');
      return;
    }
    if (cleanName.length < 2 || cleanName.length > 80) {
      setErrorMsg('Zadejte prosím jméno osoby (2 až 80 znaků).');
      return;
    }
    if (!hasAnyPermission(normalizedPerms)) {
      setErrorMsg('Vyberte prosím alespoň jedno oprávnění pro tuto osobu.');
      return;
    }

    if (!editingId && collaborators.some((c) => c.id === normalizedEmail)) {
      setErrorMsg('Tento e-mail již v týmu existuje. Klikněte u něj na Upravit pro změnu pravidel.');
      return;
    }

    setSaving(true);
    const path = `collaborators/${normalizedEmail}`;
    try {
      if (editingId) {
        const updatePayload: Record<string, unknown> = {
          displayName: cleanName,
          roleLabel: cleanRoleLabel.slice(0, 60),
          active: collaborators.find((c) => c.id === editingId)?.active ?? true,
          permissions: normalizedPerms,
          updatedAt: serverTimestamp(),
        };
        if (cleanNote) updatePayload.note = cleanNote;
        await updateDoc(doc(db, 'collaborators', editingId), updatePayload);

        const next = collaborators.map((c) =>
          c.id === editingId
            ? {
                ...c,
                displayName: cleanName,
                roleLabel: cleanRoleLabel.slice(0, 60),
                permissions: normalizedPerms,
                note: cleanNote || undefined,
              }
            : c,
        );
        onChanged(next);
        setSuccessMsg(`Oprávnění pro „${cleanName}“ byla aktualizována.`);
        resetForm();
      } else {
        const createPayload: Record<string, unknown> = {
          email: normalizedEmail,
          displayName: cleanName,
          roleLabel: cleanRoleLabel.slice(0, 60),
          active: true,
          permissions: normalizedPerms,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (cleanNote) createPayload.note = cleanNote;
        await setDoc(doc(db, 'collaborators', normalizedEmail), createPayload);

        const newRecord: CollaboratorRecord = {
          id: normalizedEmail,
          email: normalizedEmail,
          displayName: cleanName,
          roleLabel: cleanRoleLabel.slice(0, 60),
          active: true,
          permissions: normalizedPerms,
          note: cleanNote || undefined,
        };
        onChanged([newRecord, ...collaborators]);
        setSuccessMsg(
          `Osoba „${cleanName}“ (${normalizedEmail}) byla přidána. Po přihlášení svým účtem Google bude mít přiřazená práva.`,
        );
        resetForm();
      }
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          editingId ? OperationType.UPDATE : OperationType.CREATE,
          path,
        );
      } catch {
        setErrorMsg('Uložení oprávnění se nezdařilo. Zkuste to prosím znovu.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (person: CollaboratorRecord) => {
    setErrorMsg('');
    setSuccessMsg('');
    const path = `collaborators/${person.id}`;
    try {
      await updateDoc(doc(db, 'collaborators', person.id), {
        active: !person.active,
        updatedAt: serverTimestamp(),
      });
      onChanged(
        collaborators.map((c) => (c.id === person.id ? { ...c, active: !c.active } : c)),
      );
      setSuccessMsg(
        !person.active
          ? `Přístup pro „${person.displayName}“ byl znovu aktivován.`
          : `Přístup pro „${person.displayName}“ byl pozastaven.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDelete = async (person: CollaboratorRecord) => {
    setErrorMsg('');
    setSuccessMsg('');
    const path = `collaborators/${person.id}`;
    try {
      await deleteDoc(doc(db, 'collaborators', person.id));
      onChanged(collaborators.filter((c) => c.id !== person.id));
      if (editingId === person.id) resetForm();
      setSuccessMsg(`Osoba „${person.displayName}“ byla odebrána ze správy webu.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Add / Edit collaborator form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white border border-[#DDE2E8] p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#11161B] flex items-center gap-2">
              {editingId ? (
                <Pencil className="w-4 h-4 text-[#D97706]" />
              ) : (
                <Plus className="w-4 h-4 text-[#D97706]" />
              )}
              {editingId ? 'Upravit oprávnění osoby' : 'Přidat osobu a určit role'}
            </h2>
            <p className="text-xs text-[#475569] mt-1 leading-relaxed">
              Zadejte Google e-mail spolupracovníka a vyberte, co smí na webu zobrazovat nebo
              upravovat.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              aria-label="Zrušit úpravu"
              className="p-1 text-[#475569] hover:text-[#11161B]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="bg-[#FEF2F2] border border-[#DC2626]/30 text-[#991B1B] px-3.5 py-2.5 text-xs"
          >
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="bg-[#ECFDF5] border border-[#059669]/30 text-[#065F46] px-3.5 py-2.5 text-xs flex items-start gap-2"
          >
            <Check className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label
              htmlFor="collab-email"
              className="block text-xs font-medium text-[#11161B] mb-1"
            >
              Google e-mail uživatele *
            </label>
            <input
              id="collab-email"
              type="email"
              required
              disabled={Boolean(editingId)}
              maxLength={120}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="kolega@gmail.com"
              className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8] bg-white text-[#11161B] disabled:bg-[#F5F6F7] disabled:text-[#475569] focus:border-[#11161B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="collab-name"
                className="block text-xs font-medium text-[#11161B] mb-1"
              >
                Jméno *
              </label>
              <input
                id="collab-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Jan Novák"
                className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="collab-role"
                className="block text-xs font-medium text-[#11161B] mb-1"
              >
                Název role
              </label>
              <input
                id="collab-role"
                type="text"
                maxLength={60}
                value={roleLabel}
                onChange={(e) => setRoleLabel(e.target.value)}
                placeholder="Obchodník"
                className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Role presets */}
        <div>
          <span className="block text-xs font-medium text-[#11161B] mb-2">
            Rychlá šablona role
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {ROLE_PRESETS.map((preset) => {
              const active = detectPresetLabel(permissions) === preset.label;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={`px-3 py-2 text-xs font-medium border text-left transition-colors ${
                    active
                      ? 'bg-[#11161B] text-white border-[#11161B]'
                      : 'bg-[#F5F6F7] text-[#11161B] border-[#DDE2E8] hover:border-[#94A3B8]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Individual permission checkboxes */}
        <div className="space-y-2.5 pt-2 border-t border-[#DDE2E8]">
          <span className="block text-xs font-medium text-[#11161B]">
            Konkrétní pravidla přístupu
          </span>
          {PERMISSION_DEFINITIONS.map((def) => {
            const checked = permissions[def.key];
            return (
              <label
                key={def.key}
                className="flex items-start gap-3 p-2.5 border border-[#DDE2E8] hover:bg-[#F5F6F7]/70 cursor-pointer transition-colors"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => togglePermission(def.key)}
                  className="mt-0.5 w-4 h-4 accent-[#D97706] shrink-0"
                />
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-[#11161B]">
                    {def.label}
                  </span>
                  <span className="block text-[11px] text-[#475569] leading-snug mt-0.5">
                    {def.description}
                  </span>
                </div>
              </label>
            );
          })}
        </div>

        <div>
          <label
            htmlFor="collab-note"
            className="block text-xs font-medium text-[#11161B] mb-1"
          >
            Interní poznámka (nepovinné)
          </label>
          <input
            id="collab-note"
            type="text"
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Např. zastupuje poptávky pro Frýdlantsko"
            className="w-full px-3.5 py-2 text-sm border border-[#DDE2E8] bg-white text-[#11161B] focus:border-[#11161B] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-2.5 px-4 text-sm font-semibold bg-[#D97706] text-white hover:bg-[#B45309] disabled:opacity-60 transition-colors"
          >
            {saving
              ? 'Ukládám…'
              : editingId
                ? 'Uložit změny oprávnění'
                : 'Udělit přístup'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="py-2.5 px-4 text-sm font-medium border border-[#DDE2E8] text-[#475569] hover:text-[#11161B]"
            >
              Zrušit
            </button>
          )}
        </div>
      </form>

      {/* Active team list */}
      <div className="lg:col-span-7 space-y-4">
        {/* Owner fixed row */}
        <div className="bg-[#11161B] text-white p-5 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-[#F59E0B] font-medium mb-0.5">
                Vlastník webu · Trvalá plná práva
              </p>
              <p className="font-mono text-sm text-white">{ADMIN_EMAIL}</p>
              <p className="text-xs text-slate-300 mt-1">
                Jako jediný může přidávat, upravovat, pozastavovat a odebírat role ostatních osob.
              </p>
            </div>
          </div>
        </div>

        {collaborators.length === 0 ? (
          <div className="bg-white border border-[#DDE2E8] p-8 text-sm text-[#475569] leading-relaxed">
            Zatím jste nepřidal žádné další osoby. Vyplňte formulář vlevo a zadejte Google e-mail
            kolegy — jakmile se na webu přihlásí v sekci Správa, uvidí přesně jen ty části, které mu
            povolíte.
          </div>
        ) : (
          <div className="space-y-3">
            {collaborators.map((person) => {
              const summary = summarizePermissions(person.permissions);
              return (
                <article
                  key={person.id}
                  className={`bg-white border p-5 transition-colors ${
                    person.active ? 'border-[#DDE2E8]' : 'border-[#DDE2E8] opacity-75 bg-[#F5F6F7]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#475569] mb-1">
                        <span
                          className={`font-semibold ${
                            person.active ? 'text-[#059669]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {person.active ? 'Aktivní přístup' : 'Pozastaveno'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{person.roleLabel}</span>
                      </div>
                      <h3 className="text-base font-semibold text-[#11161B]">
                        {person.displayName}
                      </h3>
                      <p className="font-mono text-xs text-[#475569] mt-0.5 truncate">
                        {person.email}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditStart(person)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#DDE2E8] text-[#11161B] hover:border-[#11161B]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Upravit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(person)}
                        title={person.active ? 'Pozastavit přístup' : 'Obnovit přístup'}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#DDE2E8] text-[#475569] hover:text-[#11161B] hover:border-[#11161B]"
                      >
                        <Power className="w-3.5 h-3.5" />
                        {person.active ? 'Pozastavit' : 'Obnovit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(person)}
                        aria-label={`Odebrat uživatele ${person.displayName}`}
                        className="p-1.5 text-[#475569] hover:text-[#DC2626] border border-[#DDE2E8]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#DDE2E8] flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#11161B]">
                    <span className="text-[#475569]">Oprávnění:</span>
                    {summary.map((item, idx) => (
                      <span key={item} className="font-medium">
                        {item}
                        {idx < summary.length - 1 ? ' ·' : ''}
                      </span>
                    ))}
                  </div>

                  {person.note && (
                    <p className="text-xs text-[#475569] mt-2">Poznámka: {person.note}</p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
