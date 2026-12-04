import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, BookOpen, HelpCircle, ShoppingBag, UserPlus, Wrench, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/use-auth';
import {
  ACTIVITY_NOTIFICATIONS_EVENT,
  activityNotificationsEnabled,
  fetchPublicActivity,
  getLastSeenActivityTime,
  markActivitySeen,
  showSystemActivityNotification,
  updateActivityBadge,
  type PublicActivity,
} from '@/lib/activity-notifications';

const kindIcons = {
  member: UserPlus,
  question: HelpCircle,
  post: Wrench,
  listing: ShoppingBag,
  article: BookOpen,
};

const relativeTime = new Intl.RelativeTimeFormat('ro', { numeric: 'auto' });

function timeAgo(value: string) {
  const minutes = Math.round((Date.parse(value) - Date.now()) / 60000);
  if (Math.abs(minutes) < 60) return relativeTime.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relativeTime.format(hours, 'hour');
  return relativeTime.format(Math.round(hours / 24), 'day');
}

export default function ActivityBell() {
  const { user } = useAuth();
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<PublicActivity[]>([]);
  const [unread, setUnread] = useState(0);
  const notifiedIds = useRef(new Set<string>());

  const load = useCallback(async (announce = false) => {
    if (!activityNotificationsEnabled()) return;
    try {
      const activity = await fetchPublicActivity(user?.id ?? null);
      const lastSeen = getLastSeenActivityTime();
      const unseen = activity.filter(
        (item) => Date.parse(item.created_at) > lastSeen,
      );
      setItems(activity);
      setUnread(unseen.length);
      void updateActivityBadge(unseen.length);

      if (announce) {
        for (const item of unseen.slice(0, 3)) {
          if (!notifiedIds.current.has(item.id)) {
            notifiedIds.current.add(item.id);
            void showSystemActivityNotification(item);
          }
        }
      }
    } catch {
      // Keep the last visible activity list if polling temporarily fails.
    }
  }, [user?.id]);

  useEffect(() => {
    const syncEnabled = () => {
      const next = activityNotificationsEnabled();
      setEnabled(next);
      if (next) void load(true);
      else {
        setItems([]);
        setUnread(0);
        void updateActivityBadge(0);
      }
    };
    syncEnabled();
    window.addEventListener(ACTIVITY_NOTIFICATIONS_EVENT, syncEnabled);
    const interval = window.setInterval(() => void load(true), 60_000);
    return () => {
      window.removeEventListener(ACTIVITY_NOTIFICATIONS_EVENT, syncEnabled);
      window.clearInterval(interval);
    };
  }, [load]);

  const openPanel = () => {
    setOpen((current) => !current);
    void load(false);
  };

  const markRead = () => {
    markActivitySeen();
    setUnread(0);
    setOpen(false);
  };

  if (!enabled) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={openPanel}
        aria-label={`Notificări activitate${unread ? `, ${unread} necitite` : ''}`}
        aria-expanded={open}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 text-slate-700 transition hover:bg-slate-100"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-[82px] z-[80] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-[360px]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Activitate în comunitate</h2>
              <p className="text-[11px] text-slate-500">Verificare automată la fiecare minut</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Închide notificările" className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {items.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">Nicio activitate nouă în ultimele 7 zile.</p>
            ) : items.map((item) => {
              const Icon = kindIcons[item.kind];
              const isUnread = Date.parse(item.created_at) > getLastSeenActivityTime();
              return (
                <Link
                  key={item.id}
                  to={item.href}
                  onClick={markRead}
                  className={`flex gap-3 border-b border-slate-100 px-4 py-3 hover:bg-slate-50 ${isUnread ? 'bg-blue-50/60' : ''}`}
                >
                  <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${isUnread ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-slate-900">{item.title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">{item.message}</span>
                    <span className="mt-1 block text-[11px] text-slate-400">{timeAgo(item.created_at)}</span>
                  </span>
                </Link>
              );
            })}
          </div>
          {items.length > 0 && (
            <button type="button" onClick={markRead} className="w-full border-t border-slate-100 px-4 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-50">
              Marchează totul ca citit
            </button>
          )}
        </div>
      )}
    </div>
  );
}
