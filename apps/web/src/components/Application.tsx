import React from "react";
import Head from "next/head";
import { AppProps } from "next/app";
import { signOut, useSession } from "next-auth/react";
import { isPathnameAllowed, useWebAuthGuard } from "@softsurgery/auth/web";
import { useAppConfig } from "@softsurgery/contexts";
import { Layout } from "./layout/Layout";
import { cn } from "@softsurgery/lib";
import { Toaster } from "@softsurgery/ui";
import { Spinner } from "@softsurgery/components";
import { NextRouter } from "next/router";

interface ApplicationProps {
  className?: string;
  Component: AppProps["Component"];
  pageProps: AppProps["pageProps"];
  router: NextRouter;
}

const protectedHome = "/";

function Application({
  className,
  Component,
  pageProps,
  router,
}: ApplicationProps) {
  const { data: session, status } = useSession();
  const { auth } = useAppConfig();
  const [hasMounted, setHasMounted] = React.useState(false);

  const allowedRoutes = auth?.allowedRoutes ?? ["/auth/*"];
  const isAuthPage = isPathnameAllowed(router.pathname, allowedRoutes);

  const { hasValidSession, shouldBlockRender: shouldBlockProtected } =
    useWebAuthGuard({
      tokens: {
        isAuthenticated: Boolean(session),
        accessToken: session?.user?.access_token,
        refreshToken: session?.user?.refresh_token,
      },
      pathname: router.pathname,
      allowedRoutes,
      isLoading: status === "loading",
      onUnauthorized: () => {
        if (session) {
          void signOut({ callbackUrl: "/auth" });
        } else {
          void router.replace("/auth");
        }
      },
    });

  React.useEffect(() => {
    setHasMounted(true);
  }, []);

  React.useEffect(() => {
    if (status === "loading") return;

    if (isAuthPage && session && hasValidSession) {
      router.replace(protectedHome);
    }
  }, [status, session, hasValidSession, isAuthPage, router]);

  const shouldBlockRender =
    !hasMounted ||
    status === "loading" ||
    (isAuthPage && session && hasValidSession) ||
    shouldBlockProtected;

  if (shouldBlockRender) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <Spinner />
      </main>
    );
  }

  return (
    <>
      <div
        className={cn(
          `flex flex-col flex-1 overflow-hidden min-h-screen max-h-screen`,
          className,
        )}
      >
        {isAuthPage ? (
          <>
            <Head>
              <title>Sign In | Instanct Backoffice</title>
            </Head>
            <Component {...pageProps} />
          </>
        ) : (
          <Layout>
            <Component {...pageProps} />
          </Layout>
        )}
      </div>
      <Toaster position="bottom-left" />
    </>
  );
}

export default Application;
