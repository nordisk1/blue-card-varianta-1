
import React from 'react';
import { Helmet } from 'react-helmet-async';
import { ShieldAlert, FileText, Scale, UserCheck, CreditCard, AlertCircle } from 'lucide-react';

export default function TermsAndConditions() {
  return (
    <div className="bg-slate-50 min-h-screen py-20 px-6">
      <Helmet>
        <title>Termeni și Condiții | Blue Card</title>
      </Helmet>

      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-extrabold text-slate-900 mb-4">Termeni și Condiții</h1>
          <p className="text-slate-600">Ultima actualizare: {new Date().toLocaleDateString('ro-RO')}</p>
        </div>

        <div className="space-y-8">
          {/* Sectiunea 1: Natura Serviciului */}
          <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-4 text-blue-600">
              <ShieldAlert className="w-6 h-6" />
              <h2 className="text-xl font-bold text-slate-900">1. Natura Serviciului Blue Card</h2>
            </div>
            <p className="text-slate-600 leading-relaxed mb-4">
              Blue Card este o platformă de <strong>identitate digitală</strong> destinată profesioniștilor din domeniul construcțiilor.
            </p>
            <div className="bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-xl">
              <div className="flex gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                <p className="text-sm text-amber-800">
                  <strong>IMPORTANT:</strong> Blue Card NU este un card bancar, NU este un instrument de plată și NU reprezintă o legitimație oficială emisă de instituțiile statului. Este un simbol virtual de apartenență la o comunitate profesională verificată.
                </p>
              </div>
            </div>
          </section>

          {/* Sectiunea 2: Utilizarea Platformei */}
          <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-4 text-blue-600">
              <UserCheck className="w-6 h-6" />
              <h2 className="text-xl font-bold text-slate-900">2. Înregistrarea și Verificarea</h2>
            </div>
            <ul className="space-y-3 text-slate-600">
              <li className="flex gap-2">
                <span className="text-blue-600 font-bold">•</span>
                Utilizatorul este responsabil pentru acuratețea datelor introduse în profilul public.
              </li>
              <li className="flex gap-2">
                <span className="text-blue-600 font-bold">•</span>
                Blue Card își rezervă dreptul de a suspenda profilurile care conțin informații false sau imagini care nu respectă standardele profesionale.
              </li>
            </ul>
          </section>

          {/* Sectiunea 3: Plăți și Servicii Premium */}
          <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-4 text-blue-600">
              <CreditCard className="w-6 h-6" />
              <h2 className="text-xl font-bold text-slate-900">3. Servicii Premium și Advertoriale</h2>
            </div>
            <p className="text-slate-600 leading-relaxed mb-4">
              Accesul la funcționalități avansate (cum ar fi advertorialele profesionale sau insigna de verificare) poate fi condiționat de plata unei taxe unice sau a unui abonament.
            </p>
            <p className="text-slate-600 leading-relaxed">
              Toate plățile sunt procesate securizat. Având în vedere natura digitală a serviciilor (activarea instantanee a profilului premium), sumele achitate nu sunt rambursabile după activarea serviciului.
            </p>
          </section>

          {/* Sectiunea 4: Proprietate Intelectuală */}
          <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-4 text-blue-600">
              <FileText className="w-6 h-6" />
              <h2 className="text-xl font-bold text-slate-900">4. Drepturi de Autor</h2>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Conținutul publicat în secțiunea "Revistă" și designul platformei aparțin exclusiv Blue Card. Utilizatorii păstrează drepturile asupra fotografiilor cu lucrări proprii încărcate pe profil, dar acordă platformei dreptul de a le afișa în scopul promovării profilului respectiv.
            </p>
          </section>

          {/* Sectiunea 5: Limitarea Răspunderii */}
          <section className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-3 mb-4 text-blue-600">
              <Scale className="w-6 h-6" />
              <h2 className="text-xl font-bold text-slate-900">5. Limitarea Răspunderii</h2>
            </div>
            <p className="text-slate-600 leading-relaxed">
              Blue Card facilitează conexiunea dintre prestatori și beneficiari, dar nu este parte în contractele de execuție semnate între aceștia. Nu ne asumăm răspunderea pentru calitatea lucrărilor executate de utilizatorii platformei sau pentru eventualele litigii comerciale.
            </p>
          </section>
        </div>

        <div className="mt-12 text-center text-slate-500 text-sm">
          <p>Prin utilizarea acestui site, sunteți de acord cu acești termeni.</p>
          <p className="mt-2">Contact: nordiskgrup@gmail.com</p>
        </div>
      </div>
    </div>
  );
}