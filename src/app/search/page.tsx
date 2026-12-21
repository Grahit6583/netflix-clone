import { Suspense } from "react";
import SearchContent from "./SearchContent";

export default function SearchPage() {
  return (
    <Suspense fallback={<p>Loading search page...</p>}>
      <SearchContent />
    </Suspense>
  );
}