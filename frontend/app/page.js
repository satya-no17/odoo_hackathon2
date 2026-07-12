'use client'
import { LoginForm } from "@/components/login-form"
import { SignupForm } from "@/components/signup-form"
import { useState } from "react"

export default function Home() {
  const [login, setLogin] = useState(true)
  return (
  login?<LoginForm setLogin={setLogin}/>:<SignupForm setLogin={setLogin}/>
  )
}
