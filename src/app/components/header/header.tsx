"use client"

import { Button } from "@/components/ui/button"
import { usePathname } from "next/navigation"
import { ThemeSwitcher } from "../theme-switcher"
import { DesktopNav, MobileNav } from "./navigation-menu"

export default function Header({
  isAuthenticated,
}: {
  isAuthenticated: boolean
}) {
  const pathname = usePathname()
  const isStudio = pathname.startsWith("/studio")
  if (isStudio) {
    return null
  }

  if (!isAuthenticated) {
    return null
  }

  return (
    <div className="flex justify-between">
      <div className="hidden md:block">
        <DesktopNav />
      </div>
      <div className="md:hidden">
        <MobileNav />
      </div>
      <div className="flex gap-2">
        <Button variant="outline" disabled>
          Innskráður
        </Button>
        <ThemeSwitcher />
      </div>
    </div>
  )
}
