import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";

import type { InvoiceRepository } from "../data/invoice-repository";
import type { InvoiceSenderProfileRepository } from "../data/invoice-sender-profile-repository";
import { emptyInvoiceSenderProfile } from "../data/invoice-sender-profile-schema";
import { EMPTY_INVOICE_PARTY, type BusinessDocCreateInput, type BusinessDocument } from "../types";
import { InvoiceDetailView } from "./invoice-detail-view";
import { InvoicesIndexView } from "./invoices-index-view";

function createTestRepos() {
  const docs: BusinessDocument[] = [];
  let nextId = 1;

  const createSpy = vi.fn(async (input: BusinessDocCreateInput = {}) => {
    const now = "2027-01-01T00:00:00.000Z";
    const doc: BusinessDocument = {
      id: `doc-${nextId++}`,
      type: input.type ?? "invoice",
      docNumber: input.docNumber ?? "",
      status: input.status ?? "draft",
      issueDate: input.issueDate ?? "2027-01-01",
      dueDate: input.dueDate ?? "",
      from: input.from ?? { ...EMPTY_INVOICE_PARTY },
      to: input.to ?? { ...EMPTY_INVOICE_PARTY },
      items: input.items ?? [],
      discountAmount: input.discountAmount ?? 0,
      taxMode: input.taxMode ?? "add",
      vatRate: input.vatRate ?? 0.13,
      paymentInfo: input.paymentInfo ?? "",
      notes: input.notes ?? "",
      qrDataUrl: input.qrDataUrl ?? "",
      createdAt: now,
      updatedAt: now,
    };
    docs.unshift(doc);
    return doc;
  });

  const repository: InvoiceRepository = {
    async list() {
      return [...docs];
    },
    create: createSpy,
    async update(id, input) {
      const existing = docs.find((item) => item.id === id);
      if (!existing) {
        throw new Error("not found");
      }
      const updated: BusinessDocument = {
        ...existing,
        ...input,
        updatedAt: new Date().toISOString(),
      };
      const idx = docs.findIndex((item) => item.id === id);
      docs[idx] = updated;
      return updated;
    },
    async remove(id) {
      const idx = docs.findIndex((item) => item.id === id);
      if (idx >= 0) {
        docs.splice(idx, 1);
      }
    },
  };

  const senderProfileRepository: InvoiceSenderProfileRepository = {
    async get() {
      return {
        ...emptyInvoiceSenderProfile(),
        from: { ...EMPTY_INVOICE_PARTY, name: "Owner Studio" },
        paymentInfo: "eSewa 9800000000",
      };
    },
    async save(input) {
      return { ...input, updatedAt: "2027-01-01T00:00:00.000Z" };
    },
  };

  return { docs, createSpy, repository, senderProfileRepository };
}

function renderInvoicingApp(repos: ReturnType<typeof createTestRepos>, initialEntry = "/invoices") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route
          path="/invoices"
          element={
            <InvoicesIndexView
              repository={repos.repository}
              senderProfileRepository={repos.senderProfileRepository}
            />
          }
        />
        <Route
          path="/invoices/:docId"
          element={
            <InvoiceDetailView
              repository={repos.repository}
              senderProfileRepository={repos.senderProfileRepository}
            />
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Invoice unsaved draft flow", () => {
  it("does not save or prompt when opening New document with sender profile and navigating back untouched", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    const repos = createTestRepos();
    renderInvoicingApp(repos);

    await user.click(await screen.findByRole("button", { name: "New document" }));

    expect(await screen.findByDisplayValue("Owner Studio")).toBeInTheDocument();
    expect(screen.queryByText("Not saved")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Discard" })).not.toBeInTheDocument();
    expect(repos.createSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole("link", { name: "Invoices" }));
    expect(await screen.findByText("No documents yet")).toBeInTheDocument();
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(repos.createSpy).not.toHaveBeenCalled();
    expect(repos.docs).toHaveLength(0);
    confirmSpy.mockRestore();
  });

  it("defaults New document type to the active filter tab", async () => {
    const user = userEvent.setup();
    const repos = createTestRepos();
    renderInvoicingApp(repos);

    await user.click(await screen.findByRole("tab", { name: "Proforma" }));
    await user.click(screen.getByRole("button", { name: "New document" }));

    expect(await screen.findByDisplayValue("Owner Studio")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Document Type" })).toHaveTextContent("Proforma");
  });

  it("prompts before leaving when the user edited an unsaved new draft", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi
      .spyOn(window, "confirm")
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    const repos = createTestRepos();
    renderInvoicingApp(repos);

    await user.click(await screen.findByRole("button", { name: "New document" }));
    expect(await screen.findByDisplayValue("Owner Studio")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Client name"), "Sita Traders");

    await user.click(screen.getByRole("link", { name: "Invoices" }));
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByDisplayValue("Sita Traders")).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Invoices" }));
    expect(confirmSpy).toHaveBeenCalledTimes(2);
    expect(await screen.findByText("No documents yet")).toBeInTheDocument();
    expect(repos.createSpy).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });

  it("persists the new document only when the user explicitly clicks Save", async () => {
    const user = userEvent.setup();
    const repos = createTestRepos();
    renderInvoicingApp(repos);

    await user.click(await screen.findByRole("button", { name: "New document" }));
    expect(await screen.findByDisplayValue("Owner Studio")).toBeInTheDocument();

    const billToInput = screen.getByLabelText("Client name");
    await user.type(billToInput, "Sita Traders");
    expect(repos.createSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(repos.createSpy).toHaveBeenCalledTimes(1);
    });
    expect(repos.docs).toHaveLength(1);
    expect(repos.docs[0]?.from.name).toBe("Owner Studio");
    expect(repos.docs[0]?.to.name).toBe("Sita Traders");
    expect(await screen.findByText("Saved")).toBeInTheDocument();
  });
});
