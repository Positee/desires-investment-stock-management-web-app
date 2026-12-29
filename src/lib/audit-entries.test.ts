import { describe, expect, it } from "vitest";
import {
  collectAuditReferences,
  describeAuditEntry,
  parseAuditEntry,
  type AuditNames,
} from "./audit-entries";

const names: AuditNames = {
  products: new Map([[1, "Layer Feed"]]),
  customers: new Map([[1, "Mama Ade"]]),
  suppliers: new Map([[1, "Agro Supplies Ltd"]]),
  categories: new Map([
    [1, "Feed"],
    [2, "Drinks"],
  ]),
};

const saleEntry = {
  action: "sale.created",
  entityId: "1",
  changes: {
    items: [{ quantity: 3, productId: 1, stockAfter: 17, stockBefore: 20, unitPriceKobo: 1250000 }],
    saleDate: "2026-12-02",
    totalKobo: 3375000,
    customerId: 1,
    discountKobo: 375000,
    subtotalKobo: 3750000,
    amountDueKobo: 375000,
    amountPaidKobo: 3000000,
    discountBasisPoints: 1000,
  },
};

describe("describeAuditEntry", () => {
  it("summarises a sale with names, money and stock movement", () => {
    const view = describeAuditEntry(parseAuditEntry(saleEntry), names);

    expect(view.activity).toBe("Sale recorded");
    expect(view.record).toEqual({ label: "SAL-000001" });
    expect(view.summary).toBe("Mama Ade · 1 product · ₦33,750.00 · ₦3,750.00 on credit");
    expect(view.details).toContainEqual({ label: "Discount", value: "10% (₦3,750.00)" });
    expect(view.lines).toEqual(["Layer Feed × 3 at ₦12,500.00. Stock 20 → 17"]);
  });

  it("shows transport only on entries that charged it", () => {
    const withTransport = {
      ...saleEntry,
      changes: { ...saleEntry.changes, transportRateKobo: 30_000, transportKobo: 90_000 },
    };

    expect(describeAuditEntry(parseAuditEntry(withTransport), names).details).toContainEqual({
      label: "Transport",
      value: "₦900.00 (₦300.00 per item)",
    });
    expect(
      describeAuditEntry(parseAuditEntry(saleEntry), names).details.some((detail) => detail.label === "Transport"),
    ).toBe(false);
  });

  it("summarises a purchase paid in full", () => {
    const view = describeAuditEntry(
      parseAuditEntry({
        action: "purchase.created",
        entityId: "4",
        changes: {
          items: [{ quantity: 20, productId: 1, stockAfter: 20, stockBefore: 0 }],
          totalKobo: 20000000,
          supplierId: 1,
          purchaseDate: "2026-12-02",
          amountDueKobo: 0,
          amountPaidKobo: 20000000,
        },
      }),
      names,
    );

    expect(view.record).toEqual({ label: "PUR-000004" });
    expect(view.summary).toBe("Agro Supplies Ltd · 1 product · ₦200,000.00 · Paid in full");
    expect(view.lines).toEqual(["Layer Feed × 20. Stock 0 → 20"]);
  });

  it("shows the unit price on purchases that have one", () => {
    const view = describeAuditEntry(
      parseAuditEntry({
        action: "purchase.created",
        entityId: "5",
        changes: {
          items: [{ quantity: 20, productId: 1, unitPriceKobo: 1000000, stockAfter: 40, stockBefore: 20 }],
          totalKobo: 20000000,
          supplierId: 1,
          purchaseDate: "2026-12-24",
          amountDueKobo: 0,
          amountPaidKobo: 20000000,
        },
      }),
      names,
    );

    expect(view.lines).toEqual(["Layer Feed × 20 at ₦10,000.00. Stock 20 → 40"]);
  });

  it("shows each edited product field as before and after", () => {
    const view = describeAuditEntry(
      parseAuditEntry({
        action: "product.updated",
        entityId: "1",
        changes: {
          salesPriceKobo: { from: 1300000, to: 1250000 },
          categoryId: { from: null, to: 2 },
          picture: "removed",
        },
      }),
      names,
    );

    expect(view.record).toEqual({ label: "Layer Feed", href: "/products/1" });
    expect(view.summary).toBe("Changed category, selling price and picture");
    expect(view.details).toEqual([
      { label: "Category", value: "None → Drinks" },
      { label: "Selling price", value: "₦13,000.00 → ₦12,500.00" },
      { label: "Picture", value: "Removed" },
    ]);
  });

  it("puts a single product change in the summary with nothing to expand", () => {
    const view = describeAuditEntry(
      parseAuditEntry({
        action: "product.updated",
        entityId: "1",
        changes: { salesPriceKobo: { from: 1300000, to: 1250000 } },
      }),
      names,
    );

    expect(view.summary).toBe("Selling price: ₦13,000.00 → ₦12,500.00");
    expect(view.details).toEqual([]);
  });

  it("reads products created before categories and pictures existed", () => {
    const view = describeAuditEntry(
      parseAuditEntry({
        action: "product.created",
        entityId: "1",
        changes: { name: "Layer Feed", packageType: "bag", purchasePriceKobo: 1000000, salesPriceKobo: 1250000 },
      }),
      names,
    );

    expect(view.summary).toBe("Bag · cost ₦10,000.00 · selling ₦12,500.00");
    expect(view.details).toContainEqual({ label: "Category", value: "None" });
  });

  it("shows a stock edit with the old and new stock and the reason", () => {
    const entry = parseAuditEntry({
      action: "product.stock_edited",
      entityId: "1",
      changes: { stockQuantity: { from: 1200, to: 950 }, reason: "Stock count" },
    });
    const view = describeAuditEntry(entry, names);

    expect(view.activity).toBe("Stock edited");
    expect(view.record).toEqual({ label: "Layer Feed", href: "/products/1" });
    expect(view.summary).toBe("Stock: 1,200 → 950");
    expect(view.details).toEqual([{ label: "Reason", value: "Stock count" }]);
    expect(collectAuditReferences([entry]).productIds).toEqual(new Set([1]));
  });

  it("describes an added package type and products sold in it", () => {
    const added = describeAuditEntry(
      parseAuditEntry({ action: "package_type.created", entityId: "7", changes: { name: "tray" } }),
      names,
    );
    const edited = describeAuditEntry(
      parseAuditEntry({
        action: "product.updated",
        entityId: "1",
        changes: { packageType: { from: "bag", to: "tray" } },
      }),
      names,
    );

    expect(added.activity).toBe("Package type added");
    expect(added.record).toEqual({ label: "Tray" });
    expect(edited.summary).toBe("Sold per: Bag → Tray");
  });

  it("describes a customer edit, including a credit limit being removed", () => {
    const view = describeAuditEntry(
      parseAuditEntry({
        action: "customer.updated",
        entityId: "1",
        changes: {
          customerType: { from: "regular", to: "priority" },
          creditLimitKobo: { from: 50000000, to: null },
        },
      }),
      names,
    );

    expect(view.activity).toBe("Customer edited");
    expect(view.record).toEqual({ label: "Mama Ade", href: "/customers/1" });
    expect(view.summary).toBe("Changed type and credit limit");
    expect(view.details).toEqual([
      { label: "Type", value: "Regular → Priority" },
      { label: "Credit limit", value: "₦500,000.00 → No limit" },
    ]);
  });

  it("reads customers added before types and emails existed", () => {
    const view = describeAuditEntry(
      parseAuditEntry({
        action: "customer.created",
        entityId: "7",
        changes: { name: "Mama Ade", phone: null, address: null },
      }),
      { ...names, customers: new Map() },
    );

    expect(view.record).toEqual({ label: "Mama Ade", href: "/customers/7" });
    expect(view.summary).toBe("No phone number");
  });

  it("describes a supplier added with contacts and products", () => {
    const view = describeAuditEntry(
      parseAuditEntry({
        action: "supplier.created",
        entityId: "1",
        changes: {
          name: "Agro Supplies Ltd",
          description: "Feed wholesaler",
          phone: "08031234567",
          email: null,
          address: null,
          notes: null,
          contacts: [{ name: "Ada Obi", phone: "08029876543", email: "ada@agro.ng" }],
          productIds: [1],
        },
      }),
      names,
    );

    expect(view.activity).toBe("Supplier added");
    expect(view.record).toEqual({ label: "Agro Supplies Ltd", href: "/suppliers/1" });
    expect(view.summary).toBe("Feed wholesaler · 08031234567");
    expect(view.lines).toEqual(["Contact: Ada Obi · 08029876543 · ada@agro.ng", "Offers: Layer Feed"]);
  });

  it("reads suppliers added from the purchase form with only a name, phone and address", () => {
    const view = describeAuditEntry(
      parseAuditEntry({
        action: "supplier.created",
        entityId: "4",
        changes: { name: "Mile 12 Traders", phone: null, address: "Mile 12" },
      }),
      names,
    );

    expect(view.activity).toBe("Supplier added");
    expect(view.record).toEqual({ label: "Mile 12 Traders", href: "/suppliers/4" });
    expect(view.summary).toBe("No phone number");
    expect(view.lines).toEqual([]);
  });

  it("describes a supplier edit with field, contact and product changes", () => {
    const view = describeAuditEntry(
      parseAuditEntry({
        action: "supplier.updated",
        entityId: "1",
        changes: {
          phone: { from: null, to: "08031234567" },
          contacts: { from: [], to: [{ name: "Ada Obi", phone: null, email: null }] },
          productIds: { from: [5], to: [1] },
        },
      }),
      names,
    );

    expect(view.activity).toBe("Supplier edited");
    expect(view.record).toEqual({ label: "Agro Supplies Ltd", href: "/suppliers/1" });
    expect(view.summary).toBe("Changed phone, contacts and products offered");
    expect(view.details).toEqual([
      { label: "Phone", value: "None → 08031234567" },
      { label: "Contacts", value: "None → Ada Obi" },
      { label: "Products offered", value: "Added Layer Feed. Removed PRD-0005" },
    ]);
  });

  it("shows the raw details when an entry has an unexpected shape", () => {
    const view = describeAuditEntry(
      parseAuditEntry({ action: "sale.created", entityId: "9", changes: { totalKobo: "lots" } }),
      names,
    );

    expect(view.activity).toBe("sale.created");
    expect(view.details).toEqual([{ label: "Raw details", value: '{"totalKobo":"lots"}' }]);
  });
});

