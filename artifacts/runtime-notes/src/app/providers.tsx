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
      colorPrimary: "#244d3a",
      colorForeground: "#1e2823",
      colorMutedForeground: "#5e6c64",
      colorDanger: "#a12c24",
      colorBackground: "#ffffff",
      colorInput: "#ffffff",
      colorInputForeground: "#1e2823",
      colorNeutral: "#1e2823",
      fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
      borderRadius: "8px",
    },
    elements: {
      rootBox: { width: "100%", display: "flex", justifyContent: "center" },
      cardBox: {
        width: "440px",
        maxWidth: "100%",
        backgroundColor: "#ffffff",
        border: "1px solid #e1e7e2",
        borderRadius: "14px",
        boxShadow: "0 18px 50px rgb(26 48 35 / 6%)",
      },
      card: { backgroundColor: "transparent", border: "none", boxShadow: "none" },
      footer: { backgroundColor: "transparent", border: "none", boxShadow: "none" },
      headerTitle: { color: "#1e2823", fontWeight: "600" },
      headerSubtitle: { color: "#5e6c64" },
      socialButtonsBlockButtonText: { color: "#1e2823" },
      formFieldLabel: { color: "#35443b" },
      formFieldInput: {
        color: "#1e2823",
        backgroundColor: "#ffffff",
        borderColor: "#cbd5cd",
      },
      formButtonPrimary: {
        color: "#ffffff",
        backgroundColor: "#244d3a",
        borderRadius: "8px",
      },
      footerActionLink: { color: "#244d3a" },
      footerActionText: { color: "#5e6c64" },
      dividerText: { color: "#5e6c64" },
      formFieldSuccessText: { color: "#24613f" },
      alertText: { color: "#8f261f" },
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
