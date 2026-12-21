import { ScreenHeader } from "@/components/screen";
import { PlansView } from "./plans-view";

export const metadata = { title: "Plans · Training Log" };

export default function PlansPage() {
  return (
    <div className="flex flex-col gap-4">
      <ScreenHeader label="Training Log" title="Plans" />
      <PlansView />
    </div>
  );
}
