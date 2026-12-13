import { createFileRoute, Link } from "@tanstack/react-router";
import { canonical } from "@/lib/seo";
import { LegalPage, SUPPORT_EMAIL } from "@/components/LegalPage";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Use — Kampnexa" },
      {
        name: "description",
        content: "The rules for using Kampnexa's campus marketplace and careers platform.",
      },
      ...canonical("/terms").meta,
    ],
    links: canonical("/terms").links,
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      updated="13 December 2026"
      intro="By creating an account or using Kampnexa you agree to these terms. Please read them together with our Privacy Policy."
    >
      <section>
        <h2>Who can use Kampnexa</h2>
        <ul>
          <li>Students enrolled in a college or university in India, and employers hiring them.</li>
          <li>
            You must give accurate information and keep your password private. You are responsible
            for activity on your account.
          </li>
          <li>
            Selling on the marketplace requires a verified college. Applying and listing require a
            complete profile.
          </li>
        </ul>
      </section>
      <section>
        <h2>Marketplace rules</h2>
        <ul>
          <li>Describe items honestly, with real photos and a fair price.</li>
          <li>
            Only legal items may be listed. Weapons, drugs, alcohol, tobacco, counterfeit goods,
            exam papers and anything against your college&apos;s rules are not allowed.
          </li>
          <li>
            Meet in public places on campus and inspect items before paying. Never pay in advance or
            share OTPs or bank details.
          </li>
          <li>
            Kampnexa does not take part in payments or deliveries. Deals are made directly between
            students, who are responsible for them.
          </li>
        </ul>
      </section>
      <section>
        <h2>Opportunities and applications</h2>
        <ul>
          <li>
            Employers must post genuine opportunities with accurate details, and must not charge
            students any fee to apply or join.
          </li>
          <li>Employers may use applicant information only to assess that application.</li>
          <li>
            Opportunities marked as applying on the company site are handled by that company under
            its own terms.
          </li>
          <li>Kampnexa does not guarantee any interview, offer or outcome.</li>
        </ul>
      </section>
      <section>
        <h2>Not allowed</h2>
        <ul>
          <li>Harassment, spam, scams, impersonation or misleading content.</li>
          <li>Collecting other users&apos; data, or scraping or overloading the service.</li>
          <li>Trying to get around verification, profile checks or security.</li>
        </ul>
      </section>
      <section>
        <h2>Your content</h2>
        <p>
          You own what you post. You allow Kampnexa to store and display it so the service works.
          You can remove your listings and resume at any time.
        </p>
      </section>
      <section>
        <h2>Suspension</h2>
        <p>
          We may remove content or suspend accounts that break these terms or put others at risk.
          Use the Report button on a listing, or write to {SUPPORT_EMAIL}, to tell us about a
          problem.
        </p>
      </section>
      <section>
        <h2>Limitation of liability</h2>
        <p>
          Kampnexa is provided as is. To the extent allowed by law, we are not liable for losses
          from deals between users, from opportunities posted by employers, or from interruptions to
          the service.
        </p>
      </section>
      <section>
        <h2>Changes and governing law</h2>
        <p>
          We may update these terms and will change the date above when we do. These terms are
          governed by the laws of India. See also our{" "}
          <Link to="/privacy" className="font-medium text-primary hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </section>
    </LegalPage>
  );
}
