import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Filter,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { accountPlans, type AccountType } from '@/data/accountPlans';
import { downloadCsv } from '@/lib/csv';
import type { BlueCardRequest } from '@/types/admin';
import { counties } from '@/data/counties';

type LoadStatus = 'loading' | 'ready' | 'error';
type FilterTab = 'all' | 'member' | 'unionist' | 'company' | 'simple' | 'pending';

const dateFormatter = new Intl.DateTimeFormat('ro-RO', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Bucharest',
});

function getPlanDetails(type: AccountType) {
  const plan = accountPlans.find((p) => p.id === type);
  if (!plan) {
    return { name: type, price: '', badgeColor: 'bg-slate-100 text-slate-800 border-slate-200' };
  }
  if (type === 'unionist') {
    return {
      name: 'Membru Sindicat Virtual',
      price: '150 lei/lună',
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    };
  }
  if (type === 'member') {
    return {
      name: 'Membru Blue Card',
      price: '100 lei/lună',
      badgeColor: 'bg-brand-50 text-brand-700 border-brand-200',
    };
  }
  if (type === 'company') {
    return {
      name: 'Cont Firmă',
      price: '5 lei/lună',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    };
  }
  return {
    name: 'Cont Gratuit',
    price: '0 lei',
    badgeColor: 'bg-slate-100 text-slate-700 border-slate-200',
  };
}

function normalizePhone(rawPhone: string): string {
  const digits = rawPhone.replace(/[^0-9+]/g, '');
  if (digits.startsWith('0')) return `+4${digits}`;
  if (digits.startsWith('40')) return `+${digits}`;
  return digits;
}

function exportCsv(requests: BlueCardRequest[]) {
  const date = new Date().toISOString().slice(0, 10);
  downloadCsv(
    `cereri-blue-card-sindicat-${date}.csv`,
    ['Data', 'Nume', 'Email', 'Telefon', 'Județ', 'Plan', 'Preț', 'Stare', 'Plată deblocată'],
    requests.map((request) => {
      const details = getPlanDetails(request.account_type);
      return [
        dateFormatter.format(new Date(request.created_at)),
        request.full_name,
        request.email,
        request.phone,
        request.county,
        details.name,
        details.price,
        request.status === 'approved' ? 'Aprobat' : request.status === 'rejected' ? 'Respins' : 'În așteptare',
        request.payment_unlocked ? 'Da' : 'Nu',
      ];
    }),
  );
}

interface NotificationModalData {
  request: BlueCardRequest;
  smsMessage: string;
  smsUri: string;
  whatsappUrl: string;
  paymentLink: string;
  emailSent: boolean;
  emailError: string | null;
}

