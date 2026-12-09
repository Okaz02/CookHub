import { sendApiRequest, bearerAuthHeaders, ACCESS_TOKEN_IN_COOKIE } from "./api"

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

export type AccountWithAccessToken = {
  account: Account;
  accessToken: string;
};

// The API calls the access token `token`; on the web it is left out because it travels in a cookie.
type AuthResponseBody = Account & { token?: string };

function splitAccountAndAccessToken({ token: issuedAccessToken, ...account }: AuthResponseBody): AccountWithAccessToken {
  return { account, accessToken: issuedAccessToken ?? ACCESS_TOKEN_IN_COOKIE };
}

export async function login(username: string, password: string): Promise<AccountWithAccessToken> {
  const authResponseBody = await sendApiRequest<AuthResponseBody>("/api/accounts/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  return splitAccountAndAccessToken(authResponseBody);
}

export async function register(username: string, email: string, password: string): Promise<AccountWithAccessToken> {
  const authResponseBody = await sendApiRequest<AuthResponseBody>("/api/accounts/register", {
    method: "POST",
    body: JSON.stringify({ username, email, password }),
  });
  return splitAccountAndAccessToken(authResponseBody);
}

export async function logout(accessToken: string): Promise<void> {
  await sendApiRequest<{ ok: boolean }>("/api/accounts/logout", {
    method: "POST",
    headers: bearerAuthHeaders(accessToken),
  });
}

export async function fetchSession(accessToken: string): Promise<Account> {
  return sendApiRequest<Account>("/api/accounts/session", {
    method: "GET",
    headers: bearerAuthHeaders(accessToken),
  });
}
