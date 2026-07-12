import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function SignupForm({
  setLogin,
  ...props
}) {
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
            <form className="space-y-6">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="name">Full Name</FieldLabel>
                  <Input id="name" type="text" placeholder="John Doe" required />
                </Field>
                <Field>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input id="email" type="email" placeholder="name@company.com" required />
                </Field>
                <Field>
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <Input id="password" type="password" placeholder="**********" required />
                </Field>
                <Field>
                  <FieldLabel htmlFor="confirm-password">Confirm Password</FieldLabel>
                  <Input id="confirm-password" type="password" placeholder="**********" required />
                </Field>
              </FieldGroup>
            </form>

            <div className="border-t border-white/10 pt-6">
              <div className="flex items-center justify-between text-sm uppercase tracking-[0.12em] text-slate-400">
                <span>Already have an account?</span>
              </div>
              <div className="mt-4 rounded-3xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-slate-200">
                Sign in to your existing account instead.              <Button  onClick={()=>setLogin(true)}>Sign in</Button>

              </div>
              <Button className="mt-6 w-full">Create Account</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
