import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, PackageCheck, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { getBlueCardQuestions } from '@/data/blueCardQuiz';
import { supabase } from '@/lib/supabase';
import FormError from '@/components/admin/FormError';

interface BlueCardApplication {
  user_id: string;
  profession: string;
  applicant_name: string;
  applicant_phone: string;
  applicant_age: number;
  quiz_score: number;
  quiz_answers: boolean[];
  has_diploma: boolean;
  diploma_storage_path: string | null;
  references_data: { name: string; phone: string; relationship: string }[];
  work_samples: { address: string; photos: string[] }[];
  review_status: 'pending_review' | 'approved' | 'rejected';
  review_notes: string | null;
  submitted_at: string;
}

interface MemberInfo {
  full_name: string;
  email: string | null;
  phone: string;
  account_category: 'individual' | 'company';
  slug: string | null;
}

interface PhysicalOrder {
  id: string;
  user_id: string;
  order_type: 'initial' | 'replacement';
  delivery_address: string;
  lost_card_declared: boolean;
  status: 'paid' | 'fulfilled';
  created_at: string;
}

export default function BlueCardReviewCard() {
  const [applications, setApplications] = useState<BlueCardApplication[]>([]);
  const [members, setMembers] = useState<Record<string, MemberInfo>>({});
  const [orders, setOrders] = useState<PhysicalOrder[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [verifiedReferences, setVerifiedReferences] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setVerifiedReferences({});
    const [applicationResult, orderResult] = await Promise.all([
      supabase.from('blue_card_verification_applications').select('*').order('submitted_at', { ascending: false }),
      supabase.from('blue_card_physical_orders')
        .select('id, user_id, order_type, delivery_address, lost_card_declared, status, created_at')
        .in('status', ['paid', 'fulfilled'])
        .order('created_at', { ascending: false }),
    ]);
    if (applicationResult.error || orderResult.error) {
      setError('Solicitanții sau comenzile fizice nu au putut fi încărcate. Aplică migrarea Blue Card și verifică permisiunile administratorului.');
      setLoading(false);
      return;
    }

    const rows = (applicationResult.data ?? []) as BlueCardApplication[];
    const orderRows = (orderResult.data ?? []) as PhysicalOrder[];
    const userIds = [...new Set([...rows.map((row) => row.user_id), ...orderRows.map((row) => row.user_id)])];
    let memberMap: Record<string, MemberInfo> = {};
    if (userIds.length > 0) {
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('user_id, full_name, phone, account_category, slug')
        .in('user_id', userIds);
      if (profileError) {
        setError('Datele de contact ale solicitanților nu au putut fi încărcate.');
        setLoading(false);
        return;
      }
      memberMap = Object.fromEntries((profiles ?? []).map((profile) => [
        profile.user_id,
        {
          full_name: profile.full_name,
          phone: profile.phone,
          email: null,
          account_category: profile.account_category,
          slug: profile.slug,
        },
      ]));
    }
    setApplications(rows);
    setOrders(orderRows);
    setMembers(memberMap);
    setNotes(Object.fromEntries(rows.map((row) => [row.user_id, row.review_notes ?? ''])));
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const review = async (application: BlueCardApplication, status: 'approved' | 'rejected') => {
    setPendingId(application.user_id);
    setError('');
    setNotice('');
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      setError('Sesiunea administratorului nu mai este validă.');
      setPendingId(null);
      return;
    }
    const { error: updateError } = await supabase
      .from('blue_card_verification_applications')
      .update({
        review_status: status,
        review_notes: notes[application.user_id]?.trim() || null,
        reviewed_by: userData.user.id,
        reviewed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', application.user_id);
    if (updateError) {
      setError(`Verificarea nu a putut fi salvată: ${updateError.message}`);
    } else {
      if (status === 'approved') {
        const member = members[application.user_id];
        try {
          void supabase.functions.invoke('approve-blue-card-request', {
            body: {
              userId: application.user_id,
              applicantName: application.applicant_name,
              applicantEmail: member?.email || '',
              applicantPhone: application.applicant_phone,
              accountType: 'member',
              action: 'approve',
              notes: notes[application.user_id]?.trim() || null,
            },
          });
        } catch {
          // ignore notification error if backgrounding
        }
      }
      setNotice(status === 'approved' ? 'Solicitantul a fost aprobat; plata Blue Card este acum disponibilă și notificarea a fost trimisă.' : 'Solicitantul a fost marcat pentru completări.');
      await load();
    }
    setPendingId(null);
  };

  const openPrivateFile = async (path: string) => {
    setError('');
    const tab = window.open('about:blank', '_blank');
    if (!tab) {
      setError('Permite ferestrele pop-up pentru a deschide documentul privat.');
      return;
    }
    tab.opener = null;
    const { data, error: signedUrlError } = await supabase.storage
      .from('blue-card-verification')
      .createSignedUrl(path, 300);
    if (signedUrlError || !data?.signedUrl) {
      tab.close();
      setError('Fișierul privat nu a putut fi deschis.');
      return;
    }
    tab.location.href = data.signedUrl;
  };

  const markFulfilled = async (order: PhysicalOrder) => {
    setPendingId(order.id);
    setError('');
    const { error: updateError } = await supabase
      .from('blue_card_physical_orders')
      .update({ status: 'fulfilled', fulfilled_at: new Date().toISOString() })
      .eq('id', order.id)
      .eq('status', 'paid');
    if (updateError) setError(`Comanda nu a putut fi marcată ca expediată: ${updateError.message}`);
    else await load();
    setPendingId(null);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-brand-700" />
            Verificări Blue Card
          </h2>
          <p className="mt-1 text-sm text-slate-600">Verifică referințele și documentele înainte să aprobi accesul la plată.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-brand-700">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Reîncarcă
        </button>
      </div>
      {error && <div className="mt-4"><FormError message={error} /></div>}
      {notice && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      {loading ? (
        <div className="flex items-center justify-center gap-3 py-10 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-brand-700" /> Se încarcă verificările...
        </div>
      ) : applications.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">Nu există solicitări de verificare.</p>
      ) : (
        <ul className="mt-5 space-y-5">
          {applications.map((application) => {
            const member = members[application.user_id];
            const pending = pendingId === application.user_id;
            return (
              <li key={application.user_id} className="space-y-4 rounded-xl border border-slate-200 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{application.applicant_name}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      {application.profession} · {application.applicant_age} ani · Chestionar {application.quiz_score}/10
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Cont {member?.account_category === 'company' ? 'firmă' : 'persoană fizică'} · {member?.full_name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <a className="text-sm font-semibold text-brand-700 hover:underline" href={`tel:${application.applicant_phone}`}>
                        {application.applicant_phone}
                      </a>
                      <a
                        href={`sms:${application.applicant_phone}?body=${encodeURIComponent(`Buna ziua, ${application.applicant_name}! Cererea dvs. Blue Card a fost aprobata de administrator. Plata este acum deblocata pe site.`)}`}
                        className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                        title="Trimite SMS"
                      >
                        SMS
                      </a>
                      <a
                        href={`https://wa.me/${application.applicant_phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Buna ziua, ${application.applicant_name}! Cererea dvs. Blue Card a fost aprobata de administrator. Plata este acum deblocata pe site.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        title="WhatsApp"
                      >
                        WhatsApp
                      </a>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Trimis: {new Date(application.submitted_at).toLocaleString('ro-RO')}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    application.review_status === 'approved' ? 'bg-emerald-50 text-emerald-800'
                      : application.review_status === 'rejected' ? 'bg-amber-50 text-amber-800'
                        : 'bg-sky-50 text-sky-800'
                  }`}>
                    {application.review_status === 'approved' ? 'Aprobat'
                      : application.review_status === 'rejected' ? 'Necesită completări'
                        : 'În așteptare'}
                  </span>
                </div>

                <details className="rounded-lg bg-slate-50 p-3">
                  <summary className="cursor-pointer text-sm font-semibold text-slate-800">
                    Răspunsurile chestionarului · {application.quiz_score}/10
                  </summary>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
                    {getBlueCardQuestions(application.profession)?.map((question, index) => (
                      <li key={question.id}>
                        {question.text} <span className="font-semibold">Răspuns: {application.quiz_answers[index] ? 'Da' : 'Nu'}</span>
                      </li>
                    ))}
                  </ol>
                </details>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      Referințe {application.has_diploma ? '(minimum 2)' : '(minimum 4, fără diplomă)'}
                    </p>
                    <ul className="mt-2 space-y-2">
                      {application.references_data.map((reference, index) => (
                        <li key={`${reference.phone}-${index}`} className="rounded-lg bg-slate-50 p-3 text-sm">
                          <p className="font-semibold text-slate-800">{reference.name} · {reference.relationship}</p>
                          <a href={`tel:${reference.phone}`} className="text-brand-700">{reference.phone}</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Documente și lucrări</p>
                    {application.diploma_storage_path ? (
                      <button type="button" onClick={() => void openPrivateFile(application.diploma_storage_path!)} className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-brand-700">
                        <ExternalLink className="h-4 w-4" /> Deschide diploma
                      </button>
                    ) : (
                      <p className="mt-2 text-sm text-amber-800">Fără diplomă · referințele suplimentare sunt necesare.</p>
                    )}
                    <ul className="mt-3 space-y-3">
                      {application.work_samples.map((work, index) => (
                        <li key={`${work.address}-${index}`} className="rounded-lg bg-slate-50 p-3 text-sm">
                          <p className="font-semibold text-slate-800">Lucrare {index + 1} · {work.address}</p>
                          <div className="mt-2 flex gap-3">
                            {work.photos.map((path, photoIndex) => (
                              <button key={path} type="button" onClick={() => void openPrivateFile(path)} className="text-xs font-semibold text-brand-700 underline">
                                Fotografie {photoIndex + 1}
                              </button>
                            ))}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {application.review_status !== 'approved' && (
                  <div className="space-y-3 border-t border-slate-100 pt-4">
                    <label className="block text-xs font-semibold text-slate-700">
                      Notă pentru solicitant (vizibilă în cont)
                      <textarea
                        rows={2}
                        value={notes[application.user_id] ?? ''}
                        onChange={(event) => setNotes((current) => ({ ...current, [application.user_id]: event.target.value }))}
                        className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
                      />
                    </label>
                    <label className="flex items-start gap-2 text-sm leading-relaxed text-slate-700">
                      <input
                        type="checkbox"
                        checked={verifiedReferences[application.user_id] ?? false}
                        onChange={(event) => setVerifiedReferences((current) => ({
                          ...current,
                          [application.user_id]: event.target.checked,
                        }))}
                        className="mt-1 h-4 w-4 accent-brand-700"
                      />
                      Am verificat diploma (dacă există), cele trei lucrări și am contactat telefonic cel puțin două referințe.
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => void review(application, 'approved')} disabled={pending || !verifiedReferences[application.user_id]} className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
                        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Aprobă și deblochează plata
                      </button>
                      <button type="button" onClick={() => void review(application, 'rejected')} disabled={pending} className="inline-flex items-center gap-2 rounded-full border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-60">
                        <XCircle className="h-4 w-4" /> Solicită completări
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-8 border-t border-slate-200 pt-6">
        <h3 className="flex items-center gap-2 font-bold text-slate-900">
          <PackageCheck className="h-5 w-5 text-brand-700" /> Comenzi de card fizic
        </h3>
        {orders.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Nu există comenzi fizice plătite.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
            {orders.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="text-sm">
                  <p className="font-semibold text-slate-900">{members[order.user_id]?.full_name ?? 'Membru'} · {order.order_type === 'initial' ? 'Card inițial' : 'Înlocuire'}</p>
                  <p className="mt-1 text-slate-600">{order.delivery_address}</p>
                  {members[order.user_id]?.slug && (
                    <a href={`/bluecard/${members[order.user_id].slug}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-semibold text-brand-700 hover:underline">
                      Deschide profilul și cardul pentru print
                    </a>
                  )}
                  {order.lost_card_declared && <p className="mt-1 text-xs text-amber-800">Pierderea cardului a fost declarată.</p>}
                </div>
                {order.status === 'paid' ? (
                  <button type="button" onClick={() => void markFulfilled(order)} disabled={pendingId === order.id} className="inline-flex items-center gap-2 rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60">
                    {pendingId === order.id && <Loader2 className="h-4 w-4 animate-spin" />} Marchează expediat
                  </button>
                ) : <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Expediat</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
