import { redirect } from "next/navigation";
import { TabBar } from "@/components/tab-bar";
import { getCurrentUser } from "@/lib/supabase/server";
import { Providers } from "./providers";

// Every screen in here needs a signed-in user. The proxy redirects early; this is
// the real check on the server.
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <Providers>
      <div className="mx-auto flex h-dvh max-w-[480px] flex-col bg-surface">
        <main className="flex-1 overflow-y-auto px-4 pb-6 pt-[max(20px,env(safe-area-inset-top))]">
          {children}
        </main>
        <TabBar />
      </div>
    </Providers>
  );
}
