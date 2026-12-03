export const MAX_SERVICES = 15;
export const MAX_SERVICE_LENGTH = 80;

export const companyInputClass =
  'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15';

export interface CompanyDetailsValues {
  website: string;
  email: string;
  foundedYear: string;
  services: string;
}

export function parseServices(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function validateCompanyDetails(values: CompanyDetailsValues): string | null {
  const website = values.website.trim();
  if (website && !/^https?:\/\/[^\s]+$/i.test(website)) return 'Adresa site-ului trebuie să înceapă cu http:// sau https://.';

  const email = values.email.trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Introdu un email valid.';

  const year = values.foundedYear.trim();
  if (year) {
    const yearNum = parseInt(year, 10);
    const maxYear = new Date().getFullYear() + 1;
    if (isNaN(yearNum) || yearNum < 1800 || yearNum > maxYear) return `Anul înființării trebuie să fie între 1800 și ${maxYear}.`;
  }

  const services = parseServices(values.services);
  if (services.length > MAX_SERVICES) return `Poți adăuga cel mult ${MAX_SERVICES} servicii.`;
  if (services.some((service) => service.length > MAX_SERVICE_LENGTH)) return `Fiecare serviciu poate avea cel mult ${MAX_SERVICE_LENGTH} de caractere.`;

  return null;
}
