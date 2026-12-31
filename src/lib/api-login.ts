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

export async function requestRegistration(username: string, email: string, password: string): Promise<string> {
  const { registration_id: registrationId } = await sendApiRequest<{ registration_id: string }>("/api/accounts/register", {
    method: "POST",
    body: JSON.stringify({ username, email, password }),
  });
  return registrationId;
}

export async function verifyRegistration(registrationId: string, verificationCode: string): Promise<AccountWithAccessToken> {
  const authResponseBody = await sendApiRequest<AuthResponseBody>("/api/accounts/register/verify", {
    method: "POST",
    body: JSON.stringify({ registration_id: registrationId, code: verificationCode }),
  });
  return splitAccountAndAccessToken(authResponseBody);
}

export async function requestPasswordReset(email: string): Promise<string> {
  const { reset_id: passwordResetId } = await sendApiRequest<{ reset_id: string }>("/api/accounts/password-reset", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  return passwordResetId;
}

export async function resetPassword(passwordResetId: string, verificationCode: string, newPassword: string): Promise<void> {
  await sendApiRequest<{ ok: boolean }>("/api/accounts/password-reset/confirm", {
    method: "POST",
    body: JSON.stringify({ reset_id: passwordResetId, code: verificationCode, password: newPassword }),
  });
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
