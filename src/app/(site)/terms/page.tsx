import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/LegalPage";

export const metadata: Metadata = { title: "Terms of Use", alternates: { canonical: "/terms" } };

const body = `## Using InfoUnions

By using this website you agree to use it lawfully and not to misuse its forms, search or other features.

## Content

Articles and insights are provided for general information and do not constitute professional advice. Content labelled **Sample** is demonstration content only.

## Marketplace listings

Vendor profiles are published after review by InfoUnions. Listing on the marketplace is not an endorsement of any company, product or service. Buyers should carry out their own due diligence before engaging any provider. InfoUnions does not publish ratings or reviews until genuine, verified reviews are collected.

## Business inquiries

When you send an inquiry, InfoUnions reviews it and may forward it to the relevant provider. InfoUnions is not a party to any agreement between buyers and providers.

## Event registrations

Registration does not guarantee a place. InfoUnions may confirm, waitlist or decline registrations, and event details may change.

## Intellectual property

The InfoUnions name, logo and website content belong to InfoUnions and may not be used without permission.

## Changes

We may update these terms from time to time. Continued use of the website means you accept the updated terms.`;

export default function TermsPage() {
  return <LegalPage title="Terms of Use" body={body} />;
}
