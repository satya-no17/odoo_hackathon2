import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AppSidebar } from "./_components/app_sidebar"

export default function Layout({ children }) {
  return (
    <SidebarProvider>
      <AppSidebar />

        <SidebarTrigger />
        {children}

    </SidebarProvider>
  )
}