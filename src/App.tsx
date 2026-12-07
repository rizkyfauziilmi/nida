import { BootGate } from "@/app/boot-gate";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toast";

function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="nida-theme">
      <Toaster>
        <BootGate />
      </Toaster>
    </ThemeProvider>
  );
}

export default App;
