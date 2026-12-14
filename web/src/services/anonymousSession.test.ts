import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase", async () => (await import("@/test/supabaseMock")).supabaseModule);

import { supabaseMock } from "@/test/supabaseMock";
import { ensureAnonymousSession } from "./anonymousSession";

const { auth } = supabaseMock;

function withSession() {
  auth.getSession.mockResolvedValue({
    data: { session: { access_token: "token" } },
    error: null,
  });
}

describe("ensureAnonymousSession", () => {
  it("signs in anonymously when there is no session", async () => {
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    auth.signInAnonymously.mockResolvedValue({ error: null });

    await ensureAnonymousSession();

    expect(auth.getUser).not.toHaveBeenCalled();
    expect(auth.signOut).not.toHaveBeenCalled();
    expect(auth.signInAnonymously).toHaveBeenCalledOnce();
  });

  it("keeps a session whose user still exists", async () => {
    withSession();
    auth.getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });

    await ensureAnonymousSession();

    expect(auth.signOut).not.toHaveBeenCalled();
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
  });

  it.each([
    ["user_not_found code", { code: "user_not_found" }],
    ["401 status", { status: 401 }],
    ["404 status", { status: 404 }],
  ])("replaces a stale session (%s), e.g. after a database reset", async (_, userError) => {
    withSession();
    auth.getUser.mockResolvedValue({ data: { user: null }, error: userError });
    auth.signOut.mockResolvedValue({ error: null });
    auth.signInAnonymously.mockResolvedValue({ error: null });

    await ensureAnonymousSession();

    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(auth.signInAnonymously).toHaveBeenCalledOnce();
  });

  it("keeps the session and rethrows on a transient auth error", async () => {
    const networkError = { status: 500, message: "network down" };
    withSession();
    auth.getUser.mockResolvedValue({ data: { user: null }, error: networkError });

    await expect(ensureAnonymousSession()).rejects.toBe(networkError);
    expect(auth.signOut).not.toHaveBeenCalled();
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
  });

  it("throws when reading the session fails", async () => {
    const error = new Error("storage broken");
    auth.getSession.mockResolvedValue({ data: { session: null }, error });

    await expect(ensureAnonymousSession()).rejects.toBe(error);
  });

  it("throws when the anonymous sign-in fails", async () => {
    const error = new Error("anonymous sign-ins are disabled");
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    auth.signInAnonymously.mockResolvedValue({ error });

    await expect(ensureAnonymousSession()).rejects.toBe(error);
  });
});
