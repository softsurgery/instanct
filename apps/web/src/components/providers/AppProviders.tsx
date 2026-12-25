import React, { useState, useCallback, useMemo } from "react";
import {
  BreadcrumbContext,
  FooterContext,
  IntroContext,
  UIProvider,
  type BreadcrumbRoute,
} from "@softsurgery/contexts";
import {
  NotificationConfigProvider,
  NotificationContext,
  useNotifications,
} from "@softsurgery/notification-materials/web";
import { NOTIFICATION_CONFIG } from "@/constants/notification-config";
import { useAuthPersistStore } from "@softsurgery/hooks/stores";
import { useQueryClient } from "@tanstack/react-query";
import { NotificationType } from "api-client";

interface AppProvidersProps {
  children: React.ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthPersistStore((state) => state.isAuthenticated);
  const [routes, setRoutes] = useState<BreadcrumbRoute[]>([]);
  const clearRoutes = useCallback(() => {
    setRoutes((prev) => (prev.length === 0 ? prev : []));
  }, []);
  const breadcrumbContext = useMemo(
    () => ({
      routes,
      setRoutes,
      clearRoutes,
    }),
    [routes, clearRoutes],
  );

  const [content, setContent] = useState<React.ReactNode>(null);
  const clearContent = useCallback(() => {
    setContent((prev) => (prev === null ? prev : null));
  }, []);
  const footerContext = useMemo(
    () => ({
      content,
      setContent,
      clearContent,
    }),
    [content, clearContent],
  );

  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [introClassName, setIntroClassName] = useState<string>("");
  const [floating, setFloating] = useState<React.ReactNode>(null);

  const setIntro = useCallback(
    (newTitle: string, newDescription?: string, newClassName?: string) => {
      setTitle((prev) => (prev === newTitle ? prev : newTitle));
      const desc = newDescription || "";
      setDescription((prev) => (prev === desc ? prev : desc));
      if (newClassName !== undefined) {
        setIntroClassName((prev) =>
          prev === newClassName ? prev : newClassName,
        );
      }
    },
    [],
  );

  const clearIntroClassName = useCallback(() => {
    setIntroClassName((prev) => (prev === "" ? prev : ""));
  }, []);

  const clearIntro = useCallback(() => {
    setTitle((prev) => (prev === "" ? prev : ""));
    setDescription((prev) => (prev === "" ? prev : ""));
    setIntroClassName((prev) => (prev === "" ? prev : ""));
  }, []);

  const clearFloating = useCallback(() => {
    setFloating((prev) => (prev === null ? prev : null));
  }, []);

  const introContext = useMemo(
    () => ({
      title,
      description,
      className: introClassName,
      floating,
      setIntro,
      setIntroClassName,
      setFloating,
      clearIntro,
      clearIntroClassName,
      clearFloating,
    }),
    [
      title,
      description,
      introClassName,
      floating,
      setIntro,
      setFloating,
      clearIntro,
      clearIntroClassName,
      clearFloating,
    ],
  );

  const notificationConsequences = useMemo(
    () => ({
      [NotificationType.TEST]: () => {},
      [NotificationType.NEW_SIGNIN]: () => {},
      [NotificationType.NEW_MESSAGE]: () => {},
      [NotificationType.REQUEST_RECEIVED]: () => {
        queryClient.invalidateQueries({ queryKey: ["incoming-requests"] });
      },
      [NotificationType.REQUEST_ACCEPTED]: () => {
        queryClient.invalidateQueries({ queryKey: ["outgoing-requests"] });
      },
      [NotificationType.REQUEST_REJECTED]: () => {
        queryClient.invalidateQueries({ queryKey: ["outgoing-requests"] });
      },
      [NotificationType.REQUEST_CANCELLED]: () => {
        queryClient.invalidateQueries({ queryKey: ["incoming-requests"] });
        queryClient.invalidateQueries({ queryKey: ["outgoing-requests"] });
        queryClient.invalidateQueries({ queryKey: ["request"] });
      },
    }),
    [queryClient],
  );

  const notificationContextValue = useNotifications({
    enabled: isAuthenticated,
    consequences: notificationConsequences,
  });

  return (
    <UIProvider>
      <NotificationConfigProvider value={NOTIFICATION_CONFIG}>
        <NotificationContext.Provider value={notificationContextValue}>
          <BreadcrumbContext.Provider value={breadcrumbContext}>
            <IntroContext.Provider value={introContext}>
              <FooterContext.Provider value={footerContext}>
                {children}
              </FooterContext.Provider>
            </IntroContext.Provider>
          </BreadcrumbContext.Provider>
        </NotificationContext.Provider>
      </NotificationConfigProvider>
    </UIProvider>
  );
}

export default AppProviders;
