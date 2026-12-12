import { Link } from "@tanstack/react-router";
import { Mail, MapPin } from "lucide-react";
import { Logo } from "@/components/Logo";

export interface FooterLinkItem {
  label: string;
  to: string;
  hash?: string;
  mailto?: string;
}

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-secondary/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            Kampnexa is the multi-college platform where students buy, sell and grow — second-hand
            products, internships, jobs and campus communities across India.
          </p>
          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <MapPin className="h-4 w-4" aria-hidden /> kampnexa.com — built for campuses, by
            students
          </p>
          <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
            <Mail className="h-4 w-4" aria-hidden />
            <a href="mailto:support@kampnexa.com" className="hover:text-primary">
              support@kampnexa.com
            </a>
          </p>
        </div>
        <nav aria-label="Platform links">
          <h3 className="text-sm font-semibold text-foreground">Platform</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/" className="hover:text-primary">
                Home
              </Link>
            </li>
            <li>
              <Link to="/student/marketplace" className="hover:text-primary">
                Campus Marketplace
              </Link>
            </li>
            <li>
              <Link to="/student/opportunities" className="hover:text-primary">
                Opportunities
              </Link>
            </li>
            <li>
              <Link to="/signup" className="hover:text-primary">
                Get Started Free
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Company links">
          <h3 className="text-sm font-semibold text-foreground">Company</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/" hash="about" className="hover:text-primary">
                About
              </Link>
            </li>
            <li>
              <Link to="/" hash="how-it-works" className="hover:text-primary">
                How it works
              </Link>
            </li>
            <li>
              <Link to="/" hash="trust" className="hover:text-primary">
                Trust &amp; Safety
              </Link>
            </li>
            <li>
              <a href="mailto:support@kampnexa.com" className="hover:text-primary">
                Help &amp; Contact
              </a>
            </li>
            <li>
              <Link to="/terms" className="hover:text-primary">
                Terms of Use
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-primary">
                Privacy Policy
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-border py-4">
        <p className="text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Kampnexa · Your Campus. Your Next Move.
        </p>
      </div>
    </footer>
  );
}
