import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy, Terms & Takedown — OpenSorts",
  description:
    "Privacy disclosures, terms of use, and abuse or DMCA takedown contact for OpenSorts by Thoughtformer Studio Commons.",
};

const CONTACT_EMAIL = "thoughtformerstudio@proton.me";

export default function LegalPage() {
  return (
    <main
      style={{
        maxWidth: 760,
        margin: "0 auto",
        padding: "3rem 1.5rem 5rem",
        lineHeight: 1.65,
      }}
    >
      <p style={{ marginBottom: "1.5rem" }}>
        <Link href="/">← Back to OpenSorts</Link>
      </p>

      <h1 style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>
        Privacy, Terms &amp; Takedown
      </h1>
      <p style={{ opacity: 0.75, marginBottom: "2.25rem" }}>
        OpenSorts · Thoughtformer Studio Commons · Effective December 2026
      </p>

      <section id="privacy" style={{ marginBottom: "2.25rem" }}>
        <h2 style={{ fontSize: "1.3rem", marginBottom: "0.5rem" }}>
          1. Privacy
        </h2>
        <ul style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.5rem" }}>
          <li>
            <strong>Local-first workspace:</strong> Browsing, boards, notes, and
            exports work without signing in and are stored in your browser&apos;s{" "}
            <code>localStorage</code>.
          </li>
          <li>
            <strong>Optional cloud sync &amp; community features:</strong> When
            enabled and you choose to sign in, OpenSorts stores your account
            identifier, synced workspace JSON, and any community cards, votes,
            or reviews you publish. OpenSorts does not collect passwords and
            does not copy your email address into your board database or a
            mailing list.
          </li>
          <li>
            <strong>Private repository tokens:</strong> Ephemeral read-only
            tokens supplied to Connect Existing Project are used only for that
            request and are never logged, persisted, or added to shared caches.
          </li>
          <li>
            <strong>Third-party requests:</strong> Project cover images load
            directly in your browser from allowlisted project hosts (with{" "}
            <code>no-referrer</code>), and typography loads from Google Fonts (
            <code>fonts.googleapis.com</code>). Those third-party hosts receive
            standard browser request metadata (such as your IP address).
          </li>
          <li>
            <strong>Export &amp; deletion:</strong> You can export your local or
            synced workspace at any time, delete your cloud copy from account
            settings, or email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> for account
            or data removal requests.
          </li>
        </ul>
      </section>

      <section id="terms" style={{ marginBottom: "2.25rem" }}>
        <h2 style={{ fontSize: "1.3rem", marginBottom: "0.5rem" }}>
          2. Terms of Use
        </h2>
        <ul style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.5rem" }}>
          <li>
            <strong>Provided as-is:</strong> OpenSorts is an early-stage
            discovery and planning workspace provided &ldquo;as is&rdquo; without
            warranty.
          </li>
          <li>
            <strong>Upstream licenses:</strong> Public repository visibility
            does not grant reuse rights. OpenSorts displays commit-pinned
            evidence to aid human review, but you are responsible for verifying
            each upstream project&apos;s license and attribution requirements
            before reusing its code or assets.
          </li>
          <li>
            <strong>Acceptable use:</strong> Do not submit spam, abusive or
            unlawful reviews, impersonate others, attempt to bypass rate limits,
            or abuse upstream API quotas through OpenSorts.
          </li>
          <li>
            <strong>Site rights:</strong> OpenSorts source code, design, and
            original copy are copyright Thoughtformer Studio Commons (All Rights
            Reserved). Third-party components retain their respective licenses.
          </li>
        </ul>
      </section>

      <section id="takedown">
        <h2 style={{ fontSize: "1.3rem", marginBottom: "0.5rem" }}>
          3. Abuse Reporting &amp; DMCA / Takedown
        </h2>
        <p style={{ marginBottom: "0.75rem" }}>
          To report abusive community cards or reviews, privacy concerns, or
          copyright / trademark takedown requests (including DMCA notices),
          email{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("OpenSorts Report / Takedown")}`}
          >
            {CONTACT_EMAIL}
          </a>{" "}
          with:
        </p>
        <ul style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.4rem" }}>
          <li>The exact OpenSorts URL, project card ID, or review text.</li>
          <li>
            The reason for the report (abuse, privacy, or copyright/trademark
            ownership details).
          </li>
          <li>A contact email address where we can follow up.</li>
        </ul>
        <p style={{ marginTop: "0.75rem" }}>
          For security vulnerabilities, please use GitHub&apos;s private{" "}
          <strong>Report a vulnerability</strong> flow or email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </section>
    </main>
  );
}