export default function RequestsTable() {
  const [requests, setRequests] = useState<BlueCardRequest[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCounty, setSelectedCounty] = useState('');
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);
  const [notificationModal, setNotificationModal] = useState<NotificationModalData | null>(null);
  const [statusNotice, setStatusNotice] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const load = useCallback(async () => {
    setStatus('loading');
    setStatusNotice(null);
    try {
      const { data, error } = await supabase
        .from('blue_card_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Failed to load blue_card_requests', error);
        setStatus('error');
        return;
      }

      setRequests((data ?? []) as BlueCardRequest[]);
      setStatus('ready');
    } catch (err) {
      console.error('Error loading requests:', err);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Statistics counters
  const stats = useMemo(() => {
    const total = requests.length;
    const member100 = requests.filter((r) => r.account_type === 'member').length;
    const unionist150 = requests.filter((r) => r.account_type === 'unionist').length;
    const company5 = requests.filter((r) => r.account_type === 'company').length;
    const pending = requests.filter((r) => !r.status || r.status === 'pending').length;
    const approved = requests.filter((r) => r.status === 'approved' || r.payment_unlocked).length;
    const potentialMrr = member100 * 100 + unionist150 * 150 + company5 * 5;

    return { total, member100, unionist150, company5, pending, approved, potentialMrr };
  }, [requests]);

  // Filtered requests list
  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      // Tab filter
      if (activeTab === 'member' && req.account_type !== 'member') return false;
      if (activeTab === 'unionist' && req.account_type !== 'unionist') return false;
      if (activeTab === 'company' && req.account_type !== 'company') return false;
      if (activeTab === 'simple' && req.account_type !== 'simple') return false;
      if (activeTab === 'pending' && (req.status === 'approved' || req.payment_unlocked)) return false;

      // County filter
      if (selectedCounty && req.county !== selectedCounty) return false;

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const matchesName = req.full_name?.toLowerCase().includes(query);
        const matchesEmail = req.email?.toLowerCase().includes(query);
        const matchesPhone = req.phone?.toLowerCase().includes(query);
        const matchesCounty = req.county?.toLowerCase().includes(query);
        if (!matchesName && !matchesEmail && !matchesPhone && !matchesCounty) return false;
      }

      return true;
    });
  }, [requests, activeTab, selectedCounty, searchQuery]);

  // Handle Approve and Unlock Payment
  const handleApprove = async (request: BlueCardRequest) => {
    setActionInProgressId(request.id);
    setStatusNotice(null);

    const planDetails = getPlanDetails(request.account_type);
    const siteUrl = window.location.origin;
    const planParam = request.account_type === 'unionist' ? 'unionist' : 'member';
    const paymentLink = `${siteUrl}/solicita?plan=${planParam}`;
    const cleanPhone = normalizePhone(request.phone);

    const smsMessage = `Buna ziua, ${request.full_name}! Cererea dvs. ${planDetails.name} (${planDetails.price}) a fost aprobata de administrator. Plata este acum deblocata: ${paymentLink}`;
    const smsUri = `sms:${cleanPhone}?body=${encodeURIComponent(smsMessage)}`;
    const whatsappUrl = `https://wa.me/${cleanPhone.replace('+', '')}?text=${encodeURIComponent(smsMessage)}`;

    try {
      // 1. Invoke Edge function approve-blue-card-request
      const { data: edgeData, error: edgeError } = await supabase.functions.invoke('approve-blue-card-request', {
        body: {
          requestId: request.id,
          applicantName: request.full_name,
          applicantEmail: request.email,
          applicantPhone: request.phone,
          accountType: request.account_type,
          action: 'approve',
          notes: 'Aprobat prin panoul de administrare',
        },
      });

      let emailSent = false;
      let emailError: string | null = null;

      if (!edgeError && edgeData) {
        emailSent = Boolean(edgeData.emailSent);
        emailError = edgeData.emailError ?? null;
      } else {
        // Fallback: update status in table directly if edge function isn't yet deployed
        console.warn('Edge function returned error, fallback to direct DB update', edgeError);
        const { error: updateError } = await supabase
          .from('blue_card_requests')
          .update({
            status: 'approved',
            payment_unlocked: true,
            reviewed_at: new Date().toISOString(),
          })
          .eq('id', request.id);

        if (updateError) {
          console.warn('Direct update failed:', updateError.message);
        }
      }

      // Update local state immediately
      setRequests((prev) =>
        prev.map((r) => (r.id === request.id ? { ...r, status: 'approved', payment_unlocked: true } : r)),
      );

      setStatusNotice({
        type: 'success',
        message: `Cererea lui ${request.full_name} a fost aprobată! Plata a fost deblocată cu succes.${
          emailSent ? ' Emailul de notificare a fost expediat.' : ''
        }`,
      });

      // Show notification modal with SMS and WhatsApp ready to send
      setNotificationModal({
        request,
        smsMessage,
        smsUri,
        whatsappUrl,
        paymentLink,
        emailSent,
        emailError,
      });
    } catch (err) {
      console.error('Approval failed:', err);
      setStatusNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'A apărut o problemă la aprobarea cererii.',
      });
    } finally {
      setActionInProgressId(null);
    }
  };

  // Handle Reject
  const handleReject = async (request: BlueCardRequest) => {
    if (!window.confirm(`Sigur dorești să marchezi cererea lui ${request.full_name} ca respinsă?`)) return;

    setActionInProgressId(request.id);
    try {
      await supabase.functions.invoke('approve-blue-card-request', {
        body: {
          requestId: request.id,
          applicantName: request.full_name,
          applicantEmail: request.email,
          applicantPhone: request.phone,
          accountType: request.account_type,
          action: 'reject',
        },
      });

      setRequests((prev) =>
        prev.map((r) => (r.id === request.id ? { ...r, status: 'rejected', payment_unlocked: false } : r)),
      );
      setStatusNotice({ type: 'success', message: `Cererea lui ${request.full_name} a fost marcată ca respinsă.` });
    } catch (err) {
      console.error('Reject failed:', err);
    } finally {
      setActionInProgressId(null);
    }
  };

  return (
    <section className="space-y-6">
      {/* Top Notification Banner */}
      {statusNotice && (
        <div
          className={`flex items-center justify-between rounded-2xl border p-4 text-sm font-medium ${
            statusNotice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusNotice.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-600" />
            )}
            <span>{statusNotice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="rounded-lg p-1 text-slate-400 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Cards Overview for Requests */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Cereri</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Filter className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{stats.total}</p>
          <p className="mt-1 text-xs text-slate-500">
            <span className="font-semibold text-amber-600">{stats.pending} în așteptare</span> ·{' '}
            <span className="font-semibold text-emerald-600">{stats.approved} aprobate</span>
          </p>
        </div>

        <div className="rounded-2xl border border-brand-200 bg-brand-50/50 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-800">Cereri Blue Card</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-brand-900">{stats.member100}</p>
          <p className="mt-1 text-xs font-semibold text-brand-700">Plan 100 lei/lună · Potențial: {stats.member100 * 100} lei</p>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-800">Sindicat Virtual</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-indigo-900">{stats.unionist150}</p>
          <p className="mt-1 text-xs font-semibold text-indigo-700">Plan 150 lei/lună · Potențial: {stats.unionist150 * 150} lei</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">Venit Lunar Potențial</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-900">{stats.potentialMrr.toLocaleString('ro-RO')} lei</p>
          <p className="mt-1 text-xs text-emerald-700">Estimare pe baza cererilor înregistrate</p>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Header with Title and Actions */}
        <div className="border-b border-slate-200 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Control Cereri & Deblocare Plată</h2>
              <p className="mt-1 text-sm text-slate-600">
                Aprobă cererile de Blue Card (100 lei) și Sindicat (150 lei). La aprobare, solicitantului i se deblochează
                automat linkul de plată și i se trimite notificare prin Email și SMS.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void load()}
                disabled={status === 'loading'}
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-brand-700 hover:text-brand-700 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${status === 'loading' ? 'animate-spin' : ''}`} />
                Reîncarcă
              </button>
              <button
                type="button"
                onClick={() => exportCsv(requests)}
                disabled={status !== 'ready' || requests.length === 0}
                className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                Exportă CSV
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-slate-100 pb-4">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'all'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Toate cererile ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('member')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'member'
                  ? 'bg-brand-700 text-white shadow-sm'
                  : 'border border-brand-200 bg-brand-50 text-brand-800 hover:bg-brand-100'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Blue Card · 100 lei ({stats.member100})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('unionist')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'unionist'
                  ? 'bg-indigo-700 text-white shadow-sm'
                  : 'border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Sindicat Virtual · 150 lei ({stats.unionist150})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pending')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'pending'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              În așteptare ({stats.pending})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('company')}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'company'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              Firme · 5 lei ({stats.company5})
            </button>
          </div>

          {/* Search & County Filter */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Caută după nume, telefon, email sau județ..."
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
              />
            </div>
            <div className="w-full sm:w-56">
              <select
                value={selectedCounty}
                onChange={(e) => setSelectedCounty(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 px-3 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-brand-700/15"
              >
                <option value="">Toate județele</option>
                {counties.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Loading and Error states */}
        {status === 'loading' && (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
            Se încarcă cererile...
          </div>
        )}

        {status === 'error' && (
          <div className="flex items-start gap-3 p-6 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>Cererile nu au putut fi încărcate. Apasă „Reîncarcă” pentru a încerca din nou.</span>
          </div>
        )}

        {status === 'ready' && filteredRequests.length === 0 && (
          <div className="py-16 text-center text-sm text-slate-500">
            Nu a fost găsită nicio cerere conform filtrelor selectate.
          </div>
        )}

        {/* Request Cards / Table List */}
        {status === 'ready' && filteredRequests.length > 0 && (
          <div className="divide-y divide-slate-100">
            {filteredRequests.map((req) => {
              const details = getPlanDetails(req.account_type);
              const isApproved = req.status === 'approved' || req.payment_unlocked;
              const isPending = !isApproved && req.status !== 'rejected';
              const isLoading = actionInProgressId === req.id;
              const phoneClean = normalizePhone(req.phone);
              const planParam = req.account_type === 'unionist' ? 'unionist' : 'member';
              const paymentLink = `${window.location.origin}/solicita?plan=${planParam}`;
              const smsMessage = `Buna ziua, ${req.full_name}! Cererea dvs. ${details.name} (${details.price}) a fost aprobata de administrator. Plata este deblocata: ${paymentLink}`;
              const smsUri = `sms:${phoneClean}?body=${encodeURIComponent(smsMessage)}`;
              const whatsappUrl = `https://wa.me/${phoneClean.replace('+', '')}?text=${encodeURIComponent(smsMessage)}`;

              return (
                <div
                  key={req.id}
                  className={`p-5 transition hover:bg-slate-50/80 ${
                    isApproved ? 'bg-emerald-50/20' : ''
                  }`}
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    {/* Left: Applicant details */}
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 sm:text-base">{req.full_name}</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${details.badgeColor}`}
                        >
                          {details.name} · {details.price}
                        </span>
                        {isApproved ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                            <CheckCircle2 className="h-3 w-3" /> Plată deblocată
                          </span>
                        ) : req.status === 'rejected' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                            <XCircle className="h-3 w-3" /> Respins
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                            <Clock className="h-3 w-3" /> În așteptare
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span className="flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          <a href={`mailto:${req.email}`} className="text-brand-700 hover:underline">
                            {req.email}
                          </a>
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          <a href={`tel:${phoneClean}`} className="text-slate-800 hover:underline">
                            {req.phone}
                          </a>
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                          Județ: {req.county}
                        </span>
                        <span className="text-slate-400">
                          Trimis la: {dateFormatter.format(new Date(req.created_at))}
                        </span>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Accept / Unlock Button */}
                      <button
                        type="button"
                        onClick={() => void handleApprove(req)}
                        disabled={isLoading}
                        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition shadow-sm ${
                          isApproved
                            ? 'border border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        } disabled:opacity-60`}
                      >
                        {isLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        {isApproved ? 'Trimite din nou notificare' : 'Acceptă cerere Blue Card'}
                      </button>

                      {/* Quick SMS Button */}
                      <a
                        href={smsUri}
                        title="Trimite SMS cu linkul de plată"
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-700 hover:text-brand-700"
                      >
                        <MessageSquare className="h-3.5 w-3.5 text-brand-700" />
                        SMS
                      </a>

                      {/* Quick WhatsApp Button */}
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="Deschide WhatsApp cu linkul de plată"
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                        WhatsApp
                      </a>

                      {/* Reject Button (if pending) */}
                      {isPending && (
                        <button
                          type="button"
                          onClick={() => void handleReject(req)}
                          disabled={isLoading}
                          className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Respinge
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Notification Success Modal */}
      {notificationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setNotificationModal(null)}
              className="absolute right-5 top-5 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>

            <h3 className="mt-4 text-xl font-bold text-slate-900">Cerere Aprobată & Plată Deblocată!</h3>
            <p className="mt-1 text-sm text-slate-600">
              Solicitantul <strong>{notificationModal.request.full_name}</strong> are acum plata activată pe site.
            </p>

            {/* Email Status */}
            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-brand-700" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Notificare Email</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {notificationModal.emailSent ? (
                  <span className="font-semibold text-emerald-700">
                    Emailul a fost expediat către {notificationModal.request.email}.
                  </span>
                ) : (
                  <span>
                    Email pregătit pentru {notificationModal.request.email}. (Verifică cheia Resend în mediul Supabase dacă
                    nu a sosit).
                  </span>
                )}
              </p>
            </div>

            {/* SMS / WhatsApp Direct Send */}
            <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-indigo-700" />
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                  Notificare Telefon (SMS & WhatsApp)
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-700">
                Număr destinatar: <strong>{notificationModal.request.phone}</strong>
              </p>
              <div className="mt-2 rounded-xl bg-white p-3 text-xs text-slate-700 border border-indigo-100">
                {notificationModal.smsMessage}
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <a
                  href={notificationModal.smsUri}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-brand-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-800"
                >
                  <MessageSquare className="h-4 w-4" />
                  Trimite SMS acum
                </a>
                <a
                  href={notificationModal.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  Trimite pe WhatsApp
                </a>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setNotificationModal(null)}
                className="rounded-full bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Gata / Închide
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
