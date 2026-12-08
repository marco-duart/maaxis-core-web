import type { components } from '@/api/schema';

type Organization = components['schemas']['Organization'];
type Membership = components['schemas']['Membership'];
type Entitlement = components['schemas']['Entitlement'];
type User = components['schemas']['User'];

export const ORG_ID = '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f4a5b';
export const ME_ID = '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f0001';
const NOW = '2026-12-07T12:00:00.000Z';

export const user = (over: Partial<User> = {}): User => ({ id: ME_ID, name: 'Ana Souza', email: 'ana@exemplo.com', emailVerified: true, phone: null, avatarUrl: null, status: 'ACTIVE', platformRole: 'NONE', createdAt: NOW, updatedAt: NOW, version: 1, ...over });

export const organization = (over: Partial<Organization> = {}): Organization => ({
  id: ORG_ID, name: 'Pastelaria do Zé', legalName: null, documentType: null, document: null, whatsapp: '+5562999991234', email: null, description: null, address: null,
  logoUrl: null, logoPublicId: null, brand: { primaryColor: '#8F94FF', secondaryColor: '#38BDF8' }, status: 'ACTIVE', supportAccessAllowed: false,
  apps: [{ app: 'dita', status: 'ACTIVE', activatedAt: NOW }], payments: { status: 'NONE', axisTenantId: null, methods: [] }, createdAt: NOW, updatedAt: NOW, version: 3, ...over,
});

export const freeFeatures: Entitlement['features'] = {
  'org.max_members': 3, 'catalog.max_categories': 15, 'catalog.max_products': 30, 'catalog.stock': false,
  'dita.ai_mode': 'byok', 'dita.agent': false, 'dita.max_messages_month': 500, 'dita.max_staff': 1,
  'dita.reminders': false, 'dita.collections': false, 'dita.recurring_charges': false, 'dita.contracts': false, 'dita.payments': false,
  'mostra-ai.max_locations': 10, 'mostra-ai.max_tables': 2, 'mostra-ai.comanda': false, 'mostra-ai.appointments': true, 'mostra-ai.payments': false, 'payments.links': false,
  'profyla.max_open_processes': 1, 'profyla.talent_pool': false, 'profyla.export': false,
  'support.maaxis_access': false, 'support.priority': false,
};

export const entitlement = (over: Partial<Entitlement> = {}): Entitlement => ({ orgId: ORG_ID, planKey: 'gratuito', effectivePlan: 'gratuito', validUntil: null, features: freeFeatures, updatedAt: NOW, version: 1, ...over });

export const membership = (over: Partial<Membership> = {}): Membership => ({
  id: '0193b2a4-1f0e-7c3d-8a9b-0c1d2e3f0101', orgId: ORG_ID, userId: ME_ID, role: 'OWNER', appRoles: {}, status: 'ACTIVE', expiresAt: null,
  user: { id: ME_ID, name: 'Ana Souza', email: 'ana@exemplo.com', avatarUrl: null, status: 'ACTIVE', version: 1 }, createdAt: NOW, updatedAt: NOW, version: 1, ...over,
});

export interface OrgItemOver {
  organization?: Partial<Organization>;
  membership?: Partial<Membership>;
  entitlement?: Partial<Entitlement> | null;
  orgTermsAccepted?: boolean;
}

/** Um item de `GET /api/v1/me/orgs`. */
export const orgItem = (over: OrgItemOver = {}) => ({
  organization: organization(over.organization),
  membership: membership(over.membership),
  entitlement: over.entitlement === null ? null : entitlement(over.entitlement),
  orgTermsAccepted: over.orgTermsAccepted ?? true,
});
