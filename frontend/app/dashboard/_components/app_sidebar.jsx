'use client'

import { Button } from "@/components/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
} from "@/components/ui/sidebar"
import { usePathname, useRouter } from "next/navigation"

export function AppSidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const items = [
    ["/dashboard", "Dashboard"],
    ["/dashboard/org", "Departments"],
    ["/dashboard/assets", "Assets"],
    ["/dashboard/all_trns", "Allocation & Transfer"],
    ["/dashboard/res_book", "Resource Booking"],
    ["/dashboard/maintain", "Maintenance"],
    ["/dashboard/audit", "Audit"],
    ["/dashboard/reports", "Reports"],
    ["/dashboard/notifications", "Notifications"],
  ]
  const logout = () => {
    localStorage.removeItem("user")
    router.push("/")
  }

  return (
    <Sidebar >
      <SidebarHeader className={`bg-slate-950`} />

      <SidebarContent className={`bg-slate-950 p-1`}>
        {items.map(([href, label]) => {
          const active = pathname === href
          return (
            <Button
              key={href}
              variant={active ? "default" : "outline"}
              className={`p-5 border my-1 shadow ${active ? "bg-cyan-500 text-slate-950" : ""}`}
              onClick={() => router.push(href)}
            >
              {label}
            </Button>
          )
        })}
        <SidebarGroup />
        <SidebarGroup />
      </SidebarContent>
      <SidebarFooter className="bg-slate-950 p-2">
        <Button variant="outline" className="p-5 border shadow" onClick={logout}>
          Logout
        </Button>
      </SidebarFooter>
    </Sidebar>
  )
}
