import { ACCESS_TOKEN_IN_COOKIE, apiClient, bearerAuthHeaders, readApiAnswer } from "./api";
import type { Account } from "./api-schema";

export type AccountWithAccessToken = {
  account: Account;
  accessToken: string;
};

// The API calls the access token `token`; on the web it is left out because it travels in a cookie.
function splitAccountAndAccessToken({ token: issuedAccessToken, ...account }: Account & { token?: string }): AccountWithAccessToken {
  return { account, accessToken: issuedAccessToken ?? ACCESS_TOKEN_IN_COOKIE };
}

export async function login(username: string, password: string): Promise<AccountWithAccessToken> {
  return splitAccountAndAccessToken(await readApiAnswer(apiClient.POST("/api/accounts/login", { body: { username, password } })));
}

export async function requestRegistration(username: string, email: string, password: string): Promise<string> {
  const { registration_id: registrationId } = await readApiAnswer(apiClient.POST("/api/accounts/register", { body: { username, email, password } }));
  return registrationId;
}

export async function verifyRegistration(registrationId: string, verificationCode: string): Promise<AccountWithAccessToken> {
  return splitAccountAndAccessToken(
    await readApiAnswer(apiClient.POST("/api/accounts/register/verify", { body: { registration_id: registrationId, code: verificationCode } }))
  );
}

export async function requestPasswordReset(email: string): Promise<string> {
  const { reset_id: passwordResetId } = await readApiAnswer(apiClient.POST("/api/accounts/password-reset", { body: { email } }));
  return passwordResetId;
}

export async function resetPassword(passwordResetId: string, verificationCode: string, newPassword: string): Promise<void> {
  await readApiAnswer(apiClient.POST("/api/accounts/password-reset/confirm", { body: { reset_id: passwordResetId, code: verificationCode, password: newPassword } }));
}

export async function logout(accessToken: string): Promise<void> {
  await readApiAnswer(apiClient.POST("/api/accounts/logout", { headers: bearerAuthHeaders(accessToken) }));
}

export function fetchSession(accessToken: string): Promise<Account> {
  return readApiAnswer(apiClient.GET("/api/accounts/session", { headers: bearerAuthHeaders(accessToken) }));
}
