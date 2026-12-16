/** Placeholder shown while a league office page loads its data. */
export function OfficeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-4">
      <div className="h-10 w-2/3 max-w-md animate-pulse bg-mist" />
      <div className="h-40 animate-pulse bg-mist" />
      <div className="h-40 animate-pulse bg-mist" />
    </div>
  );
}
