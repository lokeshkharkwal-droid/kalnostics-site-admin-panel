import { api } from '@/shared/services/api'
import type {
  IForgotPasswordRequest,
  IForgotPasswordResponse,
  ILoginCredentials,
  ILoginResponse,
  IResetPasswordRequest,
  IVerifyOtpRequest,
  IVerifyOtpResponse,
} from '../interfaces'

/** Authenticate a SiteAdmin with email + password and return the access token. */
export async function login(credentials: ILoginCredentials): Promise<ILoginResponse> {
  const res = await api.post<ILoginResponse>(
    '/api/v1/siteadmin/auth/login',
    credentials,
    { successMessage: 'Signed in' },
  )
  return res.data
}

/**
 * Step 1 — request a password reset. The OTP is emailed only to the authorised
 * approvers (never to the requester); the response is a generic challenge handle.
 */
export async function requestPasswordReset(
  body: IForgotPasswordRequest,
): Promise<IForgotPasswordResponse> {
  const res = await api.post<IForgotPasswordResponse>(
    '/api/v1/siteadmin/auth/forgot-password',
    body,
    { successMessage: 'If the account exists, an OTP has been sent to the approvers' },
  )
  return res.data
}

/** Step 2 — verify the OTP and receive a single-use reset token. */
export async function verifyResetOtp(
  body: IVerifyOtpRequest,
): Promise<IVerifyOtpResponse> {
  const res = await api.post<IVerifyOtpResponse>(
    '/api/v1/siteadmin/auth/verify-otp',
    body,
    { successMessage: 'OTP verified' },
  )
  return res.data
}

/** Step 3 — set a new password using the reset token from step 2. */
export async function resetPassword(body: IResetPasswordRequest): Promise<void> {
  await api.post<{ message: string }>(
    '/api/v1/siteadmin/auth/reset-password',
    body,
    { successMessage: 'Password reset successful' },
  )
}
