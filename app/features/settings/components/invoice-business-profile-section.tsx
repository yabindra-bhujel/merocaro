import {
  Building2,
  CreditCard,
  FileText,
  Hash,
  Mail,
  MapPin,
  Phone,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import type { InvoiceSenderProfileRepository } from "~/features/billing/invoicing/data/invoice-sender-profile-repository";
import {
  emptyInvoiceSenderProfile,
  type InvoiceSenderProfile,
} from "~/features/billing/invoicing/data/invoice-sender-profile-schema";
import { createSqliteInvoiceSenderProfileRepository } from "~/features/billing/invoicing/data/sqlite-invoice-sender-profile-repository";
import type { InvoiceParty } from "~/features/billing/invoicing/types";
import { isValidQrDataUrl } from "~/features/billing/invoicing/utils/invoice-math";
import { cn } from "~/lib/utils";

const MAX_QR_FILE_BYTES = 350_000;
const SAVE_DEBOUNCE_MS = 350;

type ProfileSaveState = "idle" | "saving" | "saved";

interface IconInputProps extends React.ComponentProps<typeof Input> {
  icon: typeof Hash;
}

function IconInput({ icon: Icon, className, ...props }: IconInputProps) {
  return (
    <div className="relative">
      <Icon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
      />
      <Input className={cn("pl-8", className)} {...props} />
    </div>
  );
}

interface InvoiceBusinessProfileSectionProps {
  repository?: InvoiceSenderProfileRepository;
}

export function InvoiceBusinessProfileSection({
  repository: repositoryOverride,
}: InvoiceBusinessProfileSectionProps = {}) {
  const repository = useMemo(
    () => repositoryOverride ?? createSqliteInvoiceSenderProfileRepository(),
    [repositoryOverride],
  );

  const qrInputRef = useRef<HTMLInputElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const profileRef = useRef<InvoiceSenderProfile>(emptyInvoiceSenderProfile());
  const saveVersionRef = useRef(0);
  const isMountedRef = useRef(true);

  const [qrError, setQrError] = useState<string | null>(null);
  const [profile, setProfile] = useState<InvoiceSenderProfile>(() => emptyInvoiceSenderProfile());
  const [isLoading, setIsLoading] = useState(!repositoryOverride);
  const [saveState, setSaveState] = useState<ProfileSaveState>("idle");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const loaded = await repository.get();
        if (active) {
          setProfile(loaded);
          profileRef.current = loaded;
          setLoadError(null);
          setSaveState("idle");
        }
      } catch (err) {
        console.error(err);
        if (active) {
          setLoadError("Could not load business profile from local database.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [repository]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
        void repository.save(profileRef.current).catch((err) => {
          console.error(err);
        });
      }
    };
  }, [repository]);

  function persistProfile(version: number, snapshot: InvoiceSenderProfile) {
    void (async () => {
      try {
        await repository.save(snapshot);
        if (isMountedRef.current && saveVersionRef.current === version) {
          setSaveState("saved");
        }
      } catch (err) {
        console.error(err);
        if (isMountedRef.current && saveVersionRef.current === version) {
          setSaveState("idle");
          setSaveError("Could not save business profile.");
        }
      }
    })();
  }

  function scheduleSave(next: InvoiceSenderProfile) {
    const version = saveVersionRef.current + 1;
    saveVersionRef.current = version;
    setProfile(next);
    profileRef.current = next;
    setSaveError(null);
    setSaveState("saving");

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      persistProfile(version, profileRef.current);
    }, SAVE_DEBOUNCE_MS);
  }

  function updateFrom(field: keyof InvoiceParty, value: string) {
    scheduleSave({
      ...profileRef.current,
      from: { ...profileRef.current.from, [field]: value },
    });
  }

  function handleQrUpload(file: File | undefined) {
    if (!file) {
      return;
    }
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setQrError("Please choose a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > MAX_QR_FILE_BYTES) {
      setQrError("QR image must be smaller than 350 KB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (!isMountedRef.current) {
        return;
      }
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!isValidQrDataUrl(result)) {
        setQrError("Could not read this image format.");
        return;
      }
      setQrError(null);
      scheduleSave({ ...profileRef.current, qrDataUrl: result });
    };
    reader.onerror = () => {
      if (!isMountedRef.current) {
        return;
      }
      setQrError("Failed to read QR image.");
    };
    reader.readAsDataURL(file);
  }

  return (
    <section aria-label="Invoicing business profile" className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div>
            <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
              Invoicing
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Default &quot;From&quot; and payment details for new invoices, quotations, and
              proforma documents. Changes save automatically. Stored in your local database.
            </p>
          </div>
        </div>
        {saveState !== "idle" ? (
          <span className="text-[11px] text-muted-foreground" aria-live="polite">
            {saveState === "saving" ? "Saving…" : "Saved"}
          </span>
        ) : null}
      </div>

      {loadError ? (
        <p role="alert" className="text-xs text-destructive">
          {loadError}
        </p>
      ) : null}
      {saveError ? (
        <p role="alert" className="text-xs text-destructive">
          {saveError}
        </p>
      ) : null}

      <div
        className={cn(
          "space-y-4 rounded-lg border border-border bg-card p-4",
          isLoading && "opacity-60",
        )}
      >
        <fieldset disabled={isLoading} className="space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground uppercase">
              <Building2 className="size-3" aria-hidden="true" />
              <span>From</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <IconInput
                icon={Building2}
                aria-label="Business name"
                placeholder="Your business / full name"
                value={profile.from.name}
                onChange={(e) => updateFrom("name", e.target.value)}
                className="md:text-xs"
              />
              <IconInput
                icon={MapPin}
                aria-label="Business address"
                placeholder="Address (e.g., Lalitpur, Nepal)"
                value={profile.from.address}
                onChange={(e) => updateFrom("address", e.target.value)}
                className="md:text-xs"
              />
              <IconInput
                icon={Hash}
                aria-label="PAN or VAT number"
                placeholder="PAN / VAT No."
                value={profile.from.panVat}
                onChange={(e) => updateFrom("panVat", e.target.value)}
                className="font-mono md:text-xs"
              />
              <IconInput
                icon={Phone}
                aria-label="Phone"
                placeholder="Phone"
                value={profile.from.phone}
                onChange={(e) => updateFrom("phone", e.target.value)}
                className="md:text-xs"
              />
            </div>
            <IconInput
              icon={Mail}
              aria-label="Email"
              placeholder="Email"
              type="email"
              value={profile.from.email}
              onChange={(e) => updateFrom("email", e.target.value)}
              className="md:text-xs"
            />
          </div>

          <div className="space-y-1.5 border-t border-border pt-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground uppercase">
              <CreditCard className="size-3" aria-hidden="true" />
              <span>Payment</span>
            </div>
            <Label htmlFor="settings-payment-info" className="sr-only">
              Payment details
            </Label>
            <Textarea
              id="settings-payment-info"
              rows={3}
              placeholder={"Bank: Nabil Bank\nA/C Name: ...\nA/C No: ..."}
              value={profile.paymentInfo}
              onChange={(e) => scheduleSave({ ...profileRef.current, paymentInfo: e.target.value })}
              className="md:text-xs"
            />
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Payment QR (Fonepay / ConnectIPS — optional)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  className="gap-1 rounded-sm"
                  onClick={() => qrInputRef.current?.click()}
                >
                  <Upload className="size-3" aria-hidden="true" />
                  {profile.qrDataUrl ? "Replace QR" : "Upload QR"}
                </Button>
                {profile.qrDataUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => scheduleSave({ ...profileRef.current, qrDataUrl: "" })}
                    className="gap-1 rounded-sm text-muted-foreground hover:text-destructive"
                  >
                    <X className="size-3" aria-hidden="true" />
                    Clear
                  </Button>
                ) : null}
              </div>
            </div>
            <input
              ref={qrInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(e) => {
                handleQrUpload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {qrError ? <p className="text-[11px] text-destructive">{qrError}</p> : null}
            {profile.qrDataUrl ? (
              <img
                src={profile.qrDataUrl}
                alt="Default payment QR preview"
                className="size-28 rounded-sm border border-border bg-white object-contain"
              />
            ) : null}
          </div>
        </fieldset>
      </div>
    </section>
  );
}
