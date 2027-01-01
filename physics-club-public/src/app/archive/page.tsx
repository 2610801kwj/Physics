import { Suspense } from "react";
import Records from "@/components/Records";

export default function Page() {
  return <Suspense><Records name="archive" filterField="kind" /></Suspense>;
}
