import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = {
  title: "Our Story - AfricVogue",
  description: "Meet AfricVogue, a small Accra-based fashion store bringing African style to your wardrobe.",
};

export default function AboutPage() {
  return (
    <InfoPage
      eyebrow="Our story"
      title="Fashion with an African point of view"
      intro="AfricVogue is an independent fashion store based in Accra. We bring together contemporary pieces and timeless African style for people who want to dress with confidence."
      sections={[
        {
          heading: "Why we started",
          body: "For over two decades we have celebrated the heritage of African fashion. We started AfricVogue to make great style easier to find — pieces that feel considered, last beyond a season, and speak to where we are from.",
        },
        {
          heading: "Small team, personal service",
          body: "We are a small business, not a warehouse. When you order, one of us packs it. When you message, one of us replies. That is how we keep the quality high and the service human.",
        },
        {
          heading: "What we stock",
          body: "Clothing, footwear and accessories for men and women, alongside pieces from local labels and selected brands. New arrivals go live every week.",
        },
        {
          heading: "Come say hello",
          body: "You can find us in Ashaley Botwe, Accra, or reach us any day on WhatsApp. We would love to help you find something you will keep wearing.",
        },
      ]}
    />
  );
}
