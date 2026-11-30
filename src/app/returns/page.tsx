import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "Returns & Exchanges - AfricVogue",
  description: "Our 7-day returns and exchange policy for AfricVogue orders.",
};

export default function ReturnsPage() {
  return (
    <InfoPage
      eyebrow="Customer care"
      title="Returns & exchanges"
      intro="We want you to love what you ordered. If it is not quite right, our 7-day return policy gives you time to sort it out with us directly."
      sections={[
        {
          heading: "The 7-day window",
          body: "You have 7 days from the day you receive your order to request a return or exchange. Items must be unworn, unwashed, and still have their tags attached.",
        },
        {
          heading: "How to start a return",
          body: "Send us a WhatsApp message at +233 50 530 6932 with your order reference and a photo of the item. We will confirm whether it is eligible and tell you where to send it.",
        },
        {
          heading: "Exchanges",
          body: "If you need a different size, let us know what you would like instead. We will check availability and arrange the swap once we receive your return.",
        },
        {
          heading: "Refunds",
          body: "Once your return is inspected, approved refunds are sent back through the original payment method. We will keep you updated at each step by WhatsApp.",
        },
      ]}
    />
  );
}
