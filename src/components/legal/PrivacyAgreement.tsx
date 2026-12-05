export const PRIVACY_POLICY_VERSION = '2026-12-05-v2';

interface PrivacyAgreementProps {
  acknowledged: boolean;
  promotionAccepted: boolean;
  onAcknowledgedChange: (value: boolean) => void;
  onPromotionChange: (value: boolean) => void;
  disabled?: boolean;
}

export default function PrivacyAgreement({
  acknowledged,
  promotionAccepted,
  onAcknowledgedChange,
  onPromotionChange,
  disabled = false,
}: PrivacyAgreementProps) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
      <label className="flex items-start gap-3">
        <input type="checkbox" required className="mt-1 h-4 w-4" checked={acknowledged}
          onChange={(event) => onAcknowledgedChange(event.target.checked)} disabled={disabled} />
        <span>
          Confirm că am citit și înțeles{' '}
          <a href="/confidentialitate" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline">
            informarea privind datele personale
          </a>.
        </span>
      </label>
      <label className="flex items-start gap-3">
        <input type="checkbox" required className="mt-1 h-4 w-4" checked={promotionAccepted}
          onChange={(event) => onPromotionChange(event.target.checked)} disabled={disabled} />
        <span>
          Cunosc și doresc ca datele mele să fie publice, inclusiv numărul de telefon. Cunosc și doresc
          să fiu informat sau apelat în legătură cu serviciile oferite de mine și cu activitățile
          comunității Blue Card, atât telefonic, cât și prin email sau SMS. Înțeleg că profilul completat
          poate deveni o carte de vizită publică și mandatez operatorul Blue Card să îl prezinte pe
          platformă pentru promovarea serviciilor mele. Datele publice pot fi indexate de motoarele de
          căutare. Pot contacta operatorul pentru solicitări privind datele mele.
        </span>
      </label>
      <p className="text-xs text-slate-500">
        Aceste confirmări sunt separate de analiza opțională, care se controlează din „Preferințe”.
      </p>
    </div>
  );
}
