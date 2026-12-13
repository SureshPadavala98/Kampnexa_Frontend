import { createFileRoute } from "@tanstack/react-router";
import { canonical } from "@/lib/seo";
import { LegalPage, SUPPORT_EMAIL } from "@/components/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Kampnexa" },
      { name: "description", content: "How Kampnexa collects, uses and protects your data." },
      ...canonical("/privacy").meta,
    ],
    links: canonical("/privacy").links,
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="13 December 2026"
      intro="Kampnexa is a campus marketplace and careers platform for college students in India. This policy explains what information we collect, why we collect it, who can see it and the choices you have."
    >
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            Account details: your name, email address, password (stored only as a secure hash) and,
            if you add it, your phone number.
          </li>
          <li>
            Student profile: college, course, academic and graduation year, skills and the resume
            you upload.
          </li>
          <li>
            College verification: the email address you verify with and the result of the
            verification.
          </li>
          <li>
            Employer profile: company name, website, description, logo and the opportunities you
            post.
          </li>
          <li>
            Activity: marketplace listings and photos, saved items, applications, messages, reports
            and notifications.
          </li>
          <li>
            Technical data: basic server logs (such as IP address and time of request) used for
            security and to fix errors.
          </li>
        </ul>
      </section>
      <section>
        <h2>How we use it</h2>
        <ul>
          <li>
            To run your account, verify your college and keep the marketplace limited to real
            students.
          </li>
          <li>To show you opportunities that match your resume and skills.</li>
          <li>To deliver messages, notifications and verification codes by email.</li>
          <li>To prevent fraud and abuse, and to review reported listings.</li>
        </ul>
        <p className="mt-2">
          We do not sell your personal information and we do not show third-party advertising.
        </p>
      </section>
      <section>
        <h2>Who can see your information</h2>
        <ul>
          <li>
            Other users see your name, college and listings. Your email and phone are shown to
            buyers only if you turn that on in your profile.
          </li>
          <li>
            An employer receives your profile and resume only when you apply to one of their
            opportunities.
          </li>
          <li>Messages are visible only to the people in the conversation.</li>
          <li>Our hosting and email providers process data on our behalf to run the service.</li>
          <li>We may disclose information when required by Indian law.</li>
        </ul>
      </section>
      <section>
        <h2>Storage and security</h2>
        <p>
          Data is stored on secured cloud servers. Passwords are hashed, connections use HTTPS, and
          access to production data is restricted. No method of storage is perfectly secure, so
          please use a strong, unique password.
        </p>
      </section>
      <section>
        <h2>Your choices</h2>
        <ul>
          <li>Edit your profile, contact visibility and listings at any time.</li>
          <li>Remove your resume from the Resume page whenever you like.</li>
          <li>
            Ask us to export or delete your account and data by writing to {SUPPORT_EMAIL}. Some
            records may be kept where the law requires it.
          </li>
        </ul>
      </section>
      <section>
        <h2>Cookies and local storage</h2>
        <p>
          We use your browser&apos;s local storage to keep you signed in and remember basic
          settings. We do not use advertising or tracking cookies.
        </p>
      </section>
      <section>
        <h2>Children</h2>
        <p>
          Kampnexa is meant for college students and employers. It is not intended for anyone under
          16.
        </p>
      </section>
      <section>
        <h2>Changes</h2>
        <p>
          We may update this policy. We will change the date above and, for significant changes, let
          you know in the app.
        </p>
      </section>
    </LegalPage>
  );
}
