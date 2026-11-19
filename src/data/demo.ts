import type { Conversation, NotificationItem } from "./types";

/** Demo notifications shown on the Notifications page (fully mock). */
export const SEED_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    type: "recommendation",
    title: "New frontend internship near you",
    body: "WebCrafter Labs is hiring React interns — matches your saved skills.",
    createdAt: "2026-10-23",
    read: false,
  },
  {
    id: "n2",
    type: "verification",
    title: "College verification is pending",
    body: "Your verification request is in review. Demo: you can simulate a decision from the dashboard.",
    createdAt: "2026-10-22",
    read: false,
  },
  {
    id: "n3",
    type: "listing",
    title: "3 people saved a listing like yours",
    body: "Scientific calculators are getting steady attention in your college this week.",
    createdAt: "2026-10-21",
    read: true,
  },
  {
    id: "n4",
    type: "application",
    title: "Application status: Under review",
    body: "WebCrafter Labs moved your application to the review stage.",
    createdAt: "2026-10-20",
    read: true,
  },
  {
    id: "n5",
    type: "recommendation",
    title: "CodeStorm hackathon registrations open",
    body: "24 hours, ₹1L prize pool, Hyderabad. Registration closes 20 Nov.",
    createdAt: "2026-10-19",
    read: true,
  },
];

/** Demo conversations shown on the Messages page. Chat is local-only. */
export const SEED_CONVERSATIONS: Conversation[] = [
  {
    id: "c1",
    withName: "Kavya R.",
    aboutListingId: "l-casio",
    messages: [
      { from: "them", text: "Hi! Is the calculator still available?", at: "2026-10-21 10:14" },
      {
        from: "me",
        text: "Yes, it's available. You can pick it up near the library.",
        at: "2026-10-21 10:31",
      },
      { from: "them", text: "Great. Would you take ₹850?", at: "2026-10-21 10:33" },
    ],
  },
  {
    id: "c2",
    withName: "Vikram P.",
    aboutListingId: "l-hero-cycle",
    messages: [
      {
        from: "them",
        text: "Saw your cycle listing. Is the lock included?",
        at: "2026-10-19 18:02",
      },
      {
        from: "me",
        text: "Yes, I can include the lock if you pick up this week.",
        at: "2026-10-19 18:20",
      },
    ],
  },
  {
    id: "c3",
    withName: "Divya S.",
    messages: [
      {
        from: "them",
        text: "Hello, are you also selling the desk organizer separately?",
        at: "2026-10-22 09:05",
      },
    ],
  },
];
