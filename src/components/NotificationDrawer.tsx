import { Bell, CheckCheck, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { DeliveryNotification, Language } from '../types.ts';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  notifications: DeliveryNotification[];
  onMarkAllRead: () => void;
  onSelectOrder: (orderId: string) => void;
}

export function NotificationDrawer({
  open,
  onClose,
  lang,
  notifications,
  onMarkAllRead,
  onSelectOrder,
}: NotificationDrawerProps) {
  const t = TRANSLATIONS[lang];

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t.notifications.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAFAF8] h-full flex flex-col border-l border-[#E4E2DC]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E4E2DC] bg-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#166534]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#161816]">
              {t.notifications.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-lg border border-[#E4E2DC] inline-flex items-center justify-center text-[#5E635E] hover:text-[#161816] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-[#E4E2DC] bg-[#F2F1ED] flex justify-end">
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#166534] hover:underline cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.notifications.markAllRead}</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {notifications.length === 0 ? (
            <p className="text-sm text-[#5E635E] text-center py-12">{t.notifications.empty}</p>
          ) : (
            notifications.map((notif) => (
              <div
                key={notif.id}
                className={`p-4 rounded-xl border transition-colors ${
                  notif.read
                    ? 'border-[#E4E2DC] bg-white'
                    : 'border-[#166534]/30 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#5E635E] mb-1">
                  <span className="font-mono text-[#161816] font-medium">#{notif.orderId}</span>
                  <span className="font-mono tabular-nums">
                    {new Date(notif.createdAt).toLocaleTimeString(
                      lang === 'bn' ? 'bn-BD' : 'en-US',
                      { hour: '2-digit', minute: '2-digit' },
                    )}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#161816]">{notif.title[lang]}</h3>
                <p className="text-xs text-[#5E635E] leading-relaxed mt-1">
                  {notif.message[lang]}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectOrder(notif.orderId);
                  }}
                  className="mt-2.5 text-xs font-medium text-[#166534] hover:underline cursor-pointer"
                >
                  {t.notifications.viewOrder} →
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
