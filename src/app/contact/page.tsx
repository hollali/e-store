import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "Contact Us - AfricVogue",
  description: "Get in touch with AfricVogue about an order, a return, or a style question.",
};

const contactMethods = [
  {
    icon: MessageCircle,
    label: "WhatsApp",
    value: "+233 50 530 6932",
    href: "https://wa.me/2330505306932",
  },
  {
    icon: Phone,
    label: "Phone",
    value: "+233 50 530 6932",
    href: "tel:+233505306932",
  },
  {
    icon: Mail,
    label: "Email",
    value: "dheztinykartel@gmail.com",
    href: "mailto:dheztinykartel@gmail.com",
  },
  {
    icon: MapPin,
    label: "Visit us",
    value: "Ashaley Botwe, Accra, Ghana",
    href: "https://maps.app.goo.gl/segckXu4xHSfdwis9",
  },
];

export default function ContactPage() {
  return (
    <InfoPage
      eyebrow="Customer care"
      title="Contact us"
      intro="We are a small team, so a direct message is the fastest way to reach us. Ask about sizing, an order, or a return and we will get back to you."
      sections={[
        {
          heading: "Order support",
          body: "Include your order reference when you message us about a purchase. It is the quickest way for us to find your details and help.",
        },
      ]}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {contactMethods.map(({ icon: Icon, label, value, href }) => (
          <a
            key={label}
            href={href}
            target={href.startsWith("http") ? "_blank" : undefined}
            rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
            className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {label}
              </span>
              <span className="mt-1 block break-words text-sm font-medium text-foreground">{value}</span>
            </span>
          </a>
        ))}
      </div>
    </InfoPage>
  );
}
