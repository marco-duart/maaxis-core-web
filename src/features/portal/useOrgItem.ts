import { useOutletContext } from 'react-router';
import type { components } from '@/api/schema';

export type OrgItem = {
  organization: components['schemas']['Organization'];
  membership: components['schemas']['Membership'];
  entitlement: components['schemas']['Entitlement'] | null;
  orgTermsAccepted: boolean;
};

/** A empresa aberta em `/empresas/:id` (entregue pelo OrgLayout às telas filhas). */
export function useOrgItem(): OrgItem {
  return useOutletContext<OrgItem>();
}
