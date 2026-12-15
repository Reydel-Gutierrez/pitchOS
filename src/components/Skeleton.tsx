export function PageSkeleton() {
  return (
    <div className="grid animate-pulse gap-3 md:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-32 bg-mist" />
      ))}
    </div>
  );
}
