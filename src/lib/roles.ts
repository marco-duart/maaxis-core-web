export type OrgRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'SUPPORT';

const LABELS: Record<OrgRole, string> = { OWNER: 'Dono', ADMIN: 'Administrador', MEMBER: 'Equipe', SUPPORT: 'Suporte Maaxis' };
export const roleLabel = (role: OrgRole): string => LABELS[role];

/** Quem administra a empresa (edita dados, equipe, apps e suporte). O Core confere de novo; a tela só evita mostrar o que daria erro. */
export const canManage = (role: OrgRole): boolean => role !== 'MEMBER';
export const isOwner = (role: OrgRole): boolean => role === 'OWNER';
