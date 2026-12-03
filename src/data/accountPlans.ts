export type AccountType = 'simple' | 'member' | 'unionist' | 'company';

export interface AccountPlan {
  id: AccountType;
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  highlighted?: boolean;
}

export const accountPlans: AccountPlan[] = [
  {
    id: 'simple',
    name: 'Cont persoană fizică',
    price: 'Gratuit',
    period: '',
    description: 'Profil profesional și acces la comunitatea Blue Card, fără abonament.',
    features: [
      'Profil personal pe platformă',
      'Acces la feedul comunității și piața muncii',
      'Recenzii și evaluări de la beneficiari',
    ],
  },
  {
    id: 'member',
    name: 'Membru Blue Card',
    price: '100 lei',
    period: '/lună',
    description: 'Abonament Blue Card pentru profesioniști verificați din orice tip de cont.',
    features: [
      'Disponibil pentru orice tip de cont, după verificarea manuală',
      'Toate postările tale pot apărea în primele 10 rezultate ale feed-ului',
      'Profil profesional Blue Card cu meserie și calificări verificate',
      'Acces la Marketplace se activează separat, cu abonamentul de 20 lei/lună',
    ],
  },
  {
    id: 'unionist',
    name: 'Membru Sindicat Virtual',
    price: '150 lei',
    period: '/lună',
    description: 'Un singur abonament care include Blue Card, acces Marketplace și calitatea de membru al Sindicatului Virtual.',
    features: [
      'Blue Card de 100 lei/lună și acces Marketplace cu până la 20 de anunțuri pe ciclu lunar',
      'Include accesul Marketplace de 20 lei/lună; nu se cumulează cu alte abonamente',
      'Menține activ și contul de firmă fără abonamentul separat de 5 lei/lună',
      'Drepturi de reprezentare locală la cerere și acces la dashboard',
      'Sprijin profesional și solidaritate de breaslă',
    ],
    highlighted: true,
  },
  {
    id: 'company',
    name: 'Cont firmă / furnizor',
    price: '5 lei',
    period: '/lună',
    description: 'Abonament recurent pentru menținerea activă a profilului firmei.',
    features: [
      'Profil de firmă sau furnizor și prezență în comunitate',
      'Acces la feed și piața muncii',
      'Recenzii și evaluări de la beneficiari',
      'Abonament recurent de 5 lei/lună pentru menținerea contului activ',
    ],
  },
];
