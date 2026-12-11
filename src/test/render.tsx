import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render as testingLibraryRender } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { LanguageProvider } from "@/app/language-context";
import { ThemeProvider } from "@/components/theme-provider";
import type { Language } from "@/lib/i18n";

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
    },
  });
}

/** Render with a fresh QueryClient so cache state never leaks between tests. */
export function renderWithQuery(
  ui: ReactElement,
  client: QueryClient = createTestQueryClient(),
  language: Language = "en",
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <ThemeProvider defaultTheme="system" storageKey="nida-test-theme">
        <LanguageProvider language={language}>{children}</LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );

  return {
    client,
    ...testingLibraryRender(ui, { wrapper }),
  };
}
