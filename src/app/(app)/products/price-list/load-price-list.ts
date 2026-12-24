import "server-only";
import type { CompanyDetails } from "@/lib/company";
import { ROLES } from "@/lib/permissions";
import { supplierLogoUrl } from "@/lib/suppliers";
import { getCompanyDetails, getDefaultSupplierId } from "../../settings/company/queries";
import { getSupplier } from "../../suppliers/queries";
import { getPriceList, getSupplierPriceList } from "../queries";

type SupplierContactDetails = { name: string; address: string | null; phone: string | null; email: string | null };

function supplierLetterhead({ name, address, phone, email }: SupplierContactDetails): CompanyDetails {
  return {
    companyName: name,
    address,
    phone,
    email,
    tagline: null,
    website: null,
    registrationNumber: null,
    vatNumber: null,
  };
}

export async function loadPriceList(role: string | null | undefined, list: string | string[] | null | undefined) {
  const defaultSupplierId = role === ROLES.superAdmin ? await getDefaultSupplierId() : null;
  const supplier = (defaultSupplierId !== null && (await getSupplier(defaultSupplierId))) || null;
  if (supplier && list !== "selling") {
    return {
      supplier,
      isSupplierList: true,
      products: await getSupplierPriceList(supplier.id),
      company: supplierLetterhead(supplier),
      logoUrl: supplier.logoUpdatedAt && supplierLogoUrl(supplier.id, supplier.logoUpdatedAt),
    };
  }
  const [products, company] = await Promise.all([getPriceList(), getCompanyDetails()]);
  return { supplier, isSupplierList: false, products, company, logoUrl: undefined };
}
