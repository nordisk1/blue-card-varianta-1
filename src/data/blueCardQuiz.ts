export const BLUE_CARD_TRADES = [
  'Zugrav',
  'Faianțar',
  'Fierar',
  'Dulgher',
  'Parchetar',
  'Tâmplar',
  'Electrician',
  'Lăcătuș',
  'Montator termopane',
  'Montator gips-carton',
  'Montator aer condiționat',
  'Montator termosistem',
  'Hidroizolator',
  'Pietrar',
  'Montator tablă',
  'Tehnician în construcții',
  'Instalator',
] as const;

export type BlueCardTrade = (typeof BLUE_CARD_TRADES)[number];

const COMMON_QUESTIONS = [
  'Înainte de începerea lucrării, verifici zona și identifici riscurile vizibile?',
  'Folosești echipamentul individual de protecție potrivit lucrării?',
  'Verifici instrucțiunile tehnice și compatibilitatea materialelor înainte de utilizare?',
  'Este acceptabil să ignori regulile de securitate pentru a termina mai repede?',
] as const;

const TRADE_QUESTIONS: Record<BlueCardTrade, readonly string[]> = {
  'Zugrav': [
    'Verifici dacă suportul este curat, uscat și stabil înainte de aplicarea finisajului?',
    'Alegi amorsa și vopseaua conform tipului de suport și instrucțiunilor producătorului?',
    'Aplici vopseaua peste zone exfoliate fără să îndepărtezi straturile desprinse?',
    'Respecți timpul de uscare indicat între straturi?',
    'Amesteci produse incompatibile fără să verifici fișele tehnice?',
    'Protejezi suprafețele care nu trebuie vopsite și aerisești corespunzător?',
  ],
  'Faianțar': [
    'Verifici planeitatea și stabilitatea suportului înainte de placare?',
    'Alegi adezivul în funcție de placă, suport și condițiile de utilizare?',
    'Poți placa peste hidroizolație deteriorată fără remediere?',
    'Respecți rosturile și timpul de întărire prevăzute de sistemul folosit?',
    'Este în regulă să folosești adeziv după expirarea termenului de valabilitate?',
    'Verifici alinierea și planeitatea placării pe parcursul montajului?',
  ],
  'Fierar': [
    'Verifici materialul și dimensiunile înainte de debitarea sau fasonarea metalului?',
    'Fixezi stabil piesa înainte de găurire, debitare sau sudare?',
    'Este sigur să sudezi fără să verifici dacă procedeul este potrivit materialului?',
    'Verifici îmbinarea și stabilitatea piesei după asamblare?',
    'Folosești discuri abrazive fisurate dacă par să mai funcționeze?',
    'Îndepărtezi bavurile și protejezi muchiile care pot răni?',
  ],
  'Dulgher': [
    'Verifici dimensiunile și cotele înainte de debitarea elementelor?',
    'Asiguri sprijinirea și rigidizarea cofrajului înainte de turnare?',
    'Poți refolosi un element de cofraj deteriorat fără verificarea stabilității?',
    'Controlezi verticalitatea și etanșarea cofrajului înainte de betonare?',
    'Schimbi dimensiunile prevăzute în plan fără acordul responsabilului?',
    'Folosești scule adecvate și verifici starea lor înainte de lucru?',
  ],
  'Parchetar': [
    'Verifici umiditatea și planeitatea suportului înainte de montarea pardoselii?',
    'Respecți rosturile de dilatare și instrucțiunile producătorului?',
    'Montezi parchetul pe un suport umed fără să verifici cauza?',
    'Lași materialul să se aclimatizeze conform cerințelor sistemului?',
    'Blochezi rosturile perimetrale cu elemente fixe fără indicație tehnică?',
    'Verifici îmbinările și aspectul pardoselii pe măsură ce avansezi?',
  ],
  'Tâmplar': [
    'Verifici măsurătorile și unghiurile înainte de debitarea materialului?',
    'Selectezi elementele de fixare potrivite materialului și sarcinii?',
    'Poți ignora protecțiile sculelor de tăiere dacă lucrezi cu atenție?',
    'Verifici alinierea și funcționarea feroneriei după montaj?',
    'Folosești material cu defecte structurale fără să informezi clientul?',
    'Protejezi și finisezi muchiile conform specificației lucrării?',
  ],
  'Electrician': [
    'Identifici și întrerupi alimentarea înaintea intervenției la un circuit?',
    'Verifici lipsa tensiunii cu un aparat potrivit înainte de lucru?',
    'Este sigur să lucrezi la instalație sub tensiune fără procedurile și autorizările necesare?',
    'Alegi conductoarele și protecțiile conform proiectului și sarcinii circuitului?',
    'Înlocuiești o protecție cu una de valoare mai mare doar pentru că declanșează?',
    'Verifici continuitatea și funcționarea instalației înainte de predare?',
  ],
  'Lăcătuș': [
    'Verifici materialul și dimensiunile înainte de debitare sau găurire?',
    'Fixezi piesa în mod stabil înainte de prelucrare?',
    'Poți suda o piesă fără să verifici dacă procedeul este potrivit materialului?',
    'Verifici îmbinarea și finisajul după prelucrare?',
    'Folosești discuri abrazive fisurate dacă par să mai funcționeze?',
    'Îndepărtezi bavurile și protejezi muchiile care pot răni?',
  ],
  'Montator termopane': [
    'Verifici golul și dimensiunile înainte de montarea tâmplăriei?',
    'Folosești cale și puncte de fixare potrivite sistemului și suportului?',
    'Poți fixa cadrul doar cu spumă, fără elementele mecanice prevăzute?',
    'Verifici verticalitatea, nivelul și diagonalele cadrului?',
    'Blochezi drenajele sau acoperi orificiile de evacuare ale profilului?',
    'Verifici deschiderea, închiderea și etanșarea după montaj?',
  ],
  'Montator gips-carton': [
    'Alegi structura și distanțele dintre profile în funcție de sistem și placă?',
    'Verifici poziția instalațiilor înainte de închiderea structurii?',
    'Este acceptabil să folosești plăci standard într-o zonă cu cerințe speciale de umiditate sau foc?',
    'Decalezi îmbinările plăcilor conform sistemului de montaj?',
    'Strângi șuruburile până rup hârtia plăcii pentru a le ascunde?',
    'Folosești bandă și materiale de rost compatibile cu sistemul?',
  ],
  'Montator aer condiționat': [
    'Verifici traseul, poziția unităților și scurgerea condensului înainte de montaj?',
    'Respecți cerințele producătorului pentru distanțe și fixarea unităților?',
    'Poți elibera agent frigorific în atmosferă pentru a grăbi instalarea?',
    'Verifici etanșeitatea circuitului frigorific cu metoda și echipamentul potrivit?',
    'Pui în funcțiune echipamentul fără verificările și operațiile cerute de producător?',
    'Verifici evacuarea condensului și funcționarea sistemului la final?',
  ],
  'Montator termosistem': [
    'Verifici starea și compatibilitatea suportului înainte de montarea sistemului?',
    'Folosești componente compatibile și respecți configurația sistemului ales?',
    'Poți omite armarea cu plasă în zonele prevăzute de sistem?',
    'Decalezi rosturile plăcilor și tratezi corect colțurile și golurile?',
    'Acoperi diblurile insuficient fixate fără să remediezi prinderea?',
    'Respecți condițiile de temperatură și vreme indicate pentru aplicare?',
  ],
  'Hidroizolator': [
    'Verifici suportul, pantele și detaliile de racord înainte de aplicarea hidroizolației?',
    'Alegi produsul și stratificația în funcție de expunerea la apă?',
    'Poți acoperi o hidroizolație cu bășici sau desprinderi fără remediere?',
    'Tratezi colțurile, străpungerile și rosturile conform sistemului folosit?',
    'Aplici următorul strat înainte de uscarea celui precedent, indiferent de instrucțiuni?',
    'Verifici continuitatea și protejarea stratului hidroizolant înainte de acoperire?',
  ],
  'Pietrar': [
    'Verifici suportul și măsori piesele înainte de debitarea pietrei?',
    'Alegi sistemul de prindere potrivit greutății și tipului de placare?',
    'Poți ridica și manipula o placă grea fără mijloace ajutătoare sau echipă?',
    'Verifici planeitatea și alinierea placării în timpul montajului?',
    'Folosești piese fisurate în zone solicitate fără să evaluezi riscul?',
    'Protejezi muchiile și suprafața pietrei pe durata montajului?',
  ],
  'Montator tablă': [
    'Verifici suportul, panta și suprapunerile prevăzute pentru învelitoare?',
    'Folosești elemente de fixare compatibile cu tabla și suportul?',
    'Poți tăia tabla cu un procedeu care deteriorează protecția anticorozivă fără remediere?',
    'Asiguri fixarea și suprapunerea corectă în zonele expuse vântului și apei?',
    'Lucrezi pe acoperiș fără protecție împotriva căderii de la înălțime?',
    'Verifici coamele, dolile și străpungerile pentru continuitatea protecției la apă?',
  ],
  'Tehnician în construcții': [
    'Verifici revizia proiectului și cotele înainte de a transmite indicații în teren?',
    'Consemnezi neconformitățile și le comunici persoanei responsabile?',
    'Poți aproba o modificare de proiect fără autorizarea competentă?',
    'Verifici măsurătorile și documentele de calitate relevante pentru lucrare?',
    'Este corect să ascunzi o neconformitate pentru a evita întârzierea?',
    'Păstrezi evidențe clare ale verificărilor și instrucțiunilor comunicate?',
  ],
  'Instalator': [
    'Verifici traseul și materialele potrivite tipului de instalație?',
    'Respecți cerințele producătorului pentru îmbinări și presiuni de lucru?',
    'Poți folosi componente cu destinație diferită fără confirmarea compatibilității?',
    'Verifici etanșeitatea instalației înainte de închiderea traseelor?',
    'Ignori o pierdere mică dacă instalația pare să funcționeze?',
    'Verifici funcționarea, scurgerile și accesibilitatea robinetelor după montaj?',
  ],
};

