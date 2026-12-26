import { TabBar } from "@/components/tab-bar";
import { Providers } from "./providers";

// Everything is stored on this device, so there's no sign-in.
export default function AppLayout({ children }: LayoutProps<"/">) {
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
