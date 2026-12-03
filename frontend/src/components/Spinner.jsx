export default function Spinner({ fullScreen = false }) {
  const spinner = (
    <div
      className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"
      role="status"
      aria-label="Loading"
    />
  );
  if (fullScreen) {
    return <div className="flex min-h-screen items-center justify-center">{spinner}</div>;
  }
  return <div className="flex justify-center py-16">{spinner}</div>;
}