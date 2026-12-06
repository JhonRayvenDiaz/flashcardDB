export default function StatCard({ label, value, icon: Icon, color = 'indigo' }) {
  const colors = {
    indigo: 'ui-bg-brand-pale ui-text-brand',
    sky: 'bg-sky-50 text-sky-600',
    amber: 'bg-amber-50 text-amber-600',
    green: 'bg-green-50 text-green-600',
  };
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={`rounded-xl p-3 ${colors[color]}`}>
        <Icon size={24} />
      </div>
      <div>
        <p className="text-sm ui-text-muted">{label}</p>
        <p className="text-2xl font-bold ui-text-ink">{value}</p>
      </div>
    </div>
  );
}