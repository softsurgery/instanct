"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  Home,
  Users,
  Bell,
  Folder,
  Settings,
  HelpCircle,
  User,
  Shield,
  Table,
  Table2,
  Cog,
  FileText,
  FileCode2,
  Bug,
  MessageCircle,
  MessageSquare,
  Map as MapIcon,
  ServerCog,
  Smartphone,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@softsurgery/ui";
import { NavMain } from "./NavMain";
import Link from "next/link";
import { version } from "../../../package.json";

// This is sample data.
const data = {
  user: {
    name: "Admin",
    email: "admin@example.com",
    avatar: "/avatars/admin.jpg",
  },
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: Home,
    },
    {
      title: "Chat",
      url: "/chat",
      icon: MessageCircle,
    },
    {
      title: "User Management",
      url: "#",
      icon: Users,
      items: [
        {
          title: "Users",
          url: "/user-management/users",
          icon: User,
        },
        {
          title: "Roles",
          url: "/user-management/roles",
          icon: Shield,
        },
      ],
    },
    {
      title: "Service Management",
      url: "#",
      icon: ServerCog,
      items: [
        {
          title: "Map",
          url: "/map-manager",
          icon: MapIcon,
        },
        {
          title: "Version Control",
          url: "/version-manager",
          icon: Smartphone,
        },
      ],
    },
    {
      title: "Content Management",
      url: "#",
      icon: Folder,
      items: [
        {
          title: "Pages",
          url: "/content-management/pages",
          icon: FileText,
        },
        {
          title: "Templates",
          url: "/content-management/templates",
          icon: FileCode2,
        },
        {
          title: "Configuration",
          url: "/content-management/configuration",
          icon: Cog,
        },
        {
          title: "Reference Types",
          url: "/content-management/reference-types",
          icon: Table2,
        },
        {
          title: "Reference Parameters",
          url: "/content-management/reference-parameters",
          icon: Table,
        },
      ],
    },
    {
      title: "Audit Monitoring",
      url: "#",
      icon: Bell,
      items: [
        {
          title: "Logger",
          url: "/audit-monitoring/logger",
          icon: User,
        },
        {
          title: "Bug Report",
          url: "/audit-monitoring/bug-report",
          icon: Bug,
        },
        {
          title: "Feedback",
          url: "/audit-monitoring/feedback",
          icon: MessageSquare,
        },
      ],
    },
    {
      title: "Settings",
      url: "/settings",
      icon: Settings,
    },
    {
      title: "Help",
      url: "/help",
      icon: HelpCircle,
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();

  // Transform the navMain data to include isActive state based on current path
  const transformedNavMain = data.navMain.map((item) => ({
    ...item,
    isActive:
      item.url === "#"
        ? item.items?.some((child) =>
            pathname.startsWith(child.url as string),
          ) || false
        : pathname.startsWith(item.url),
  }));

  const { open, toggleSidebar } = useSidebar();

  const hoverToggledRef = React.useRef(false);

  const handleMouseEnter = (
    e: React.MouseEvent<HTMLDivElement, globalThis.MouseEvent>,
  ) => {
    e.stopPropagation();
    if (!open) {
      toggleSidebar();
      hoverToggledRef.current = true;
    }
  };

  const handleMouseLeave = (
    e: React.MouseEvent<HTMLDivElement, globalThis.MouseEvent>,
  ) => {
    e.stopPropagation();
    if (hoverToggledRef.current) {
      toggleSidebar();
      hoverToggledRef.current = false;
    }
  };

  return (
    <Sidebar
      collapsible="icon"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/" className="flex items-center gap-2">
                <div className="flex aspect-square size-8 items-center justify-center">
                  <Image
                    src="/logo.png"
                    alt="Instanct Logo"
                    width={40}
                    height={40}
                  />
                </div>
                {open && (
                  <div className="flex flex-col gap-0.5 leading-none">
                    <span className="font-bold">Instanct</span>
                    <span className="text-xs text-muted-foreground">
                      Admin Panel
                    </span>
                  </div>
                )}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={transformedNavMain} />
      </SidebarContent>
      <SidebarFooter>
        {open ? (
          <p className="px-2 text-xs text-muted-foreground">v{version}</p>
        ) : null}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