describe("collectAuditReferences", () => {
  it("gathers every id a page of entries needs a name for", () => {
    const references = collectAuditReferences([
      parseAuditEntry(saleEntry),
      parseAuditEntry({
        action: "product.updated",
        entityId: "5",
        changes: { categoryId: { from: 1, to: 2 } },
      }),
    ]);

    expect(references.productIds).toEqual(new Set([1, 5]));
    expect(references.customerIds).toEqual(new Set([1]));
    expect(references.categoryIds).toEqual(new Set([1, 2]));
    expect(references.supplierIds).toEqual(new Set());
  });
});

describe("collectAuditReferences for suppliers", () => {
  it("gathers the supplier and every product added or removed", () => {
    const references = collectAuditReferences([
      parseAuditEntry({
        action: "supplier.updated",
        entityId: "3",
        changes: { productIds: { from: [5], to: [1, 2] } },
      }),
    ]);

    expect(references.supplierIds).toEqual(new Set([3]));
    expect(references.productIds).toEqual(new Set([5, 1, 2]));
  });
});

describe("staff, account and company entries", () => {
  it("shows a salary change in naira", () => {
    const entry = parseAuditEntry({
      action: "staff.updated",
      entityId: "3",
      changes: { salaryKobo: { from: 15_000_000, to: 18_000_000 } },
    });
    const view = describeAuditEntry(entry, names);

    expect(view.record).toEqual({ label: "STF-0003", href: "/staff/3/edit" });
    expect(view.summary).toBe("Salary: ₦150,000.00 → ₦180,000.00");
  });

  it("still reads staff records added before departments and loans existed", () => {
    const entry = parseAuditEntry({
      action: "staff.created",
      entityId: "3",
      changes: {
        name: "Ade Bello",
        phone: "08031234567",
        secondPhone: null,
        address: "Ikorodu",
        qualification: null,
        dateOfBirth: null,
        guarantorName: null,
        guarantorAddress: null,
        guarantorPhone: null,
        salaryKobo: 15_000_000,
      },
    });

    expect(describeAuditEntry(entry, names).details).toContainEqual({ label: "Department", value: "None" });
  });

  it("shows a department and loan change", () => {
    const entry = parseAuditEntry({
      action: "staff.updated",
      entityId: "3",
      changes: { department: { from: null, to: "poultry" }, loanKobo: { from: 0, to: 5_000_000 } },
    });

    expect(describeAuditEntry(entry, names).details).toEqual([
      { label: "Department", value: "None → Poultry" },
      { label: "Loan", value: "₦0.00 → ₦50,000.00" },
    ]);
  });

  it("reads account entries, whose ids are text", () => {
    const entry = parseAuditEntry({
      action: "account.disabled",
      entityId: "k3JxQ9aZ",
      changes: { name: "Ade Bello", username: "ade" },
    });

    expect(entry.entityId).toBe("k3JxQ9aZ");
    expect(describeAuditEntry(entry, names)).toMatchObject({
      activity: "Account disabled",
      record: { label: "Ade Bello (ade)" },
    });
  });

  it("shows which staff record a new account belongs to", () => {
    const entry = parseAuditEntry({
      action: "account.created",
      entityId: "k3JxQ9aZ",
      changes: { name: "Ade Bello", username: "ade", staffId: 3 },
    });

    expect(describeAuditEntry(entry, names).summary).toBe("STF-0003 · Can sign in as staff");
  });

  it("names the company fields that changed", () => {
    const entry = parseAuditEntry({
      action: "company.updated",
      entityId: "1",
      changes: { phone: { from: null, to: "0701 393 3606" }, tagline: { from: "Feeds", to: null } },
    });

    expect(describeAuditEntry(entry, names).summary).toBe("Changed tagline and phone");
  });
});

