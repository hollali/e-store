export const ORDER_STATUSES = ["paid", "packed", "shipped", "delivered"] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<string, string> = {
  paid: "Paid",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
};

export function normalizeStatus(value: string | null | undefined): string {
  const status = (value || "paid").toLowerCase();
  return ORDER_STATUSES.includes(status as OrderStatus) ? status : "paid";
}

export function statusStyles(status: string): string {
  switch (normalizeStatus(status)) {
    case "delivered":
      return "bg-green-100 text-green-800";
    case "shipped":
      return "bg-blue-100 text-blue-800";
    case "packed":
      return "bg-amber-100 text-amber-800";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function statusLabel(status: string | null | undefined): string {
  const normalized = normalizeStatus(status);
  return STATUS_LABELS[normalized] || (status ? String(status) : "Paid");
}
