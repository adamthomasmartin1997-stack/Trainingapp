import { ComingSoon, ScreenHeader } from "@/components/screen";
import { getCurrentUser } from "@/lib/supabase/server";
import { SignOutButton } from "./sign-out-button";

export default async function TodayPage() {
  const user = await getCurrentUser();
  const now = new Date();
  const day = now.toLocaleDateString("en-GB", { weekday: "long", timeZone: "Europe/London" });
  const month = now.toLocaleDateString("en-GB", { month: "long", timeZone: "Europe/London" });

  return (
    <div className="flex flex-col gap-4">
      <ScreenHeader label={month} title={day} aside={<SignOutButton />} />
      <section className="overflow-hidden rounded-[10px] bg-navy text-white">
        <div className="stripe h-2" />
        <div className="p-4">
          <div className="label !text-peach">Next session</div>
          <div className="display mt-1 text-4xl uppercase">Set up your split</div>
          <p className="mt-1 text-sm text-white/70">
            Your Lower / Upper / Full split and logging arrive in the next build step.
          </p>
        </div>
      </section>
      <ComingSoon step="Signed in">You&apos;re signed in as {user?.email}.</ComingSoon>
    </div>
  );
}
