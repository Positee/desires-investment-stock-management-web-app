import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { companySettings } from "@/db/schema";
import { COMPANY_SETTINGS_ID, DEFAULT_COMPANY_DETAILS, type CompanyDetails } from "@/lib/company";

export async function getCompanyDetails(): Promise<CompanyDetails> {
  const [saved] = await db
    .select({
      companyName: companySettings.companyName,
      tagline: companySettings.tagline,
      address: companySettings.address,
      phone: companySettings.phone,
      email: companySettings.email,
      website: companySettings.website,
      registrationNumber: companySettings.registrationNumber,
      vatNumber: companySettings.vatNumber,
    })
    .from(companySettings)
    .where(eq(companySettings.id, COMPANY_SETTINGS_ID));
  return saved ?? DEFAULT_COMPANY_DETAILS;
}

export async function getDefaultSupplierId() {
  const [saved] = await db
    .select({ defaultSupplierId: companySettings.defaultSupplierId })
    .from(companySettings)
    .where(eq(companySettings.id, COMPANY_SETTINGS_ID));
  return saved?.defaultSupplierId ?? null;
}
