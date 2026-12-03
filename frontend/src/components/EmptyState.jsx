import { Inbox } from 'lucide-react';

export default function EmptyState({ title, message, children }) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <div className="mb-3 rounded-full bg-indigo-50 p-3 text-indigo-500">
        <Inbox size={28} />
      </div>
      <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-slate-500">{message}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}