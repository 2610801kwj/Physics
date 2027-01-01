import { Suspense } from "react";
import Records from "@/components/Records";

export default function Page() {
  return (
    <Suspense>
      <div className="space-y-10">
        <Records name="research" />
        <Records name="projects" filterField="status" />
      </div>
    </Suspense>
  );
}
