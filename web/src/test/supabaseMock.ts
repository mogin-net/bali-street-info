import { vi } from "vitest";

/**
 * A stand-in for the Supabase client in `@/lib/supabase`.
 *
 * Use it in a test file with:
 *
 *   vi.mock("@/lib/supabase", async () => (await import("@/test/supabaseMock")).supabaseModule);
 *   import { supabaseMock } from "@/test/supabaseMock";
 */
export const supabaseMock = {
  rpc: vi.fn(),
  auth: {
    getSession: vi.fn(),
    getUser: vi.fn(),
    signOut: vi.fn(),
    signInAnonymously: vi.fn(),
  },
};

export const supabaseModule = { supabase: supabaseMock };

/** Makes `ensureAnonymousSession()` succeed with an already valid session. */
export function mockValidSession() {
  supabaseMock.auth.getSession.mockResolvedValue({
    data: { session: { access_token: "token" } },
    error: null,
  });
  supabaseMock.auth.getUser.mockResolvedValue({
    data: { user: { id: "user-1" } },
    error: null,
  });
}
