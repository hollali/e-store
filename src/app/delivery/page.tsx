import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "Shipping & Delivery - AfricVogue",
  description: "Where we deliver, how long it takes, and how delivery is arranged.",
};

export default function DeliveryPage() {
  return (
    <InfoPage
      eyebrow="Customer care"
      title="Shipping & delivery"
      intro="We keep delivery simple and personal. Every order is packed by our small team in Accra and handed to a trusted courier or rider."
      sections={[
        {
          heading: "Delivery times",
          body: "Within Accra, orders usually arrive in 2–4 working days. Nationwide across Ghana, allow 4–6 working days. We will let you know as soon as your parcel is on the way.",
        },
        {
          heading: "Delivery fees",
          body: "Delivery fees depend on your location. After checkout, we confirm the exact fee with you on WhatsApp before your parcel is dispatched, so there are no surprise charges.",
        },
        {
          heading: "Order confirmation",
          body: "Once payment is received, your order appears in your account under Orders. If you paid by Paystack, your receipt is sent to the email address you used at checkout.",
        },
        {
          heading: "Questions or changes",
          body: "Need to change an address or check on a delivery? Message us on WhatsApp at +233 50 530 6932 and we will help you sort it out.",
        },
      ]}
    />
  );
}
