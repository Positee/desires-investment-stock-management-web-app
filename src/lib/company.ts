export const COMPANY_SETTINGS_ID = 1;

export const COMPANY_SLOGAN = "To meet your heart desires in excellent products and services.";

export const DOCUMENT_SIGNATORY = {
  initials: "OAT",
  name: "Olasoji Tehingbola",
  role: "Managing Director",
  phone: "0802-223-8053",
};

export type CompanyDetails = {
  companyName: string;
  tagline: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  registrationNumber: string | null;
  vatNumber: string | null;
};

export const DEFAULT_COMPANY_DETAILS: CompanyDetails = {
  companyName: "Desires Investment Limited",
  tagline: "Feeds Division",
  address:
    "Desires Avenue, Oko-Oluwo, Ota-Agbowa\nC/O Shop PD33&34, Ayangburen Market Complex\nSabo, Ikorodu, Lagos. P.O. Box 72, Ikorodu, Nigeria",
  phone: "0701 393 3606, 0803 716 4233",
  email: null,
  website: "www.desires-limited.com",
  registrationNumber: "320765",
  vatNumber: "IDV10002320765",
};
