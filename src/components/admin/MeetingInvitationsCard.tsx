import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Loader2,
  Mail,
  MessageSquare,
  Search,
  Send,
  Smartphone,
  User,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useTranslation } from 'react-i18next';

interface Recipient {
  user_id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  account_category: 'individual' | 'company';
  blue_card_active: boolean;
}

interface DeliveryResult {
  recipientId: string;
  email_status: string;
  sms_status: string;
  internal_status: string;
}

export default function MeetingInvitationsCard() {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [accountCategory, setAccountCategory] = useState('all');
  const [blueCard, setBlueCard] = useState('all');
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [channels, setChannels] = useState<Set<'email' | 'sms' | 'internal'>>(new Set(['internal']));
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ count: number; results: DeliveryResult[] } | null>(null);

  const loadRecipients = useCallback(async () => {
    setLoading(true);
    setError('');
    const { data, error: loadError } = await supabase.rpc('admin_search_meeting_invite_users', {
      p_name: name.trim(),
      p_account_category: accountCategory,
      p_blue_card: blueCard,
      p_limit: 200,
    });
    if (loadError) {
      setError(loadError.message || 'Destinatarii nu au putut fi încărcați.');
      setRecipients([]);
    } else {
      setRecipients((data ?? []) as Recipient[]);
    }
    setLoading(false);
  }, [accountCategory, blueCard, name]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadRecipients(), 250);
    return () => window.clearTimeout(timer);
  }, [loadRecipients]);

  const allVisibleSelected = useMemo(
    () => recipients.length > 0 && recipients.every((recipient) => selected.has(recipient.user_id)),
    [recipients, selected],
  );

  const toggleSelected = (userId: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelected((current) => {
      const next = new Set(current);
      if (allVisibleSelected) {
        for (const recipient of recipients) next.delete(recipient.user_id);
      } else {
        for (const recipient of recipients) next.add(recipient.user_id);
      }
      return next;
    });
  };

  const toggleChannel = (channel: 'email' | 'sms' | 'internal') => {
    setChannels((current) => {
      const next = new Set(current);
      if (next.has(channel)) next.delete(channel);
      else next.add(channel);
      return next;
    });
  };

  const send = async () => {
    setError('');
    setResult(null);
    if (!selected.size) {
      setError('Selectează cel puțin un destinatar.');
      return;
    }
    if (!channels.size) {
      setError('Selectează cel puțin un canal de trimitere.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Mesajul trebuie să aibă minimum 10 caractere.');
      return;
    }

    setSending(true);
    const { data, error: sendError } = await supabase.functions.invoke('send-meeting-invitations', {
      body: {
        recipientIds: [...selected],
        channels: [...channels],
        message: message.trim(),
      },
    });
    setSending(false);

    if (sendError || !data?.ok) {
      setError(data?.error || sendError?.message || 'Invitațiile nu au putut fi trimise.');
      return;
    }
    setResult({ count: data.recipientCount, results: data.results ?? [] });
  };

  return (
    <section className="space-y-5 rounded-lg bg-fb-card p-4 shadow-sm sm:p-6">
      <div>
        <p className="text-[13px] font-semibold text-fb-blue">COMUNICARE ADMINISTRATOR</p>
        <h2 className="mt-1 text-xl font-bold text-fb-text-main">Invitații la întâlniri fizice</h2>
        <p className="mt-1 text-[15px] text-fb-text-sec">
          Filtrează destinații, selectează canalele și urmărește rezultatul fiecărui mesaj.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <label className="block text-sm font-semibold text-slate-800">
          Nume
          <div className="relative mt-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Caută după nume"
              className="w-full rounded-full bg-fb-bg py-2 pl-10 pr-4 text-[15px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-fb-blue"
            />
          </div>
        </label>
        <label className="block text-sm font-semibold text-slate-800">
          Tip cont
          <select
            value={accountCategory}
            onChange={(event) => setAccountCategory(event.target.value)}
            className="mt-2 w-full rounded-full bg-fb-bg px-4 py-2 text-[15px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-fb-blue"
          >
            <option value="all">Toate tipurile</option>
            <option value="individual">Persoană fizică</option>
            <option value="company">Firmă</option>
          </select>
        </label>
        <label className="block text-sm font-semibold text-slate-800">
          Blue Card
          <select
            value={blueCard}
            onChange={(event) => setBlueCard(event.target.value)}
            className="mt-2 w-full rounded-full bg-fb-bg px-4 py-2 text-[15px] focus:bg-white focus:outline-none focus:ring-2 focus:ring-fb-blue"
          >
            <option value="all">Toate conturile</option>
            <option value="yes">Cu Blue Card</option>
            <option value="no">Fără Blue Card</option>
          </select>
        </label>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={selectAllVisible}
              className="h-4 w-4 rounded border-slate-300 text-fb-blue"
            />
            Selectează toți din rezultatele filtrate
          </label>
          <span className="text-sm text-fb-text-sec">{selected.size} selectați</span>
        </div>
        <div className="max-h-80 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin" /> Se caută utilizatorii...
            </div>
          ) : recipients.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">Nu există utilizatori pentru aceste filtre.</p>
          ) : (
            <table className="w-full text-left text-[15px]">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                  <th className="p-3"><span className="sr-only">Selectează</span></th>
                  <th className="p-3">Utilizator</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Telefon</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recipients.map((recipient) => (
                  <tr key={recipient.user_id} className={selected.has(recipient.user_id) ? 'bg-blue-50/60' : ''}>
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selected.has(recipient.user_id)}
                        onChange={() => toggleSelected(recipient.user_id)}
                        className="h-4 w-4 rounded border-slate-300 text-fb-blue"
                        aria-label={`Selectează ${recipient.full_name}`}
                      />
                    </td>
                    <td className="p-3">
                      <p className="font-semibold text-fb-text-main">{recipient.full_name}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                          {recipient.account_category === 'company' ? <Building2 className="h-3 w-3" /> : <User className="h-3 w-3" />}
                          {recipient.account_category === 'company' ? 'Firmă' : 'Persoană fizică'}
                        </span>
                        {recipient.blue_card_active && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                            <CheckCircle2 className="h-3 w-3" /> Blue Card
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3 text-slate-600">{recipient.email || '—'}</td>
                    <td className="p-3 text-slate-600">{recipient.phone || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto]">
        <label className="block text-sm font-semibold text-slate-800">
          Mesajul invitației
          <textarea
            rows={6}
            maxLength={2000}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Bună ziua! Vă invităm la întâlnirea fizică Blue Card..."
            className="mt-2 w-full rounded-lg border border-slate-200 bg-fb-bg px-4 py-3 text-[15px] text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fb-blue"
          />
          <span className="mt-1 block text-right text-xs text-slate-400">{message.length}/2000</span>
        </label>
        <fieldset className="min-w-52 rounded-lg bg-fb-bg p-4">
          <legend className="px-1 text-sm font-bold text-slate-800">Canale de trimitere</legend>
          {([
            ['email', Mail, 'Trimite Email'],
            ['sms', Smartphone, 'Trimite SMS'],
            ['internal', MessageSquare, 'Trimite în caseta de mesaje'],
          ] as const).map(([channel, Icon, label]) => (
            <label key={channel} className="mt-3 flex cursor-pointer items-center gap-3 rounded-md bg-white p-3 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={channels.has(channel)}
                onChange={() => toggleChannel(channel)}
                className="h-4 w-4 rounded border-slate-300 text-fb-blue"
              />
              <Icon className="h-4 w-4" />
              {label}
            </label>
          ))}
        </fieldset>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}
      {result && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <p className="flex items-center gap-2 font-bold">
            <Check className="h-4 w-4" /> Campania a fost procesată pentru {result.count} destinatari.
          </p>
          <p className="mt-1">
            Trimise: {result.results.filter((item) => item.email_status === 'sent').length} email ·{' '}
            {result.results.filter((item) => item.sms_status === 'sent').length} SMS ·{' '}
            {result.results.filter((item) => item.internal_status === 'sent').length} interne.
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={() => void send()}
        disabled={sending || selected.size === 0 || channels.size === 0 || message.trim().length < 10}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1877F2] px-6 py-2 text-[15px] font-bold text-white shadow-sm transition duration-200 hover:bg-[#166FE5] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
        {sending ? 'Se trimit invitațiile...' : t('actions.sendInvitation')}
      </button>
    </section>
  );
}
