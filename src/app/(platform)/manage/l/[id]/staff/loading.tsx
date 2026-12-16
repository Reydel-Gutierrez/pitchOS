import { OfficeSkeleton } from "@/components/OfficeSkeleton";

// Streams this office page in behind a placeholder, so moving between tabs is instant.
export default function Loading() {
  return <OfficeSkeleton />;
}
