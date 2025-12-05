import { createAuthClient } from "better-auth/react";

const DEFAULT_BASE_URL = "http://localhost:3000";

function resolveBaseURL() {
  const envUrl =
    process.env.NEXT_PUBLIC_BETTER_AUTH_URL ||
    process.env.BETTER_AUTH_URL ||
    "";

  if (typeof window !== "undefined") {
    const origin = window.location.origin;

    if (!envUrl) {
      return origin;
    }

    // If env URL still points to localhost while the app is served from another host,
    // prefer the runtime origin so external devices (e.g., 192.168.x.x) can authenticate.
    if (envUrl.includes("localhost") && origin && !origin.includes("localhost")) {
      return origin;
    }

    return envUrl;
  }

  return envUrl || DEFAULT_BASE_URL;
}

export const authClient = createAuthClient({
  baseURL: resolveBaseURL(),
});

export const { signIn, signOut, signUp, useSession } = authClient;
