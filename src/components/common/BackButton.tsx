import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function BackButton() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }

    navigate('/');
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Revino la pagina anterioară"
      className="fixed bottom-20 left-5 z-40 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 py-2 text-[15px] font-semibold text-slate-800 shadow-lg ring-1 ring-slate-200 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-fb-blue sm:left-6"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {t('nav.back')}
    </button>
  );
}
