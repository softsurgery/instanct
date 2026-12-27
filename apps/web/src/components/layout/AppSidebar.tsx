"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  Home,
  Users,
  Bell,
  Folder,
  HardDrive,
  Settings,
  HelpCircle,
  User,
  Shield,
  ShieldCheck,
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
import { useTranslation } from "react-i18next";
import { version } from "../../../package.json";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();
  const { t } = useTranslation("common");

  const navMain = React.useMemo(
    () => [
      {
        title: t("common.sidebar.dashboard", "Dashboard"),
        url: "/dashboard",
        icon: Home,
      },
      {
        title: t("common.sidebar.chat", "Chat"),
        url: "/chat",
        icon: MessageCircle,
      },
      {
        title: t("common.sidebar.userManagement", "User Management"),
        url: "#",
        icon: Users,
        items: [
          {
            title: t("common.sidebar.users", "Users"),
            url: "/user-management/users",
            icon: User,
          },
          {
            title: t("common.sidebar.roles", "Roles"),
            url: "/user-management/roles",
            icon: Shield,
          },
          {
            title: t("common.sidebar.permissionEvaluation"),
            url: "/user-management/permission-evaluation",
            icon: ShieldCheck,
          },
        ],
      },
      {
        title: t("common.sidebar.serviceManagement", "Service Management"),
        url: "#",
        icon: ServerCog,
        items: [
          {
            title: t("common.sidebar.map", "Map"),
            url: "/map-manager",
            icon: MapIcon,
          },
          {
            title: t("common.sidebar.appSimulator", "App Simulator"),
            url: "/service-management/app-simulator",
            icon: Smartphone,
          },
        ],
      },
      {
        title: t("common.sidebar.contentManagement", "Content Management"),
        url: "#",
        icon: Folder,
        items: [
          {
            title: t("common.sidebar.pages", "Pages"),
            url: "/content-management/pages",
            icon: FileText,
          },
          {
            title: t("common.sidebar.templates", "Templates"),
            url: "/content-management/templates",
            icon: FileCode2,
          },
          {
            title: t("common.sidebar.configuration", "Configuration"),
            url: "/content-management/configuration",
            icon: Cog,
          },
          {
            title: t("common.sidebar.referenceTypes", "Reference Types"),
            url: "/content-management/reference-types",
            icon: Table2,
          },
          {
            title: t(
              "common.sidebar.referenceParameters",
              "Reference Parameters",
            ),
            url: "/content-management/reference-parameters",
            icon: Table,
          },
          {
            title: t("common.sidebar.storage", "Storage"),
            url: "/content-management/storage",
            icon: HardDrive,
          },
        ],
      },
      {
        title: t("common.sidebar.auditMonitoring", "Audit Monitoring"),
        url: "#",
        icon: Bell,
        items: [
          {
            title: t("common.sidebar.logger", "Logger"),
            url: "/audit-monitoring/logger",
            icon: User,
          },
          {
            title: t("common.sidebar.bugReport", "Bug Report"),
            url: "/audit-monitoring/bug-report",
            icon: Bug,
          },
          {
            title: t("common.sidebar.feedback", "Feedback"),
            url: "/audit-monitoring/feedback",
            icon: MessageSquare,
          },
        ],
      },
      {
        title: t("common.sidebar.settings", "Settings"),
        url: "/settings",
        icon: Settings,
      },
      {
        title: t("common.sidebar.help", "Help"),
        url: "/help",
        icon: HelpCircle,
      },
    ],
    [t],
  );

  // Transform the navMain data to include isActive state based on current path
  const transformedNavMain = navMain.map((item) => ({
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
                      {t("common.sidebar.adminPanel", "Admin Panel")}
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