describe("expense entries", () => {
  it("shows who was paid, what for and how the total was reached", () => {
    const entry = parseAuditEntry({
      action: "expense.created",
      entityId: "7",
      changes: {
        expenseDate: "2026-12-24",
        expenseType: "security_fees",
        recipient: "Ikorodu Security",
        description: null,
        quantity: 2.5,
        rateKobo: 100_000,
        totalKobo: 250_000,
      },
    });
    const view = describeAuditEntry(entry, names);

    expect(view.record).toEqual({ label: "EXP-000007" });
    expect(view.summary).toBe("Ikorodu Security · Security fees · ₦2,500.00");
    expect(view.details).toContainEqual({ label: "Quantity", value: "2.5" });
  });

  it("shows which staff record a loan went to", () => {
    const entry = parseAuditEntry({
      action: "expense.created",
      entityId: "7",
      changes: {
        expenseDate: "2026-12-24",
        expenseType: "loan",
        recipient: "Ada",
        staffId: 4,
        description: null,
        quantity: 1,
        rateKobo: 100_000,
        totalKobo: 100_000,
      },
    });

    expect(describeAuditEntry(entry, names).details).toContainEqual({ label: "Loan added to", value: "STF-0004" });
  });

  it("shows why an expense was voided", () => {
    const entry = parseAuditEntry({
      action: "expense.voided",
      entityId: "7",
      changes: { recipient: null, description: "Wood shavings", totalKobo: 250_000, reason: "Entered twice" },
    });
    const view = describeAuditEntry(entry, names);

    expect(view.summary).toBe("Wood shavings · ₦2,500.00 no longer counts");
    expect(view.details).toEqual([{ label: "Reason", value: "Entered twice" }]);
  });
});

