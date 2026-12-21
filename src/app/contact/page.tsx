import { PRIVACY_RIGHTS_HREF } from "@/lib/legal-slug";
import { SUPPORT_EMAIL, SUPPORT_REPLY_TIME } from "@/lib/support";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact — ShowUp",
  description: "How to reach ShowUp support.",
};

export default function ContactPage() {
  return (
    <section className="legal-prose mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1>Contact us</h1>
      <p>
        Email{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>
          <strong>{SUPPORT_EMAIL}</strong>
        </a>
        . We aim to reply {SUPPORT_REPLY_TIME}.
      </p>
      <h2>What to write about</h2>
      <ul>
        <li>Your ShowUp account, subscription or billing</li>
        <li>A problem taking or managing bookings</li>
        <li>A privacy request about your personal information</li>
      </ul>
      <p>
        <strong>Booked an appointment with a business?</strong> For anything about the appointment itself,
        contact the business directly. We can help with the booking system.
      </p>
      <p>
        Your data protection rights are explained in our{" "}
        <a href={PRIVACY_RIGHTS_HREF}>privacy policy</a>.
      </p>
    </section>
  );
}
