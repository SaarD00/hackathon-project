import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Plans & Billing",
  robots: {
    index: false,
    follow: false,
  },
};

export default function BillingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
