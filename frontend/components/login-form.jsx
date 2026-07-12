"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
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
import { useRouter } from "next/navigation"

export function LoginForm({
  setLogin,
  onLoginSuccess,
  className,
  ...props
}) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const handleLogin = async (e) => {
    e.preventDefault() // form submit, not a page reload

    if (!email || !password) {
      setError("Please enter both email and password.")
      return
    }

    setError("")
    setLoading(true)

    try {
      const res = await fetch("http://localhost:5000/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data?.error?.message || data?.message || "Invalid email or password")
      }
console.log("login response:", data)
      localStorage.setItem("user", JSON.stringify(data))

      // Only navigate away on a CONFIRMED successful login — this used to
      // live in `finally`, which runs on failure too, so a wrong password
      // was still redirecting to /dashboard with nothing in localStorage.
      router.push('/dashboard')
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={cn("flex min-h-screen items-center justify-center px-4 py-10", className)} {...props}>
      <div className="w-full max-w-md">
        <Card className="border border-white/10 bg-slate-950/90 text-slate-50 shadow-2xl shadow-slate-950/50">
          <div className="space-y-6 px-6 pt-6">
            <div className="flex items-center justify-center">
              <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.45em] text-white/70">
                AssetFlow - login
              </div>
            </div>
            <div className="flex items-center justify-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border border-white/15 bg-white/5 text-3xl font-semibold text-white">
                AF
              </div>
            </div>
          </div>

          <CardContent className="space-y-6 px-6 pb-6">
            <form className="space-y-6" onSubmit={handleLogin}>
              <FieldGroup>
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
                  <div className="flex items-center gap-4">
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <button
                      type="button"
                      className="ml-auto text-sm text-slate-300 underline-offset-4 transition hover:text-white hover:underline"
                    >
                      Forgot password
                    </button>
                  </div>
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

                <Button type="submit" disabled={loading} className="mt-6 w-full">
                  {loading ? "Logging in..." : "Login"}
                </Button>
              </FieldGroup>
            </form>

            <div className="border-t border-white/10 pt-6">
              <div className="flex items-center justify-between text-sm uppercase tracking-[0.12em] text-slate-400">
                <span>New here?</span>
              </div>
              <div className="mt-4 rounded-3xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-slate-200">
                Sign up creates an employee account admin roles assigned later
              </div>
              <Button type="button" onClick={() => setLogin(false)} className="mt-6 w-full">
                Create Account
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}