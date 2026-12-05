import { ArrowRight, Building2, CreditCard, Store, Users, WalletCards } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

const plans = [
  {
    titleKey: 'prices.company',
    priceKey: 'prices.tier_1',
    href: '/solicita?plan=company',
    icon: Building2,
  },
  {
    titleKey: 'prices.marketplace',
    priceKey: 'prices.tier_2',
    href: '/solicita?plan=marketplace',
    icon: Store,
  },
  {
    titleKey: 'prices.physicalCard',
    priceKey: 'prices.tier_3',
    href: '/comanda-card',
    icon: CreditCard,
  },
  {
    titleKey: 'prices.premium',
    priceKey: 'prices.tier_4',
    href: '/blue-card',
    icon: WalletCards,
  },
  {
    titleKey: 'prices.union',
    priceKey: 'prices.tier_5',
    href: '/solicita?plan=unionist',
    icon: Users,
  },
] as const;

export default function PricingGridUnificat() {
  const { t } = useTranslation();

  return (
    <section className="bg-[#F0F2F5] px-4 py-8 sm:px-6">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 md:grid-cols-5">
        {plans.map(({ titleKey, priceKey, href, icon: Icon }) => (
          <article
            key={priceKey}
            className="flex min-w-0 flex-col rounded-lg bg-white p-4 text-[15px] text-[#050505] shadow-[0_1px_2px_rgba(0,0,0,0.15)]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E7F3FF] text-[#1877F2]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-[17px] font-bold text-[#050505]">
              {t(titleKey)}
            </h3>
            <p className="mt-2 text-2xl font-bold leading-tight text-[#1877F2]">
              {t(priceKey)}
            </p>
            <Link
              to={href}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1877F2] py-2 text-[15px] font-bold text-white shadow-sm transition duration-200 hover:bg-[#166FE5]"
            >
              {t('prices.choose')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