describe("balance entries", () => {
  const payment = {
    entityId: "1",
    changes: {
      amountKobo: 500_000,
      amountPaidKobo: { from: 3_000_000, to: 3_500_000 },
      amountDueKobo: { from: 375_000, to: 0 },
      creditKobo: { from: 0, to: 125_000 },
    },
  };

  it("shows a customer payment that went over what was owed", () => {
    const view = describeAuditEntry(parseAuditEntry({ ...payment, action: "sale.payment_recorded" }), names);

    expect(view.activity).toBe("Customer payment recorded");
    expect(view.record).toEqual({ label: "SAL-000001" });
    expect(view.summary).toBe("₦5,000.00 received · Overpaid by ₦1,250.00");
    expect(view.details).toContainEqual({ label: "Amount due", value: "₦3,750.00 → ₦0.00" });
    expect(view.details).toContainEqual({ label: "Overpaid", value: "₦1,250.00" });
  });

  it("names a supplier payment as money paid out", () => {
    const view = describeAuditEntry(parseAuditEntry({ ...payment, action: "purchase.payment_recorded" }), names);

    expect(view.activity).toBe("Supplier payment recorded");
    expect(view.summary).toBe("₦5,000.00 paid · Overpaid by ₦1,250.00");
  });

  it.each([
    ["sale.credit_cleared", "Customer credit cleared"],
    ["purchase.credit_cleared", "Supplier credit cleared"],
  ])("keeps the reason on %s", (action, activity) => {
    const entry = parseAuditEntry({ action, entityId: "1", changes: { amountKobo: 125_000, reason: "Refunded in cash" } });

    expect(describeAuditEntry(entry, names)).toMatchObject({
      activity,
      summary: "₦1,250.00 · Refunded in cash",
    });
  });

  it("lists each sale a write-off covered", () => {
    const entry = parseAuditEntry({
      action: "customer.balance_written_off",
      entityId: "1",
      changes: { amountKobo: 375_000, reason: "Business closed", sales: [{ saleId: 1, amountKobo: 375_000 }] },
    });
    const view = describeAuditEntry(entry, names);

    expect(collectAuditReferences([entry]).customerIds).toEqual(new Set([1]));
    expect(view.record.label).toBe("Mama Ade");
    expect(view.summary).toBe("₦3,750.00 · Business closed");
    expect(view.lines).toEqual(["SAL-000001: ₦3,750.00"]);
  });

  it("still reads sales recorded before overpayments were tracked", () => {
    const view = describeAuditEntry(parseAuditEntry(saleEntry), names);

    expect(view.details.some((detail) => detail.label === "Overpaid")).toBe(false);
  });
});

