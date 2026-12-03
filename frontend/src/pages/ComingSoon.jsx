import EmptyState from '../components/EmptyState';

export default function ComingSoon({ title, phase }) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800 sm:text-3xl">{title}</h1>
      <div className="card">
        <EmptyState title="Coming soon" message={`This page will be built in ${phase}.`} />
      </div>
    </div>
  );
}