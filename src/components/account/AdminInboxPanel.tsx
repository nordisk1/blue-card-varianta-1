import { useEffect, useState } from 'react';
import { Inbox, Loader2, MailCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface InboxMessage {
  id: string;
  title: string;
  message: string;
  read_at: string | null;
  created_at: string;
}

export default function AdminInboxPanel({ userId }: { userId: string }) {
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from('admin_inbox_messages')
      .select('id, title, message, read_at, created_at')
      .eq('recipient_id', userId)
      .order('created_at', { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (!cancelled) {
          setMessages((data ?? []) as InboxMessage[]);
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [userId]);

  const markRead = async (id: string) => {
    const { error } = await supabase
      .from('admin_inbox_messages')
      .update({ read_at: new Date().toISOString() })
      .eq('id', id)
      .eq('recipient_id', userId);
    if (!error) setMessages((current) => current.map((item) =>
      item.id === id ? { ...item, read_at: item.read_at ?? new Date().toISOString() } : item,
    ));
  };

  if (loading) {
    return <div className="flex justify-center rounded-lg bg-white p-5 shadow-sm"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  }
  if (messages.length === 0) return null;

  return (
    <section className="rounded-lg bg-white p-4 shadow-sm sm:p-5">
      <h2 className="flex items-center gap-2 text-[17px] font-semibold text-fb-text-main">
        <Inbox className="h-5 w-5 text-fb-blue" /> Mesaje primite
      </h2>
      <div className="mt-3 space-y-3">
        {messages.map((item) => (
          <article key={item.id} className={`rounded-lg p-4 ${item.read_at ? 'bg-slate-50' : 'bg-blue-50'}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-900">{item.title}</h3>
                <time className="text-xs text-slate-500">
                  {new Date(item.created_at).toLocaleString('ro-RO')}
                </time>
              </div>
              {!item.read_at && (
                <button
                  type="button"
                  onClick={() => void markRead(item.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-fb-blue"
                >
                  <MailCheck className="h-4 w-4" /> Marchează citit
                </button>
              )}
            </div>
            <p className="mt-3 whitespace-pre-line text-[15px] leading-normal text-slate-700">{item.message}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
