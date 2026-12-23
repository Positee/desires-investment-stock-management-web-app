import { formatDocumentNaira } from "@/lib/documents";
import { formatProductCode } from "@/lib/products";

export type PriceListProduct = { id: number; name: string; feedCode: string | null; packageType: string; priceKobo: number };
export type PriceListCompany = { companyName: string; tagline: string | null; address: string | null; phone: string | null; email: string | null };

export function PriceListDocument({ products, effectiveDate, company }: { products: PriceListProduct[]; effectiveDate: string; company: PriceListCompany }) {
  const allBags = products.length > 0 && products.every((product) => product.packageType === "bag");
  const [year, month, day] = effectiveDate.split("-");
  const displayedDate = `${day}/${month}/${year}`;
  return <article className="document-paper price-list-paper" data-document-print-root>
    <header className="document-letterhead cf-letterhead">
      <div className="cf-logo" aria-label={company.companyName}><span>{company.companyName.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}</span><strong>{company.companyName.split(/\s+/).slice(0, 2).join(" ").toUpperCase()}</strong></div>
      <div className="document-letterhead-title"><h1>{company.companyName}</h1>{company.tagline && <p>{company.tagline}</p>}</div>
      <address>{company.address && <>Add: {company.address}<br /></>}{company.phone && <>TEL: {company.phone}<br /></>}{company.email && <>Email: {company.email}</>}</address>
    </header>
    <p className="price-list-tagline">Great Farmer Great Nation!!</p>
    <h2 className="price-list-title">EFFECTIVE FROM {displayedDate}: BELOW IS {company.companyName.toUpperCase()} PRICE LIST</h2>
    <table className="document-table price-list-table">
        <thead><tr><th>S/N</th><th>FEED TYPE</th><th>FEED CODE</th><th>NEW PRICE<br />{allBags ? "25KG/BAG" : "PER SELLING UNIT"}</th></tr></thead>
      <tbody>{products.map((product, index) => <tr key={product.id}>
        <td className="number">{index + 1}</td>
        <td>{product.name.toUpperCase()}</td>
        <td className="center">{product.feedCode || formatProductCode(product.id)}</td>
        <td className="number">{formatDocumentNaira(product.priceKobo)}</td>
      </tr>)}</tbody>
    </table>
    {products.length === 0 && <p className="py-6 text-center text-sm">Add active products before printing a price list.</p>}
    <ol className="price-list-notes">
      <li>We remain committed to serving our customers with quality products at affordable prices. Prices are effective from {displayedDate}, 00:00 hours. We regret any inconvenience and thank you for your continued patronage.</li>
      <li>All feeds are available for immediate pick up.</li>
      <li>All prices above are subject to change without prior notice and shall be valid as of the payment date.</li>
    </ol>
  </article>;
}
