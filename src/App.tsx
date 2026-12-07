import { BootGate } from "@/app/boot-gate";
import { ThemeProvider } from "@/components/theme-provider";

function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="nida-theme">
      <BootGate />
    </ThemeProvider>
  );
}

export default App;
