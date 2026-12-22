"use client";

import dynamic from "next/dynamic";

const Storefront = dynamic(() => import("../storefront"), { ssr: false });

export default function StorefrontPage() {
  return <Storefront />;
}
