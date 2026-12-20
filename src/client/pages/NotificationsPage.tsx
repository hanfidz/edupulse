import { useEffect, useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';

interface Notification {
  id: string;
  title: string;
  message: string;
  is_read: number;
  created_at: string;
}

export function NotificationsPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<Notification[]>([]);

  const load = async () => {
    const res = await apiFetch<{ notifications: Notification[] }>('/api/notifications');
    setItems(res.notifications);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  return (
    <div className="animate-fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('notif.title')}</h1>
          <p className="page-subtitle">{t('notif.subtitle')}</p>
        </div>
        <button
          className="btn btn-secondary btn-sm"
          onClick={async () => {
            await apiFetch('/api/notifications/read-all', { method: 'POST' });
            load();
          }}
        >
          <Check size={15} /> {t('notif.markAllRead')}
        </button>
      </div>

      <div className="card">
        {items.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>{t('notif.noNotifs')}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {items.map((n) => (
              <div
                key={n.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.75rem',
                  borderRadius: 10,
                  backgroundColor: n.is_read ? 'var(--bg-surface)' : 'var(--sky-light)',
                  border: '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-heading)' }}>{n.title}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{n.message}</div>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {!n.is_read && (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={async () => {
                        await apiFetch(`/api/notifications/${n.id}/read`, { method: 'PATCH' });
                        load();
                      }}
                    >
                      <Check size={14} />
                    </button>
                  )}
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      await apiFetch(`/api/notifications/${n.id}`, { method: 'DELETE' });
                      load();
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
