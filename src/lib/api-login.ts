import { sendApiRequest, bearerAuthHeaders, COOKIE_SESSION_TOKEN } from "./api"

export type Account = {
  user_id: number;
  username: string;
  email: string;
  avatar_url: string | null;
  bio: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type AccountWithToken = {
  account: Account;
  token: string;
};

type AuthResponseBody = Account & { token?: string };

function splitAccountAndToken({ token, ...account }: AuthResponseBody): AccountWithToken {
  return { account, token: token ?? COOKIE_SESSION_TOKEN };
}

export async function login(username: string, password: string): Promise<AccountWithToken> {
  const authResponseBody = await sendApiRequest<AuthResponseBody>("/api/accounts/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  return splitAccountAndToken(authResponseBody);
}

export async function register(username: string, email: string, password: string): Promise<AccountWithToken> {
  const authResponseBody = await sendApiRequest<AuthResponseBody>("/api/accounts/register", {
    method: "POST",
    body: JSON.stringify({ username, email, password }),
  });
  return splitAccountAndToken(authResponseBody);
}

export async function logout(token: string): Promise<void> {
  await sendApiRequest<{ ok: boolean }>("/api/accounts/logout", {
    method: "POST",
    headers: bearerAuthHeaders(token),
  });
}

export async function fetchSession(token: string): Promise<Account> {
  return sendApiRequest<Account>("/api/accounts/session", {
    method: "GET",
    headers: bearerAuthHeaders(token),
  });
}
