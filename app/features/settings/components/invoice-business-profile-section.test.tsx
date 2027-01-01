import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import type { InvoiceSenderProfileRepository } from "~/features/billing/invoicing/data/invoice-sender-profile-repository";
import { emptyInvoiceSenderProfile } from "~/features/billing/invoicing/data/invoice-sender-profile-schema";

import { InvoiceBusinessProfileSection } from "./invoice-business-profile-section";

function createMemorySenderRepo(): {
  repository: InvoiceSenderProfileRepository;
  snapshot: () => ReturnType<typeof emptyInvoiceSenderProfile>;
} {
  let stored = emptyInvoiceSenderProfile();
  return {
    repository: {
      async get() {
        return stored;
      },
      async save(profile) {
        stored = profile;
        return profile;
      },
    },
    snapshot: () => stored,
  };
}

describe("InvoiceBusinessProfileSection", () => {
  it("auto-saves business name after debounce", async () => {
    const user = userEvent.setup();
    const { repository, snapshot } = createMemorySenderRepo();
    render(<InvoiceBusinessProfileSection repository={repository} />);

    await user.type(await screen.findByLabelText("Business name"), "Mero Studio");

    await waitFor(() => {
      expect(snapshot().from.name).toBe("Mero Studio");
    });
  });

  it("auto-saves payment details", async () => {
    const user = userEvent.setup();
    const { repository, snapshot } = createMemorySenderRepo();
    render(<InvoiceBusinessProfileSection repository={repository} />);

    await user.type(await screen.findByLabelText("Payment details"), "Nabil Bank");

    await waitFor(() => {
      expect(snapshot().paymentInfo).toBe("Nabil Bank");
    });
  });
});
