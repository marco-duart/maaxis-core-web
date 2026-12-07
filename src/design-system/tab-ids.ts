/** Ids que ligam cada aba ao seu painel (aria-controls / aria-labelledby). */
export const tabId = (prefix: string, id: string): string => `${prefix}-tab-${id}`;
export const panelId = (prefix: string, id: string): string => `${prefix}-panel-${id}`;