const TRADE_ANSWERS: Record<BlueCardTrade, readonly boolean[]> = {
  'Zugrav': [true, true, false, true, false, true],
  'Faianțar': [true, true, false, true, false, true],
  'Fierar': [true, true, false, true, false, true],
  'Dulgher': [true, true, false, true, false, true],
  'Parchetar': [true, true, false, true, false, true],
  'Tâmplar': [true, true, false, true, false, true],
  'Electrician': [true, true, false, true, false, true],
  'Lăcătuș': [true, true, false, true, false, true],
  'Montator termopane': [true, true, false, true, false, true],
  'Montator gips-carton': [true, true, false, true, false, true],
  'Montator aer condiționat': [true, true, false, true, false, true],
  'Montator termosistem': [true, true, false, true, false, true],
  'Hidroizolator': [true, true, false, true, false, true],
  'Pietrar': [true, true, false, true, false, true],
  'Montator tablă': [true, true, false, true, false, true],
  'Tehnician în construcții': [true, true, false, true, false, true],
  'Instalator': [true, true, false, true, false, true],
};

export function getBlueCardQuestions(profession: string) {
  if (!BLUE_CARD_TRADES.includes(profession as BlueCardTrade)) return null;
  const trade = profession as BlueCardTrade;
  return [
    ...COMMON_QUESTIONS,
    ...TRADE_QUESTIONS[trade],
  ].map((text, index) => ({
    id: `${trade}-${index + 1}`,
    text,
    correctAnswer: index < COMMON_QUESTIONS.length
      ? index !== 3
      : TRADE_ANSWERS[trade][index - COMMON_QUESTIONS.length],
  }));
}
