import React from "react";
import Image from "next/image";
import { useRouter } from "next/router";
import { useMutation } from "@tanstack/react-query";
import { signIn } from "next-auth/react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import { authEn, authFr } from "i18n/web";
import { LanguageSwitcher, ThemeSwitcher } from "@softsurgery/components";
import { getWebDeviceId, getWebDeviceInfo } from "@softsurgery/lib";
import { Button, Input, Label } from "@softsurgery/ui";
import { PasswordField } from "@softsurgery/form-builder";
import type { ServerErrorResponse } from "@softsurgery/x-materials";
import { AuthBackgroundCurves } from "./AuthBackgroundCurves";

export const Authentication = () => {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { t, i18n } = useTranslation("auth");
  const currentYear = new Date().getFullYear();

  if (!i18n.hasResourceBundle("en", "auth")) {
    i18n.addResourceBundle("en", "auth", authEn, true, true);
  }
  if (!i18n.hasResourceBundle("fr", "auth")) {
    i18n.addResourceBundle("fr", "auth", authFr, true, true);
  }

  const [usernameOrEmail, setUsernameOrEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [errors, setErrors] = React.useState<{
    usernameOrEmail?: string;
    password?: string;
  }>({});

  const { mutate: signInMutator, isPending: isSignInPending } = useMutation({
    mutationFn: async (data: {
      usernameOrEmail: string;
      password: string;
    }) => {
      const fingerprint = getWebDeviceId();
      const webInfo = getWebDeviceInfo();
      const result = await signIn("credentials", {
        redirect: false,
        callbackUrl: "/",
        usernameOrEmail: data.usernameOrEmail,
        password: data.password,
        fingerprint,
        device: webInfo.device,
        os: webInfo.os,
      });
      if (result?.error) {
        throw new Error(result.error);
      }
      return result;
    },
    onSuccess: () => {
      router.push("/");
      toast.success(t("toast.welcomeBack"));
    },
    onError: (error: ServerErrorResponse) => {
      toast.error(error.message);
    },
  });

  const validate = () => {
    const newErrors: { usernameOrEmail?: string; password?: string } = {};
    if (!usernameOrEmail.trim()) {
      newErrors.usernameOrEmail = t("validation.emailOrUsernameRequired");
    } else if (
      usernameOrEmail.includes("@") &&
      !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(usernameOrEmail)
    ) {
      newErrors.usernameOrEmail = t("validation.invalidEmail");
    }

    if (!password) {
      newErrors.password = t("validation.passwordRequired");
    } else if (password.length < 6) {
      newErrors.password = t("validation.passwordMinLength");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignIn = () => {
    if (!validate()) return;
    signInMutator({ usernameOrEmail, password });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !isSignInPending) {
      handleSignIn();
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignInPending) {
      handleSignIn();
    }
  };

  return (
    <div className="grid min-h-screen w-full lg:grid-cols-[1.15fr_1fr]">
      {/* Left Brand Panel */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#2d36e2] via-[#252cc4] to-[#1d229c] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <AuthBackgroundCurves />

        {/* Top Instanct logo */}
        <div className="relative z-10 pt-4">
          <div className="inline-flex rounded-xl bg-white/95 p-2 shadow-sm">
            <Image
              src="/logo.png"
              alt="Instanct Logo"
              width={44}
              height={44}
            />
          </div>
        </div>

        {/* Center hero copy */}
        <div className="relative z-10 max-w-md space-y-5">
          <h1 className="text-5xl font-bold leading-[1.12] tracking-tight">
            {t("hero.greeting")}
            <br />
            {t("hero.brand")}{" "}
            <span role="img" aria-label="waving hand">
              👋
            </span>
          </h1>
          <p className="text-base leading-relaxed text-white/80">
            {t("hero.subtitle")}
          </p>
        </div>

        {/* Bottom copyright */}
        <div className="relative z-10 text-sm text-white/60">
          {t("hero.copyright", { year: currentYear })}
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="relative flex flex-col justify-between bg-white px-6 py-10 dark:bg-background sm:px-12 lg:px-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 hidden w-12 bg-gradient-to-r from-[#2d36e2]/10 to-transparent lg:block"
        />

        <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-between">
          <div className="flex items-center justify-end gap-3 pt-2">
            <LanguageSwitcher />
            <ThemeSwitcher
              value={theme as "light" | "dark" | "system"}
              onChange={setTheme}
            />
          </div>

          <div className="my-auto py-12">
            <div className="mb-8 space-y-2">
              <h2 className="text-3xl font-bold tracking-tight text-foreground">
                {t("form.title")}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {t("form.subtitle")}
              </p>
            </div>

            <form className="grid gap-4" onSubmit={handleFormSubmit} noValidate>
              <div className="grid gap-2">
                <Label htmlFor="email">{t("form.emailOrUsernameLabel")}</Label>
                <Input
                  id="email"
                  type="text"
                  autoComplete="username"
                  placeholder={t("form.emailOrUsernamePlaceholder")}
                  value={usernameOrEmail}
                  onChange={(e) => setUsernameOrEmail(e.target.value)}
                  onKeyDown={handleKeyDown}
                  required
                  className={errors.usernameOrEmail ? "border-red-500" : ""}
                />
                {errors.usernameOrEmail && (
                  <p className="text-sm text-red-500">
                    {errors.usernameOrEmail}
                  </p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password">{t("form.passwordLabel")}</Label>
                <PasswordField
                  id="password"
                  placeholder={t("form.passwordPlaceholder")}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className={errors.password ? "border-red-500" : ""}
                />
                {errors.password && (
                  <p className="text-sm text-red-500">{errors.password}</p>
                )}
              </div>

              <Button
                type="submit"
                className="mt-2 h-11 w-full"
                disabled={isSignInPending}
              >
                {isSignInPending ? t("form.submitting") : t("form.submit")}
              </Button>
            </form>
          </div>

          <div className="text-center text-xs text-muted-foreground lg:hidden">
            {t("hero.copyright", { year: currentYear })}
          </div>
          <div className="hidden lg:block" />
        </div>
      </div>
    </div>
  );
};
