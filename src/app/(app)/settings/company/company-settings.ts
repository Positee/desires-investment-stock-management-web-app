import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { companySettings } from "@/db/schema";

export const defaultCompanyDetails = {
  companyName: "CF FEED NIGERIA LIMITED",
  tagline: "Feed for a better future",
  address: "Km 65, Lagos-Ibadan Express Way, Ogere, Ogun State, Nigeria",
  phone: "08123469402, 09042461825",
  email: "cffeednigeria@gmail.com",
};

export async function getCompanyDetails() {
  const saved = await db.select().from(companySettings).where(eq(companySettings.id, 1)).get();
  return saved ?? defaultCompanyDetails;
}
