import { ComingSoon, ScreenHeader } from "@/components/screen";

export const metadata = { title: "Plans · Training Log" };

export default function PlansPage() {
  return (
    <div className="flex flex-col gap-4">
      <ScreenHeader label="Training Log" title="Plans" />
      <ComingSoon step="Step 2">Your split and blocks, ready to edit and repeat.</ComingSoon>
    </div>
  );
}
