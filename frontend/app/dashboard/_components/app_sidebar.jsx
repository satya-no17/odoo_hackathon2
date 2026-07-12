import { Button } from "@/components/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
} from "@/components/ui/sidebar"

export function AppSidebar() {
  return (
    <Sidebar>
      <SidebarHeader />

      <SidebarContent>
        <Button>Organiztion Setup</Button>
        <Button>Assets</Button>
        <Button>Allocation & Transfer</Button>
        <Button>Resource Booking</Button>
        <Button>Maintenance</Button>
        <Button>Audit</Button>
        <Button>Reports</Button>
        <Button>Notification</Button>
        <SidebarGroup />
        <SidebarGroup />
      </SidebarContent>
      <SidebarFooter />
    </Sidebar>
  )
}