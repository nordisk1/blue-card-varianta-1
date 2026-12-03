import { Globe, Mail, CalendarDays, ListChecks } from 'lucide-react';
import type { CompanyType } from '@/types/profile';
import { companyInputClass, MAX_SERVICES, type CompanyDetailsValues } from '@/components/profile/company-details';

interface CompanyDetailsFieldsProps {
  values: CompanyDetailsValues;
  onChange: (next: CompanyDetailsValues) => void;
  companyType?: CompanyType | '';
  disabled?: boolean;
}

export default function CompanyDetailsFields({
  values,
  onChange,
  companyType,
  disabled = false,
}: CompanyDetailsFieldsProps) {
  const update = (patch: Partial<CompanyDetailsValues>) => onChange({ ...values, ...patch });
  const offeringLabel = companyType === 'materials_supplier'
    ? 'Produse și materiale oferite'
    : companyType === 'course_provider'
      ? 'Cursuri și programe de formare'
      : 'Servicii oferite';
  const offeringPlaceholder = companyType === 'materials_supplier'
    ? 'Câte un produs sau o categorie pe rând:\nMateriale termoizolante\nCiment și mortare'
    : companyType === 'course_provider'
      ? 'Câte un curs sau program pe rând:\nCalificare instalator\nInstruire securitate pe șantier'
      : 'Câte un serviciu pe rând:\nConstrucții rezidențiale\nFinisaje interioare';

  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-slate-800">
          <span className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-slate-400" /> Site web
          </span>
          <input
            type="url"
            value={values.website}
            onChange={(e) => update({ website: e.target.value })}
            disabled={disabled}
            className={companyInputClass}
            placeholder="https://www.exemplu.ro"
          />
        </label>
        <label className="block text-sm font-semibold text-slate-800">
          <span className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-slate-400" /> Email de contact
          </span>
          <input
            type="email"
            value={values.email}
            onChange={(e) => update({ email: e.target.value })}
            disabled={disabled}
            className={companyInputClass}
            placeholder="contact@exemplu.ro"
          />
        </label>
      </div>

      <label className="block text-sm font-semibold text-slate-800">
        <span className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-slate-400" /> Anul înființării
        </span>
        <input
          type="number"
          min="1800"
          max={new Date().getFullYear() + 1}
          value={values.foundedYear}
          onChange={(e) => update({ foundedYear: e.target.value })}
          disabled={disabled}
          className={companyInputClass}
          placeholder="2015"
        />
      </label>

      <label className="block text-sm font-semibold text-slate-800">
        <span className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-slate-400" /> {offeringLabel}
        </span>
        <textarea
          value={values.services}
          onChange={(e) => update({ services: e.target.value })}
          disabled={disabled}
          rows={4}
          className={companyInputClass}
          placeholder={offeringPlaceholder}
        />
        <span className="mt-1 block text-xs font-normal text-slate-400">
          Scrie fiecare serviciu pe un rând nou (maximum {MAX_SERVICES}).
        </span>
      </label>
    </div>
  );
}
