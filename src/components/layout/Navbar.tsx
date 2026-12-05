import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Menu,
  X,
  BookOpen,
  UserPlus,
  UserCheck,
  CreditCard,
  Info,
  Users,
  MessageSquare,
  ChevronDown,
  Layers,
  Scale,
  Scroll,
  Home,
  ShoppingBag,
  HardHat,
  FileText,
  LayoutGrid,
  Search,
  CircleHelp,
} from 'lucide-react';
import { useAuth } from '@/lib/use-auth';
import ActivityBell from '@/components/common/ActivityBell';
import LanguageSelector from '@/components/common/LanguageSelector';
import { countries, getViewingCountry } from '@/lib/country';

const navStructure = [
  {
    type: 'single',
    name: 'Acasă',
    path: '/',
    icon: <Home className="w-4 h-4" />,
  },
  {
    type: 'group',
    groupName: 'Vreau să știu',
    icon: <Info className="w-4 h-4" />,
    links: [
      {
        name: 'Termeni și condiții',
        path: '/termeni-si-conditii',
        icon: <FileText className="w-4 h-4" />,
      },
      {
        name: 'Despre noi',
        path: '/despre-noi',
        icon: <Info className="w-4 h-4" />,
      },
    ],
  },
  {
    type: 'group',
    groupName: 'Economia',
    icon: <LayoutGrid className="w-4 h-4" />,
    links: [
      {
        name: 'Revistă',
        path: '/revista',
        icon: <BookOpen className="w-4 h-4" />,
      },
      {
        name: 'Marketplace',
        path: '/marketplace',
        icon: <ShoppingBag className="w-4 h-4" />,
      },
      {
        name: 'Afiliere',
        path: '/afiliere',
        icon: <Users className="w-4 h-4" />,
      },
    ],
  },
  {
    type: 'single',
    name: 'Construiește cu noi',
    path: '/nordisk',
    icon: <HardHat className="w-4 h-4" />,
  },
  {
    type: 'group',
    groupName: 'Comunitate',
    icon: <Users className="w-4 h-4" />,
    links: [
      {
        name: 'Caută Membri',
        path: '/membri',
        icon: <Search className="w-4 h-4" />,
      },
      {
        name: 'Chestionare',
        path: '/chestionare',
        icon: <BookOpen className="w-4 h-4" />,
      },
      {
        name: 'Feedul comunității',
        path: '/feed',
        icon: <MessageSquare className="w-4 h-4" />,
      },
      {
        name: 'Întrebări și răspunsuri',
        path: '/comunitate/intrebari',
        icon: <CircleHelp className="w-4 h-4" />,
      },
    ],
  },
] as const;

const dropdownLinks = [
  {
    name: 'Cod de Onoare',
    path: '/cod-de-onoare',
    icon: <Scroll className="w-4 h-4 text-amber-600" />,
    highlight: true,
  },
  {
    name: 'Comandă Card',
    path: '/comanda-card',
    icon: <CreditCard className="w-4 h-4 text-blue-600" />,
  },
  {
    name: 'Blue Card',
    path: '/blue-card',
    icon: <CreditCard className="w-4 h-4 text-blue-700" />,
  },
  {
    name: 'Sindicat',
    path: '/sindicat',
    icon: <Scale className="w-4 h-4 text-red-600" />,
  },
];

