import { useState, type FormEvent } from 'react';
import { Loader2, CheckCircle2, Building2, User } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/use-auth';
import { counties } from '@/data/counties';
import {
  COMPANY_TYPE_OPTIONS,
  type AccountCategory,
  type CompanyType,
  type Profile,
} from '@/types/profile';
import FormError from '@/components/admin/FormError';
import CompanyDetailsFields from '@/components/profile/CompanyDetailsFields';
import ProfileVisibilityNotice from '@/components/profile/ProfileVisibilityNotice';
import { parseServices, validateCompanyDetails, type CompanyDetailsValues } from '@/components/profile/company-details';
import { countries, countryCodes, type CountryCode } from '@/lib/country';

interface ProfileFormProps {
  existing: Profile | null;
  onDone: () => void;
}

const inputClass =
  'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15';

export default function ProfileForm({ existing, onDone }: ProfileFormProps) {
  const { user } = useAuth();
  const [category, setCategory] = useState<AccountCategory>(existing?.account_category ?? 'individual');
  const [companyType, setCompanyType] = useState<CompanyType | ''>(existing?.company_type ?? '');
  const [fullName, setFullName] = useState(existing?.full_name ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [county, setCounty] = useState(existing?.county ?? '');
  const [countryCode, setCountryCode] = useState<CountryCode>(existing?.country_code ?? 'RO');
  const [city, setCity] = useState(existing?.city ?? '');
  const [age, setAge] = useState(existing?.age?.toString() ?? '');
  const [profession, setProfession] = useState(existing?.profession ?? '');
  const [cui, setCui] = useState(existing?.cui ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [administrator, setAdministrator] = useState(existing?.administrator ?? '');
  const [bio, setBio] = useState(existing?.bio ?? '');
  const [companyDetails, setCompanyDetails] = useState<CompanyDetailsValues>({
    website: existing?.website ?? '',
    email: existing?.email ?? '',
    foundedYear: existing?.founded_year?.toString() ?? '',
    services: existing?.services?.join('\n') ?? '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isCompany = category === 'company';

  const validate = (): string | null => {
    if (fullName.trim().length < 2) return 'Introdu numele complet.';
    if (!/^[+0-9\s()-]{6,30}$/.test(phone.trim())) return 'Introdu un număr de telefon valid.';
    if (!county) return 'Alege județul.';
    if (isCompany) {
      if (!companyType) return 'Alege tipul firmei.';
      if (cui.trim().length < 2) return 'Introdu CUI-ul firmei.';
      if (address.trim().length < 5) return 'Introdu adresa firmei.';
      if (administrator.trim().length < 2) return 'Introdu numele administratorului.';
      const detailsError = validateCompanyDetails(companyDetails);
      if (detailsError) return detailsError;
    } else {
      const ageNum = parseInt(age, 10);
      if (isNaN(ageNum) || ageNum < 18) return 'Trebuie să ai cel puțin 18 ani.';
      if (profession.trim().length < 2) return 'Introdu meseria ta.';
    }
    return null;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    if (!user) {
      setError('Nu ești conectat.');
      return;
    }

    setSubmitting(true);
    setError('');

    const payload: Record<string, unknown> = {
      user_id: user.id,
      account_category: category,
      full_name: fullName.trim(),
      phone: phone.trim(),
      county,
      country_code: countryCode,
      content_language: countries[countryCode].language,
      city: city.trim() || null,
      bio: bio.trim() || null,
      profile_completed: true,
    };

    if (isCompany) {
      payload.company_type = companyType;
      payload.cui = cui.trim();
      payload.address = address.trim();
      payload.administrator = administrator.trim();
      payload.age = null;
      payload.profession = null;
      payload.website = companyDetails.website.trim() || null;
      payload.email = companyDetails.email.trim() || null;
      payload.founded_year = companyDetails.foundedYear.trim() ? parseInt(companyDetails.foundedYear, 10) : null;
      const services = parseServices(companyDetails.services);
      payload.services = services.length > 0 ? services : null;
    } else {
      payload.company_type = null;
      payload.cui = null;
      payload.address = null;
      payload.administrator = null;
      payload.website = null;
      payload.email = null;
      payload.founded_year = null;
      payload.services = null;
      payload.age = parseInt(age, 10);
      payload.profession = profession.trim();
    }

    const { error: upsertError } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'user_id' })
      .eq('user_id', user.id);

    setSubmitting(false);

    if (upsertError) {
      setError('Profilul nu a putut fi salvat. Încearcă din nou.');
      return;
    }

    onDone();
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50">
        <CheckCircle2 className="h-6 w-6 text-brand-700" />
      </div>
      <h1 className="mt-4 text-2xl font-bold leading-[1.2] text-slate-900">
        {existing ? 'Editează profilul' : 'Completează-ți profilul'}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        Profilul este obligatoriu și va fi vizibil public, inclusiv în căutările Google.
      </p>

      {/* Category selection */}
      <div className="mt-6">
        <p className="text-sm font-semibold text-slate-800">Tip de cont</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setCategory('individual')}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
              category === 'individual'
                ? 'border-brand-700 ring-2 ring-brand-700/20 bg-brand-50'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <User className="h-6 w-6 text-brand-700" />
            <div>
              <p className="font-semibold text-slate-900">Persoană fizică</p>
              <p className="text-sm text-slate-500">Meseriaș sau profesionist individual</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setCategory('company')}
            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
              category === 'company'
                ? 'border-brand-700 ring-2 ring-brand-700/20 bg-brand-50'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <Building2 className="h-6 w-6 text-brand-700" />
            <div>
              <p className="font-semibold text-slate-900">Persoană juridică</p>
              <p className="text-sm text-slate-500">Firmă sau furnizor</p>
            </div>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        {/* Company sub-type */}
        {isCompany && (
          <label className="block text-sm font-semibold text-slate-800">
            Specificație firmă
            <select
              value={companyType}
              onChange={(e) => setCompanyType(e.target.value as CompanyType)}
              className={inputClass}
            >
              <option value="">Alege tipul firmei</option>
              {COMPANY_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-800">
            {isCompany ? 'Nume firmă' : 'Nume complet'}
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
              placeholder={isCompany ? 'SC Exemplu SRL' : 'Ion Popescu'}
              required
            />
          </label>
          <label className="block text-sm font-semibold text-slate-800">
            Telefon
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
              placeholder="07xx xxx xxx"
              required
            />
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-800">
            Țară
            <select
              value={countryCode}
              onChange={(event) => setCountryCode(event.target.value as CountryCode)}
              className={inputClass}
            >
              {countryCodes.map((code) => (
                <option key={code} value={code}>{countries[code].flag} {countries[code].name}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold text-slate-800">
            {countryCode === 'RO' ? 'Județ' : 'Regiune / județ'}
            {countryCode === 'RO' ? (
              <select value={county} onChange={(e) => setCounty(e.target.value)} className={inputClass}>
                <option value="">Alege județul</option>
                {counties.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            ) : (
              <input value={county} onChange={(e) => setCounty(e.target.value)} className={inputClass} required />
            )}
          </label>
          <label className="block text-sm font-semibold text-slate-800">
            Localitate (oraș)
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={inputClass}
              placeholder="București"
            />
          </label>
        </div>

        {/* Individual-specific fields */}
        {!isCompany && (
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-800">
              Vârsta
              <input
                type="number"
                min="18"
                max="100"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className={inputClass}
                placeholder="30"
                required
              />
            </label>
            <label className="block text-sm font-semibold text-slate-800">
              Meserie
              <input
                type="text"
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                className={inputClass}
                placeholder="Zidar, instalator, electrician..."
                required
              />
            </label>
          </div>
        )}

        {/* Company-specific fields */}
        {isCompany && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-800">
                CUI
                <input
                  type="text"
                  value={cui}
                  onChange={(e) => setCui(e.target.value)}
                  className={inputClass}
                  placeholder="RO12345678"
                  required
                />
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                Administrator
                <input
                  type="text"
                  value={administrator}
                  onChange={(e) => setAdministrator(e.target.value)}
                  className={inputClass}
                  placeholder="Ion Popescu"
                  required
                />
              </label>
            </div>
            <label className="block text-sm font-semibold text-slate-800">
              Adresa sediu
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className={inputClass}
                placeholder="Str. Exemplu nr. 1, București"
                required
              />
            </label>
            <CompanyDetailsFields
              values={companyDetails}
              onChange={setCompanyDetails}
              companyType={companyType}
              disabled={submitting}
            />
          </>
        )}

        <label className="block text-sm font-semibold text-slate-800">
          {isCompany ? 'Descrierea prezentării (opțional)' : 'Despre tine (opțional)'}
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className={inputClass}
            rows={3}
            placeholder={
              isCompany
                ? companyType === 'course_provider'
                  ? 'Prezintă cursurile, acreditările și experiența furnizorului...'
                  : companyType === 'materials_supplier'
                    ? 'Prezintă gama de produse, mărcile și condițiile de livrare...'
                    : 'Prezintă firma, experiența și tipurile de lucrări executate...'
                : 'Scurtă descriere despre tine și activitatea ta...'
            }
          />
        </label>

        <ProfileVisibilityNotice />
        {error && <FormError message={error} />}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-6 py-3.5 text-base font-semibold text-white transition-all hover:bg-brand-800 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
          {submitting ? 'Se salvează...' : 'Salvează profilul'}
        </button>
      </form>
    </div>
  );
}
