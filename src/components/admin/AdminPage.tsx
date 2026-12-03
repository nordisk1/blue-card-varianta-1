import { useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { AlertCircle, Loader2, LogOut } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import AdminLogin from '@/components/admin/AdminLogin';
import AdminDashboard from '@/components/admin/Admin1Dashboard';
import NewPasswordForm from '@/components/admin/NewPasswordForm';
import BrandLogo from '@/components/layout/BrandLogo';
import type { AdminRole } from '@/types/admin';

type AccessStatus = 'checking' | 'granted' | 'denied' | 'error';

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [access, setAccess] = useState<AccessStatus>('checking');
  const [isAdmin, setIsAdmin] = useState(false);
  const [roles, setRoles] = useState<AdminRole[]>([]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setReady(true);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data?.session ?? null);
      setReady(true);
    }).catch(() => {
      setReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      setSession(next);
      setReady(true);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!ready || !session) return;

    let cancelled = false;
    setAccess('checking');
    const checkAccess = async () => {
      const { data: adminData, error: adminError } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (cancelled) return;
      if (adminError) {
        setAccess('error');
        return;
      }

      const hasSuperAdminAccess =
        Boolean(adminData) && session.user.email?.toLowerCase() === 'nordiskgrup@gmail.com';
      setIsAdmin(hasSuperAdminAccess);

      const { data: roleData, error: roleError } = await supabase
        .from('user_access_roles')
        .select('role_key, county')
        .eq('user_id', session.user.id);

      if (cancelled) return;
      if (roleError && !hasSuperAdminAccess) {
        setAccess('error');
        return;
      }

      const assignedRoles = (roleData ?? []) as AdminRole[];
      setRoles(assignedRoles);
      setAccess(hasSuperAdminAccess || assignedRoles.length > 0 ? 'granted' : 'denied');
    };

    void checkAccess().catch(() => {
      if (!cancelled) setAccess('error');
    });

    return () => {
      cancelled = true;
    };
  }, [ready, session]);

  const signOut = () => {
    void supabase.auth.signOut();
  };

  if (!ready) {
    return <Loading />;
  }

  if (!isSupabaseConfigured) {
    return (
      <Shell>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-150">
            <AlertCircle className="h-6 w-6 text-amber-700" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Conexiunea Supabase nu este configurată
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            Pentru autentificarea administratorilor și accesarea bazei de date, completează variabilele în fișierul <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs font-semibold text-amber-900 shadow-xs">.env</code>:
          </p>
          <div className="mt-4 rounded-xl border border-amber-200 bg-white p-3 text-left font-mono text-xs text-slate-800">
            <p className="text-slate-400"># .env</p>
            <p>VITE_SUPABASE_URL=https://&lt;id-proiect&gt;.supabase.co</p>
            <p>VITE_SUPABASE_PUBLISHABLE_KEY=&lt;cheia-publishable&gt;</p>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Poți prelua aceste chei din panoul Supabase la <strong>Project Settings → API</strong>.
          </p>
        </div>
      </Shell>
    );
  }

  if (recovery) {
    return (
      <Shell>
        <NewPasswordForm onDone={() => setRecovery(false)} />
      </Shell>
    );
  }

  if (!session) {
    return (
      <Shell>
        <AdminLogin />
      </Shell>
    );
  }

  if (access === 'checking') {
    return <Loading />;
  }

  if (access === 'granted') {
    return (
      <AdminDashboard
        email={session.user.email ?? ''}
        currentUserId={session.user.id}
        isAdmin={isAdmin}
        roles={roles}
        onSignOut={signOut}
      />
    );
  }

  return (
    <Shell>
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
          <AlertCircle className="h-6 w-6 text-red-600" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          {access === 'denied' ? 'Nu ai acces de administrator' : 'Nu am putut verifica accesul'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {access === 'denied'
            ? 'Contul cu care ești conectat nu are permisiunea de a vedea această pagină.'
            : 'A apărut o problemă la verificare. Încearcă din nou în câteva momente.'}
        </p>
        <button
          type="button"
          onClick={signOut}
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-brand-700 hover:text-brand-700"
        >
          <LogOut className="h-4 w-4" />
          Deconectează-te
        </button>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center bg-slate-50 px-5 py-16 font-sans text-slate-900 antialiased">
      <div className="mb-10">
        <BrandLogo />
      </div>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <Loader2 className="h-8 w-8 animate-spin text-brand-700" />
    </div>
  );
}
