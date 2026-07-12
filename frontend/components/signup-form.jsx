"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
} from "@/components/ui/card"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function SignupForm({
  setLogin,
  ...props
}) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  const handleSignup = async (e) => {
    e.preventDefault()

    if (!name || !email || !password) {
      setError("Please fill in all fields.")
      return
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.")
      return
    }

    setError("")
    setLoading(true)

    try {
      // NOTE: adjust the path if your router mounts this differently —
      // assumed /auth/register to match a registerUser controller,
      // sitting alongside /auth/login.
      const res = await fetch("http://localhost:5000/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data?.error?.message || data?.message || "Could not create account")
      }

      // Signup only ever creates a plain employee account — no token/session
      // is issued here, so send them to login instead of logging them in.
      setSuccess(true)
      setTimeout(() => setLogin(true), 1200)
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10" {...props}>
      <div className="w-full max-w-md">
        <Card className="border border-white/10 bg-slate-950/90 text-slate-50 shadow-2xl shadow-slate-950/50">
          <div className="space-y-6 px-6 pt-6">
            <div className="flex items-center justify-center">
              <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.45em] text-white/70">
                AssetFlow - signup
              </div>
            </div>
            <div className="flex items-center justify-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border border-white/15 bg-white/5 text-3xl font-semibold text-white">
                AF
              </div>
            </div>
          </div>

          <CardContent className="space-y-6 px-6 pb-6">
            <form className="space-y-6" onSubmit={handleSignup}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="name">Full Name</FieldLabel>
                  <Input
                    id="name"
                    type="text"
                    placeholder="John Doe"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={loading}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@company.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <Input
                    id="password"
                    type="password"
                    placeholder="**********"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                  />
                </Field>

                {error && (
                  <p className="text-sm text-red-400" role="alert">
                    {error}
                  </p>
                )}
                {success && (
                  <p className="text-sm text-emerald-400" role="status">
                    Account created! Redirecting to sign in...
                  </p>
                )}

                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? "Creating account..." : "Create Account"}
                </Button>
              </FieldGroup>
            </form>

            <div className="border-t border-white/10 pt-6">
              <div className="flex items-center justify-between text-sm uppercase tracking-[0.12em] text-slate-400">
                <span>Already have an account?</span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-4 rounded-3xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-slate-200">
                <span>Sign in to your existing account instead.</span>
                <Button type="button" onClick={() => setLogin(true)}>
                  Sign in
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}