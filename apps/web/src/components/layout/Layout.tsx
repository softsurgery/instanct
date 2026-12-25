import React from "react";
import type { CSSProperties, ReactNode } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { SidebarInset, SidebarProvider } from "@softsurgery/ui";
import {
  useBreadcrumb,
  useFooter,
  useIntro,
  useUI,
} from "@softsurgery/contexts";
import { useDocumentTitle } from "@softsurgery/hooks";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AppProviders } from "@/components/providers/AppProviders";
import { cn } from "@softsurgery/lib";

interface LayoutProps {
  className?: string;
  children?: ReactNode;
}

const APP_TITLE = "Instanct Backoffice";

const PATH_TITLE_OVERRIDES: Record<string, string> = {
  "/": "Dashboard",
  "/dashboard": "Dashboard",
  "/chat": "Chat",
  "/chat/[id]": "Chat",
  "/profile": "Profile",
  "/map-manager": "Map Manager",
  "/notifications": "Notifications",
};

function LayoutShell({ className, children }: LayoutProps) {
  const router = useRouter();
  const { routes } = useBreadcrumb();
  const {
    title,
    description,
    floating,
    className: introClassName,
  } = useIntro();
  const { content } = useFooter();
  const {
    rootClassName,
    enableMainOverflow,
    showSidebar = true,
    enableContainer,
  } = useUI();

  const { documentTitle } = useDocumentTitle({
    appName: APP_TITLE,
    pathname: router.pathname,
    title,
    fallbackTitle: routes?.[routes.length - 1]?.title,
    routeTitles: PATH_TITLE_OVERRIDES,
  });

  return (
    <>
      <Head>
        <title>{documentTitle}</title>
      </Head>
      <SidebarProvider
      className="h-svh overflow-hidden"
      style={
        {
          "--sidebar-width": "18rem",
          "--header-height": "3.5rem",
        } as CSSProperties
      }
    >
      {showSidebar ? <AppSidebar variant="inset" /> : null}
      <SidebarInset className="min-h-0 overflow-hidden">
        <Header />
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div
            id="main-layout"
            className={cn(
              "flex min-h-0 flex-1 flex-col gap-4",
              enableMainOverflow ? "overflow-auto" : "overflow-hidden",
              className,
              rootClassName,
            )}
          >
            <div
              className={cn(
                "flex flex-col flex-1",
                enableMainOverflow ? "overflow-visible" : "overflow-hidden",
                enableContainer ? "container mx-auto" : "",
              )}
            >
              {(title || description || floating) && (
                <div
                  className={cn(
                    "shrink-0 flex flex-row items-center justify-between gap-4",
                    introClassName,
                  )}
                >
                  <div className="space-y-1">
                    {title && (
                      <h2 className="text-2xl font-semibold tracking-tight">
                        {title}
                      </h2>
                    )}
                    {description && (
                      <p className="text-sm text-muted-foreground">
                        {description}
                      </p>
                    )}
                  </div>
                  {floating ? <div>{floating}</div> : null}
                </div>
              )}
              <div
                className={cn(
                  "flex flex-col",
                  enableMainOverflow
                    ? "overflow-visible"
                    : "min-h-0 flex-1 overflow-hidden",
                )}
              >
                {children}
              </div>
            </div>
          </div>
          {content ? (
            <div className="shrink-0">
              <Footer />
            </div>
          ) : null}
        </div>
      </SidebarInset>
    </SidebarProvider>
    </>
  );
}

export function Layout({ className, children }: LayoutProps) {
  return (
    <AppProviders>
      <LayoutShell className={className}>{children}</LayoutShell>
    </AppProviders>
  );
}

export default Layout;