export default function Navbar() {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  const { user, profile } = useAuth();
  const [country, setCountry] = useState(
    () => getViewingCountry(profile?.country_code, i18n.resolvedLanguage ?? 'ro'),
  );

  useEffect(() => {
    setCountry(getViewingCountry(profile?.country_code, i18n.resolvedLanguage ?? 'ro'));
  }, [profile?.country_code, i18n.resolvedLanguage]);

  useEffect(() => {
    const updateCountry = (event: Event) => setCountry((event as CustomEvent<typeof country>).detail);
    window.addEventListener('bluecard:country-changed', updateCountry);
    return () => window.removeEventListener('bluecard:country-changed', updateCountry);
  }, []);

  // Păstrăm regula de acces existentă.
  const hasUnionAccess = Boolean(
    profile?.blue_card_active || user?.email === 'nordiskgrup@gmail.com'
  );

  const dropdownRef = useRef<HTMLDivElement>(null);
  const navDropdownRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setIsDropdownOpen(false);
      }

      if (
        navDropdownRef.current &&
        !navDropdownRef.current.contains(target) &&
        !mobileMenuRef.current?.contains(target)
      ) {
        setOpenGroup(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    setIsOpen(false);
    setIsDropdownOpen(false);
    setOpenGroup(null);
  }, [user]);

  const authTarget = user ? '/cont' : '/cont?mode=signup';
  const authLabel = user ? 'Contul Meu' : 'Cont Nou';

  const closeMobileMenu = () => {
    setIsOpen(false);
    setOpenGroup(null);
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
      isActive
        ? 'bg-blue-50 text-blue-700'
        : 'text-slate-600 hover:bg-slate-50 hover:text-blue-700'
    }`;

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 font-sans shadow-sm backdrop-blur-xl">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-[72px] items-center justify-between gap-4">

          {/* LOGO */}
          <div className="flex shrink-0 items-center gap-3">
            <Link
              to="/"
              className="group flex items-center gap-2"
              aria-label={t('nav.homeLabel')}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-sm font-black text-amber-400 shadow-md transition-transform group-hover:scale-105">
                BC
              </span>

              <span className="flex flex-col leading-none">
                <span className="text-lg font-black tracking-tight text-slate-950">
                  BLUE CARD
                </span>
                <span className="mt-1 text-[8px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  {countries[country].name}
                </span>
              </span>
            </Link>

            {/* DROPDOWN ACCESEAZĂ */}
            <div className="relative hidden sm:block" ref={dropdownRef}>
              <button
                type="button"
                aria-expanded={isDropdownOpen}
                onClick={() => setIsDropdownOpen((value) => !value)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-[10px] font-black uppercase tracking-wider text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <Layers className="h-4 w-4 text-blue-400" />
                Accesează
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    isDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isDropdownOpen && (
                <div className="absolute left-0 top-full z-[70] mt-3 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
                  <div className="px-3 py-2">
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">
                      Acces rapid
                    </p>
                  </div>

                  {dropdownLinks.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsDropdownOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-3 text-xs font-bold transition ${
                        item.highlight
                          ? 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item.icon}
                      {item.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* NAVIGARE DESKTOP */}
          <div
            className="hidden items-center gap-1 xl:flex"
            ref={navDropdownRef}
          >
            {navStructure.map((item) => {
              if (item.type === 'single') {
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-xl px-3 py-2.5 text-[10px] font-black uppercase tracking-wide transition ${
                        isActive
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-blue-700'
                      }`
                    }
                  >
                    {item.icon}
                    <span>{item.name}</span>
                  </NavLink>
                );
              }

              const isGroupOpen = openGroup === item.groupName;

              return (
                <div key={item.groupName} className="relative">
                  <button
                    type="button"
                    aria-expanded={isGroupOpen}
                    onClick={() =>
                      setOpenGroup(isGroupOpen ? null : item.groupName)
                    }
                    className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-[10px] font-black uppercase tracking-wide transition ${
                      isGroupOpen
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-blue-700'
                    }`}
                  >
                    {item.icon}
                    <span>{item.groupName}</span>
                    <ChevronDown
                      className={`h-3 w-3 transition-transform ${
                        isGroupOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isGroupOpen && (
                    <div className="absolute left-0 top-full z-[70] mt-3 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
                      {item.links.map((link) => (
                        <NavLink
                          key={link.path}
                          to={link.path}
                          onClick={() => setOpenGroup(null)}
                          className={linkClass}
                        >
                          <span className="text-slate-400">{link.icon}</span>
                          {link.name}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* CONT + MENIU MOBIL */}
          <div className="flex h-full shrink-0 items-center gap-2 sm:gap-2.5">
            <ActivityBell />
            <LanguageSelector />
            <Link
              to={authTarget}
              className="hidden items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-[10px] font-black uppercase tracking-wider text-white shadow-md transition hover:bg-blue-700 lg:inline-flex"
            >
              {user ? (
                <UserCheck className="h-4 w-4" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              {user ? t('actions.myAccount') : t('actions.createAccount')}
            </Link>

            <button
              type="button"
              aria-label={t(isOpen ? 'nav.closeMenu' : 'nav.openMenu')}
              aria-expanded={isOpen}
              onClick={() => setIsOpen((value) => !value)}
              className="inline-flex h-11 min-w-11 items-center justify-center rounded-xl border border-slate-300 text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 xl:hidden"
            >
              {isOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* MENIU MOBIL */}
      {isOpen && (
        <div ref={mobileMenuRef} className="max-h-[85vh] overflow-y-auto border-t border-slate-200 bg-white px-4 pb-6 pt-4 shadow-xl xl:hidden">
          <div className="mb-4 grid grid-cols-2 gap-2">
            <Link
              to="/chestionare"
              onClick={closeMobileMenu}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-xs font-black text-white shadow-sm transition hover:bg-blue-700"
            >
              <BookOpen className="h-4 w-4" />
              Chestionare
            </Link>

            <Link
              to="/marketplace"
              onClick={closeMobileMenu}
              className="flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-3 py-3 text-xs font-black text-white shadow-sm transition hover:bg-slate-800"
            >
              <ShoppingBag className="h-4 w-4 text-amber-400" />
              {t('actions.marketplace')}
            </Link>
          </div>

          <div className="space-y-1">
            {navStructure.map((item) => {
              if (item.type === 'single') {
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={closeMobileMenu}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                        isActive
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`
                    }
                  >
                    <span className="text-slate-400">{item.icon}</span>
                    {item.name}
                  </NavLink>
                );
              }

              const isGroupOpen = openGroup === item.groupName;

              return (
                <div key={item.groupName} className="rounded-xl">
                  <button
                    type="button"
                    aria-expanded={isGroupOpen}
                    onClick={() =>
                      setOpenGroup(isGroupOpen ? null : item.groupName)
                    }
                    className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-3">
                      <span className="text-slate-400">{item.icon}</span>
                      {item.groupName}
                    </span>

                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform ${
                        isGroupOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isGroupOpen && (
                    <div className="ml-5 space-y-1 border-l-2 border-slate-100 py-2 pl-4">
                      {item.links.map((link) => (
                        <NavLink
                          key={link.path}
                          to={link.path}
                          onClick={closeMobileMenu}
                          className={({ isActive }) =>
                            `flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm transition ${
                              isActive
                                ? 'font-bold text-blue-700'
                                : 'text-slate-600 hover:bg-slate-50'
                            }`
                          }
                        >
                          <span className="text-slate-400">{link.icon}</span>
                          {link.name}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ACCESEAZĂ */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="mb-2 px-3 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
              Accesează
            </p>

            {dropdownLinks
              .filter((item) => item.path !== '/sindicat')
              .map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={closeMobileMenu}
                  className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  {item.icon}
                  {item.name}
                </Link>
              ))}

            {/* Păstrăm ruta mobilă existentă */}
            {hasUnionAccess && (
              <div className="mt-2">
                <Link
                  to="/sindicat"
                  onClick={closeMobileMenu}
                  className="flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-3 text-xs font-black tracking-widest text-amber-400 shadow-md transition hover:bg-slate-800"
                >
                  <Scale className="h-4 w-4" />
                  SINDICAT
                </Link>
              </div>
            )}
          </div>

          {/* AUTENTIFICARE */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <Link
              to={authTarget}
              onClick={closeMobileMenu}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-black uppercase tracking-wide text-white shadow-md transition hover:bg-blue-700"
            >
              {user ? (
                <UserCheck className="h-4 w-4" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              {authLabel}
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}