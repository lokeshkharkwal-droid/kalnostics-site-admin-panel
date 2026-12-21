export interface ILoginCredentials {
  email: string
  password: string
}

export interface ILoginResponse {
  accessToken: string
}

/** Step 1 — request a password reset for a Site Admin account email. */
export interface IForgotPasswordRequest {
  email: string
}

/** Opaque challenge handle returned by the forgot-password request. */
export interface IForgotPasswordResponse {
  requestId: string
  expiresAt: string
}

/** Step 2 — verify the 6-digit OTP for a challenge. */
export interface IVerifyOtpRequest {
  requestId: string
  otp: string
}

/** Single-use reset token returned after a successful OTP verification. */
export interface IVerifyOtpResponse {
  resetToken: string
}

/** Step 3 — set a new password using the reset token. */
export interface IResetPasswordRequest {
  resetToken: string
  newPassword: string
}
