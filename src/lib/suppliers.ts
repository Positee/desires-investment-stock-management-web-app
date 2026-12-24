export const SUPPLIER_NAME_MAX_LENGTH = 120;
export const SUPPLIER_DESCRIPTION_MAX_LENGTH = 500;
export const SUPPLIER_ADDRESS_MAX_LENGTH = 200;
export const SUPPLIER_NOTES_MAX_LENGTH = 1000;
export const CONTACT_NAME_MAX_LENGTH = 120;
export const MAX_SUPPLIER_CONTACTS = 50;
export const MAX_SUPPLIER_PRODUCTS = 500;

export function supplierLogoUrl(supplierId: number, logoUpdatedAt: Date) {
  return `/api/suppliers/${supplierId}/logo?v=${logoUpdatedAt.getTime()}`;
}
