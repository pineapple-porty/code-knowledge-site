"use client";

import { ClerkProvider } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

type ClerkClientConfig = {
  publishableKey: string;
  proxyUrl: string;
  logoImageUrl: string;
};

export default function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [config, setConfig] = useState<ClerkClientConfig | null>(null);
  const [configurationError, setConfigurationError] = useState(false);

  useEffect(() => {
    const publishableKey = publishableKeyFromHost(
      window.location.hostname,
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
    );

    if (!publishableKey) {
      setConfigurationError(true);
      return;
    }

    setConfig({
      publishableKey,
      proxyUrl: process.env.NEXT_PUBLIC_CLERK_PROXY_URL ?? "",
      logoImageUrl: `${window.location.origin}/logo.svg`,
    });
  }, []);

  if (!config) {
    return (
      <div className="loading-state" role={configurationError ? "alert" : "status"}>
        {configurationError
          ? "Account sign-in is not configured."
          : "Preparing your account…"}
      </div>
    );
  }

  const appearance = {
    theme: "simple" as const,
    options: {
      logoPlacement: "inside" as const,
      logoLinkUrl: "/",
      logoImageUrl: config.logoImageUrl,
    },
    variables: {
      colorPrimary: "#9eb6ca",
      colorForeground: "#e3e7eb",
      colorMutedForeground: "#b2bac2",
      colorDanger: "#e4867d",
      colorBackground: "#252a30",
      colorInput: "#1d2227",
      colorInputForeground: "#e3e7eb",
      colorNeutral: "#e3e7eb",
      fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
      borderRadius: "0px",
    },
    elements: {
      rootBox: { width: "100%", display: "flex", justifyContent: "center" },
      cardBox: {
        width: "440px",
        maxWidth: "100%",
        backgroundColor: "#252a30",
        border: "1px solid #4a5158",
        borderRadius: "0",
        boxShadow: "none",
      },
      card: { backgroundColor: "transparent", border: "none", boxShadow: "none" },
      footer: { backgroundColor: "transparent", border: "none", boxShadow: "none" },
      headerTitle: { color: "#e3e7eb", fontWeight: "700" },
      headerSubtitle: { color: "#b2bac2" },
      socialButtonsBlockButtonText: { color: "#e3e7eb" },
      formFieldLabel: { color: "#d4d9de" },
      formFieldInput: {
        color: "#e3e7eb",
        backgroundColor: "#1d2227",
        borderColor: "#59616a",
      },
      formButtonPrimary: {
        color: "#171b1f",
        backgroundColor: "#9eb6ca",
        borderRadius: "0",
      },
      footerActionLink: { color: "#b9cde0" },
      footerActionText: { color: "#b2bac2" },
      dividerText: { color: "#b2bac2" },
      formFieldSuccessText: { color: "#91c3a4" },
      alertText: { color: "#e4867d" },
    },
  };

  return (
    <ClerkProvider
      publishableKey={config.publishableKey}
      proxyUrl={config.proxyUrl}
      appearance={appearance}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      routerPush={(to) => router.push(to)}
      routerReplace={(to) => router.replace(to)}
      localization={{
        signIn: {
          start: {
            title: "Welcome back",
            subtitle: "Sign in to access your account.",
          },
        },
        signUp: {
          start: {
            title: "Create your account",
            subtitle: "Use your email and password to get started.",
          },
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
