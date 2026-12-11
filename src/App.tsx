import { QueryClientProvider } from "@tanstack/react-query";
import { BootGate } from "@/app/boot-gate";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toast";
import { queryClient } from "@/lib/query/client";

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="system" storageKey="nida-theme">
        <BootGate />
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