describe("archived contacts, phones and default supplier", () => {
  it.each([
    ["customer.archived", "Customer archived", "Mama Ade", "Hidden from new sales"],
    ["customer.restored", "Customer restored", "Mama Ade", "Back in new sales"],
    ["supplier.archived", "Supplier archived", "Agro Supplies Ltd", "Hidden from new purchases"],
    ["supplier.restored", "Supplier restored", "Agro Supplies Ltd", "Back in new purchases"],
  ])("describes %s", (action, activity, label, summary) => {
    const view = describeAuditEntry(parseAuditEntry({ action, entityId: "1", changes: {} }), names);

    expect(view).toMatchObject({ activity, summary });
    expect(view.record.label).toBe(label);
  });

  it("shows the other phone numbers a customer edit changed", () => {
    const entry = parseAuditEntry({
      action: "customer.updated",
      entityId: "1",
      changes: { additionalPhones: { from: [], to: ["0803 123 4567", "0805 123 4567"] } },
    });

    expect(describeAuditEntry(entry, names).summary).toBe(
      "Other phone numbers: None → 0803 123 4567, 0805 123 4567",
    );
  });

  it("names the default supplier that was chosen", () => {
    const entry = parseAuditEntry({
      action: "company.updated",
      entityId: "1",
      changes: { defaultSupplierId: { from: null, to: 1 } },
    });

    expect(collectAuditReferences([entry]).supplierIds).toEqual(new Set([1]));
    expect(describeAuditEntry(entry, names).summary).toBe(
      "Default supplier: None → Agro Supplies Ltd",
    );
  });

  it("says when a supplier logo was replaced", () => {
    const entry = parseAuditEntry({ action: "supplier.updated", entityId: "1", changes: { logo: "replaced" } });

    expect(describeAuditEntry(entry, names).summary).toBe("Logo: Replaced");
  });
});
