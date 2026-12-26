import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

/** The current access token, or null when nobody is signed in. */
export type GetToken = () => string | null | undefined | Promise<string | null | undefined>;

/**
 * `Authorization` with the token of `getToken`: asked for when the chat opens,
 * when the app comes back to the foreground, and with `renew`.
 *
 * `headers` is undefined until the first answer, so that no request is sent
 * without the token.
 */
export function useSessionHeaders({
  getToken,
  headers,
  onError,
}: {
  getToken?: GetToken;
  headers?: Record<string, string>;
  onError: (error: unknown) => void;
}) {
  const [token, setToken] = useState<string | null | undefined>(
    getToken ? undefined : null,
  );
  const latest = useRef({ getToken, onError });
  latest.current = { getToken, onError };
  // Several requests can be refused at once: one new token serves them all.
  const pending = useRef<Promise<void> | null>(null);

  const renew = useCallback(() => {
    const request = async () => {
      const { getToken, onError } = latest.current;
      if (!getToken) return;
      try {
        setToken((await getToken()) ?? null);
      } catch (error) {
        onError(error);
        // Without a token the server refuses, and the chat says so. A token
        // that could not be renewed may still be valid.
        setToken((current) => current ?? null);
      }
    };
    pending.current ??= request().finally(() => {
      pending.current = null;
    });
    return pending.current;
  }, []);

  useEffect(() => {
    void renew();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void renew();
    });
    return () => subscription.remove();
  }, [renew]);

  const merged = useMemo(() => {
    if (token === undefined) return undefined;
    return token ? { ...headers, Authorization: `Bearer ${token}` } : headers;
  }, [headers, token]);

  return { headers: merged, isReady: token !== undefined, renew };
}
