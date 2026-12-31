import { createEmptyLineItem, type BusinessDocCreateInput } from "../types";

export function buildSampleBusinessDocuments(): BusinessDocCreateInput[] {
  const sender = {
    name: "Himalaya Digital Studio",
    address: "Jhamsikhel, Lalitpur, Nepal",
    panVat: "601234567",
    phone: "+977-9801234567",
    email: "billing@himalayastudio.com.np",
  };

  const paymentInfo =
    "Bank: Nabil Bank Ltd.\nA/C Name: Himalaya Digital Studio\nA/C No: 01234567890123\neSewa / Khalti: 9801234567";

  return [
    {
      type: "invoice",
      docNumber: "INV-8384-001",
      status: "sent",
      issueDate: "2026-12-01",
      dueDate: "2026-12-15",
      from: sender,
      to: {
        name: "Everest Coffee Roasters Pvt. Ltd.",
        address: "Thamel, Kathmandu, Nepal",
        panVat: "309876543",
        phone: "+977-9841002233",
        email: "accounts@everestcoffee.com.np",
      },
      items: [
        {
          ...createEmptyLineItem(),
          description: "E-commerce website redesign\nResponsive layout & checkout UX",
          quantity: 1,
          unit: "project",
          unitPrice: 85000,
        },
        {
          ...createEmptyLineItem(),
          description: "Monthly hosting & maintenance",
          quantity: 3,
          unit: "month",
          unitPrice: 5000,
        },
      ],
      discountAmount: 5000,
      taxMode: "add",
      vatRate: 0.13,
      paymentInfo,
      notes: "Please include the invoice number in the bank transfer remarks.",
      qrDataUrl: "",
    },
    {
      type: "invoice",
      docNumber: "INV-8384-002",
      status: "paid",
      issueDate: "2026-11-10",
      dueDate: "2026-11-25",
      from: sender,
      to: {
        name: "Pokhara Trekking Hub",
        address: "Lakeside, Pokhara, Nepal",
        panVat: "504321987",
        phone: "+977-9856011223",
        email: "info@pokharatreks.com.np",
      },
      items: [
        {
          ...createEmptyLineItem(),
          description: "Brand identity & booking brochure",
          quantity: 1,
          unit: "package",
          unitPrice: 45200,
        },
      ],
      discountAmount: 0,
      taxMode: "extract",
      vatRate: 0.13,
      paymentInfo,
      notes: "Thank you for your prompt payment!",
      qrDataUrl: "",
    },
    {
      type: "quotation",
      docNumber: "QTN-8384-001",
      status: "draft",
      issueDate: "2026-12-30",
      dueDate: "2027-01-14",
      from: sender,
      to: {
        name: "Kathmandu Logistics Co.",
        address: "Kalanki, Kathmandu, Nepal",
        panVat: "607788990",
        phone: "+977-9808877665",
        email: "ops@ktmlogistics.com.np",
      },
      items: [
        {
          ...createEmptyLineItem(),
          description: "Shipment tracking dashboard MVP\nWeb app + admin console",
          quantity: 1,
          unit: "project",
          unitPrice: 120000,
        },
        {
          ...createEmptyLineItem(),
          description: "Staff onboarding & training",
          quantity: 2,
          unit: "day",
          unitPrice: 8000,
        },
      ],
      discountAmount: 6000,
      taxMode: "add",
      vatRate: 0.13,
      paymentInfo: "",
      notes: "Valid for 15 days from issue date. 50% advance upon confirmation.",
      qrDataUrl: "",
    },
    {
      type: "proforma",
      docNumber: "PRO-8384-001",
      status: "sent",
      issueDate: "2026-12-28",
      dueDate: "2027-01-10",
      from: sender,
      to: {
        name: "Annapurna Crafts Export",
        address: "Patan Industrial Estate, Lalitpur",
        panVat: "302211445",
        phone: "+977-9849988776",
        email: "finance@annapurnacrafts.com.np",
      },
      items: [
        {
          ...createEmptyLineItem(),
          description: "Product catalog photography & retouching",
          quantity: 40,
          unit: "photo",
          unitPrice: 650,
        },
      ],
      discountAmount: 0,
      taxMode: "none",
      vatRate: 0.13,
      paymentInfo,
      notes: "50% advance requested to confirm studio booking.",
      qrDataUrl: "",
    },
  ];
}
