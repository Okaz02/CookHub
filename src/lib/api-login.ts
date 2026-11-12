import { request, authHeaders, COOKIE_SESSION_TOKEN } from "./api"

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

export type AuthResult = {
  account: Account;
  token: string;
};

type AuthResponse = Account & { token?: string };

function splitAccountAndToken({ token, ...account }: AuthResponse): AuthResult {
  return { account, token: token ?? COOKIE_SESSION_TOKEN };
}

export async function login(username: string, password: string): Promise<AuthResult> {
  const body = await request<AuthResponse>("/api/accounts/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  return splitAccountAndToken(body);
}

export async function register(username: string, email: string, password: string): Promise<AuthResult> {
  const body = await request<AuthResponse>("/api/accounts/register", {
    method: "POST",
    body: JSON.stringify({ username, email, password }),
  });
  return splitAccountAndToken(body);
}

export async function logout(token: string): Promise<void> {
  await request<{ ok: boolean }>("/api/accounts/logout", {
    method: "POST",
    headers: authHeaders(token),
  });
}

export async function fetchSession(token: string): Promise<Account> {
  return request<Account>("/api/accounts/session", {
    method: "GET",
    headers: authHeaders(token),
  });
}
