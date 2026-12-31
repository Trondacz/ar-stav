export interface CollaboratorPermissions {
  readInquiries: boolean;
  manageInquiries: boolean;
  deleteInquiries: boolean;
  manageReviews: boolean;
  manageProjects: boolean;
}

export type RolePresetId = 'obchodnik' | 'editor' | 'zastupce' | 'vlastni';

export interface CollaboratorRecord {
  id: string;
  email: string;
  displayName: string;
  roleLabel: string;
  active: boolean;
  permissions: CollaboratorPermissions;
  note?: string;
}

export interface AccessContext {
  isOwner: boolean;
  isCollaborator: boolean;
  active: boolean;
  roleLabel: string;
  displayName: string;
  permissions: CollaboratorPermissions;
  canAccessAdmin: boolean;
}

export const EMPTY_PERMISSIONS: CollaboratorPermissions = {
  readInquiries: false,
  manageInquiries: false,
  deleteInquiries: false,
  manageReviews: false,
  manageProjects: false,
};

export const FULL_COLLABORATOR_PERMISSIONS: CollaboratorPermissions = {
  readInquiries: true,
  manageInquiries: true,
  deleteInquiries: true,
  manageReviews: true,
  manageProjects: true,
};

export const ROLE_PRESETS: {
  id: RolePresetId;
  label: string;
  description: string;
  permissions: CollaboratorPermissions;
}[] = [
  {
    id: 'obchodnik',
    label: 'Obchodník',
    description: 'Čte poptávky, stahuje přílohy a mění stav i interní poznámky.',
    permissions: {
      readInquiries: true,
      manageInquiries: true,
      deleteInquiries: false,
      manageReviews: false,
      manageProjects: false,
    },
  },
  {
    id: 'editor',
    label: 'Editor obsahu',
    description: 'Spravuje portfolio realizací a schvaluje či přidává zákaznické reference.',
    permissions: {
      readInquiries: false,
      manageInquiries: false,
      deleteInquiries: false,
      manageReviews: true,
      manageProjects: true,
    },
  },
  {
    id: 'zastupce',
    label: 'Zástupce správce',
    description: 'Plný přístup k poptávkám, recenzím i realizacím (bez správy týmu a rolí).',
    permissions: {
      readInquiries: true,
      manageInquiries: true,
      deleteInquiries: true,
      manageReviews: true,
      manageProjects: true,
    },
  },
];

export const PERMISSION_DEFINITIONS: {
  key: keyof CollaboratorPermissions;
  label: string;
  description: string;
  requires?: keyof CollaboratorPermissions;
}[] = [
  {
    key: 'readInquiries',
    label: 'Číst poptávky a přílohy',
    description: 'Zobrazit kontakty zákazníků, text poptávek a stahovat nahrané soubory.',
  },
  {
    key: 'manageInquiries',
    label: 'Upravovat stav a poznámky poptávek',
    description: 'Měnit stav (Nová, V řešení, Naceněno, Dokončeno) a zapisovat interní poznámky.',
    requires: 'readInquiries',
  },
  {
    key: 'deleteInquiries',
    label: 'Mazat poptávky a přílohy',
    description: 'Trvale odstraňovat vyřízené nebo nevyžádané poptávky včetně souborů.',
    requires: 'readInquiries',
  },
  {
    key: 'manageReviews',
    label: 'Spravovat reference a recenze',
    description: 'Schvalovat příchozí recenze, přidávat nové a skrývat či mazat existující.',
  },
  {
    key: 'manageProjects',
    label: 'Spravovat portfolio realizací',
    description: 'Přidávat nové zakázky a odstraňovat položky v portfoliu realizací.',
  },
];

export function hasAnyPermission(perms: CollaboratorPermissions): boolean {
  return (
    perms.readInquiries ||
    perms.manageInquiries ||
    perms.deleteInquiries ||
    perms.manageReviews ||
    perms.manageProjects
  );
}

export function normalizePermissions(
  perms: CollaboratorPermissions,
): CollaboratorPermissions {
  const read = perms.readInquiries || perms.manageInquiries || perms.deleteInquiries;
  return {
    readInquiries: read,
    manageInquiries: read ? perms.manageInquiries : false,
    deleteInquiries: read ? perms.deleteInquiries : false,
    manageReviews: perms.manageReviews,
    manageProjects: perms.manageProjects,
  };
}

export function detectPresetLabel(perms: CollaboratorPermissions): string {
  const match = ROLE_PRESETS.find(
    (preset) =>
      preset.permissions.readInquiries === perms.readInquiries &&
      preset.permissions.manageInquiries === perms.manageInquiries &&
      preset.permissions.deleteInquiries === perms.deleteInquiries &&
      preset.permissions.manageReviews === perms.manageReviews &&
      preset.permissions.manageProjects === perms.manageProjects,
  );
  return match ? match.label : 'Vlastní role';
}

export function summarizePermissions(perms: CollaboratorPermissions): string[] {
  const list: string[] = [];
  if (perms.readInquiries) {
    if (perms.manageInquiries && perms.deleteInquiries) {
      list.push('Poptávky (plný přístup)');
    } else if (perms.manageInquiries) {
      list.push('Poptávky (čtení a úpravy)');
    } else if (perms.deleteInquiries) {
      list.push('Poptávky (čtení a mazání)');
    } else {
      list.push('Poptávky (jen čtení)');
    }
  }
  if (perms.manageReviews) list.push('Reference a recenze');
  if (perms.manageProjects) list.push('Portfolio realizací');
  return list;
}

export function normalizeEmailKey(email: string): string {
  return email.trim().toLowerCase();
}
