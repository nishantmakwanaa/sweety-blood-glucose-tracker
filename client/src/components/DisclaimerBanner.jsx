import { Info } from 'lucide-react';

export default function DisclaimerBanner() {
  return (
    <aside className="disclaimer-banner" aria-label="Personal tracking notice">
      <Info size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span>
        Sweety is intended for personal blood glucose tracking only and is not a substitute
        for professional medical advice, diagnosis, or treatment.
      </span>
    </aside>
  );
}
