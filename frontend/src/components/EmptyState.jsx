import { Inbox } from 'lucide-react';

export default function EmptyState({ title, message, children }) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <div className="mb-3 rounded-full ui-bg-brand-pale p-3 ui-text-brand">
        <Inbox size={28} />
      </div>
      <h3 className="text-lg font-semibold ui-text-ink">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm ui-text-muted">{message}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}