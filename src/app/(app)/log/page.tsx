import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { LogFlow } from "./log-flow";

export const metadata = { title: "Log · Training Log" };

export default function LogPage() {
  return (
    <Suspense fallback={<Loading />}>
      <LogFlow />
    </Suspense>
  );
}
