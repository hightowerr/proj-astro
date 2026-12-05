/**
 * #175 D4: names the business as the party the customer books with, and links
 * the privacy policy and terms, at the point the customer gives their details.
 */
export function BookingPrivacyNotice({ shopName }: { shopName: string }) {
  return (
    <p className="text-center text-xs text-al-on-surface-variant">
      Your booking is with {shopName}. ShowUp handles your details for them —{" "}
      <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline">
        Privacy
      </a>{" "}
      ·{" "}
      <a href="/terms" target="_blank" rel="noopener noreferrer" className="underline">
        Terms
      </a>
    </p>
  );
}
