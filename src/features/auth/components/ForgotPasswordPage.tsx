'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { Button, Input, PasswordInput } from '@/shared/ui'
import { requestPasswordReset, resetPassword, verifyResetOtp } from '../services/auth.api'

type Step = 'email' | 'otp' | 'password' | 'done'

/** Client-side mirror of the backend password policy (min 8 / ≥1 upper / ≥1 digit). */
function validatePassword(pw: string): string | null {
  if (pw.length < 8) return 'Password must be at least 8 characters long'
  if (!/[A-Z]/.test(pw)) return 'Password must contain at least one uppercase letter'
  if (!/[0-9]/.test(pw)) return 'Password must contain at least one number'
  return null
}

/**
 * Site Admin self-service password reset. Three steps:
 *   1. enter the account email → an OTP is emailed to the authorised approvers;
 *   2. enter the OTP (relayed by an approver) → a single-use reset token is minted;
 *   3. set a new password.
 * The OTP is never sent to the requester — it is a two-person authorisation gate.
 */
export function ForgotPasswordPage() {
  const router = useRouter()

  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [requestId, setRequestId] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [formError, setFormError] = useState('')

  const errorMessage = (err: any, fallback: string): string => {
    const msg =
      err?.response?.data?.error?.message ?? err?.response?.data?.message ?? fallback
    return Array.isArray(msg) ? msg[0] : msg
  }

  const requestMutation = useMutation({
    mutationFn: requestPasswordReset,
    onSuccess: ({ requestId }) => {
      setRequestId(requestId)
      setStep('otp')
    },
    onError: (err: any) => setFormError(errorMessage(err, 'Could not start the reset')),
  })

  const verifyMutation = useMutation({
    mutationFn: verifyResetOtp,
    onSuccess: ({ resetToken }) => {
      setResetToken(resetToken)
      setStep('password')
    },
    onError: (err: any) => setFormError(errorMessage(err, 'The OTP is incorrect')),
  })

  const resetMutation = useMutation({
    mutationFn: resetPassword,
    onSuccess: () => setStep('done'),
    onError: (err: any) => setFormError(errorMessage(err, 'Could not reset the password')),
  })

  const busy =
    requestMutation.isPending || verifyMutation.isPending || resetMutation.isPending

  function submitEmail(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    if (!email.trim()) {
      setFormError('Email is required')
      return
    }
    requestMutation.mutate({ email: email.trim() })
  }

  function submitOtp(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    if (!/^\d{6}$/.test(otp)) {
      setFormError('Enter the 6-digit OTP')
      return
    }
    verifyMutation.mutate({ requestId, otp })
  }

  function submitPassword(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    const policyError = validatePassword(newPassword)
    if (policyError) {
      setFormError(policyError)
      return
    }
    if (newPassword !== confirmPassword) {
      setFormError('Passwords do not match')
      return
    }
    resetMutation.mutate({ resetToken, newPassword })
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-notion-sidebar px-4">
      <div className="w-full max-w-[360px]">
        {/* Brand */}
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-notion-text text-base font-bold text-white">
            K
          </div>
          <h1 className="text-lg font-semibold text-notion-text">Reset password</h1>
          <p className="mt-1 text-sm text-notion-faint">
            {step === 'email' && 'Enter your admin email to begin'}
            {step === 'otp' && 'Enter the OTP shared by an authorised approver'}
            {step === 'password' && 'Choose a new password'}
            {step === 'done' && 'Your password has been reset'}
          </p>
        </div>

        {/* Card */}
        <div className="rounded-xl border border-notion-line bg-white p-6 shadow-notion">
          {step === 'email' && (
            <form onSubmit={submitEmail} className="space-y-4" noValidate>
              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setFormError('')
                }}
                placeholder="admin@kalnostics.com"
                disabled={busy}
              />
              <p className="text-xs text-notion-faint">
                A one-time passcode will be sent to the authorised approvers, who will
                share it with you.
              </p>
              <ErrorBox message={formError} />
              <Button type="submit" size="lg" className="w-full" loading={busy}>
                Send OTP
              </Button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={submitOtp} className="space-y-4" noValidate>
              <Input
                label="One-time passcode"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                  setFormError('')
                }}
                placeholder="6-digit code"
                disabled={busy}
              />
              <ErrorBox message={formError} />
              <Button type="submit" size="lg" className="w-full" loading={busy}>
                Verify OTP
              </Button>
              <button
                type="button"
                onClick={() => {
                  setStep('email')
                  setOtp('')
                  setFormError('')
                }}
                className="w-full text-center text-xs text-notion-faint hover:text-notion-sub"
                disabled={busy}
              >
                Use a different email
              </button>
            </form>
          )}

          {step === 'password' && (
            <form onSubmit={submitPassword} className="space-y-4" noValidate>
              <PasswordInput
                label="New password"
                autoComplete="new-password"
                autoFocus
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value)
                  setFormError('')
                }}
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                hint="Password policy: min 8 characters, at least 1 uppercase letter and 1 number"
                disabled={busy}
              />
              <PasswordInput
                label="Confirm new password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  setFormError('')
                }}
                placeholder="Re-enter the new password"
                disabled={busy}
              />
              <ErrorBox message={formError} />
              <Button type="submit" size="lg" className="w-full" loading={busy}>
                Reset password
              </Button>
            </form>
          )}

          {step === 'done' && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-600">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                >
                  <path d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-sm text-notion-sub">
                Your password has been reset. You can now sign in with your new password.
              </p>
              <Button size="lg" className="w-full" onClick={() => router.push('/login')}>
                Back to sign in
              </Button>
            </div>
          )}
        </div>

        {step !== 'done' && (
          <p className="mt-6 text-center text-xs text-notion-faint">
            Remembered it?{' '}
            <Link href="/login" className="text-notion-blue hover:underline">
              Back to sign in
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}

/** Shared inline error banner matching the login page. */
function ErrorBox({ message }: { message: string }) {
  if (!message) return null
  return (
    <div className="flex items-start gap-2 rounded-md border border-notion-red/30 bg-[#fbeceb] px-3 py-2 text-sm text-[#c0392b]">
      <svg
        className="mt-0.5 h-4 w-4 shrink-0"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        strokeWidth={2}
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      {message}
    </div>
  )
}
