// Built-in deterministic reference bots. A bot is a plain object with
// bid(view) -> integer bid or null (pass). view carries the order, both
// capacities, scores, orders left, seat, playing and a seeded random().

function clampBid(want, view) {
  const { order, capacityLeft } = view;
  if (capacityLeft < order.size) return null;
  const bid = Math.round(want);
  if (bid <= order.cost) return order.cost + 1 <= order.ceiling ? order.cost + 1 : null;
  return bid <= order.ceiling ? bid : null;
}

export const BOTS = [
  {
    id: "sprint",
    name: "SPRINT",
    tagline: "bids low, wins volume",
    color: "#ffd23f",
    dark: "#8a6a00",
    accessory: "fin",
    bid(view) {
      return clampBid(view.order.cost + 2 + (view.order.size >= 4 ? 1 : 0), view);
    },
  },
  {
    id: "marge",
    name: "MARGE",
    tagline: "bids for margin, skips thin parcels",
    color: "#ff8a3d",
    dark: "#8a3d00",
    accessory: "coin",
    bid(view) {
      const margin = view.order.ceiling - view.order.cost;
      if (margin < 8) return null;
      return clampBid(view.order.cost + Math.ceil(margin * 0.55), view);
    },
  },
  {
    id: "taktik-v1",
    name: "TAKTIK v1",
    tagline: "adapts to capacity + orders left",
    color: "#22d3ee",
    dark: "#075e75",
    accessory: "radar",
    bid(view) {
      const pressure = view.capacityLeft / Math.max(1, view.ordersLeft);
      const share = pressure > 1.1 ? 0.52 : pressure > 0.7 ? 0.66 : 0.8;
      return clampBid(view.order.cost + Math.max(1, Math.round((view.order.ceiling - view.order.cost) * share)), view);
    },
  },
  {
    id: "taktik-v2",
    name: "TAKTIK v2",
    tagline: "guards big orders, prices per unit",
    color: "#f471b5",
    dark: "#831843",
    accessory: "crown",
    bid(view) {
      const headroom = view.order.ceiling - view.order.cost;
      if (view.order.size >= 4 && headroom < 5) return null; // guard big thin orders
      const scarce = view.capacityLeft <= view.ordersLeft * 0.8;
      if (scarce && headroom < 9) return null; // save capacity for fat parcels
      const share = view.order.size === 1 ? 0.55 : view.order.size >= 4 ? 0.44 : 0.52;
      const late = view.ordersLeft <= 5 ? -2 : 0;
      return clampBid(view.order.cost + Math.max(2, Math.round(headroom * share)) + late, view);
    },
  },
  {
    id: "zufall-fix",
    name: "ZUFALL-FIX",
    tagline: "seeded pseudo-random, same every replay",
    color: "#a78bfa",
    dark: "#4c1d95",
    accessory: "dice",
    bid(view) {
      if (view.random() < 0.12) return null;
      const span = view.order.ceiling - view.order.cost;
      return clampBid(view.order.cost + 1 + Math.floor(view.random() * Math.max(1, span)), view);
    },
  },
  {
    id: "sparsam",
    name: "SPARSAM",
    tagline: "hoards capacity for fat ceilings",
    color: "#4ade80",
    dark: "#14532d",
    accessory: "leaf",
    bid(view) {
      const fat = view.order.ceiling >= 20;
      if (!fat && view.ordersLeft > 8) return null;
      return clampBid(view.order.cost + Math.max(2, Math.round(view.order.size * 1.6)), view);
    },
  },
];

export function botById(id) {
  return BOTS.find((b) => b.id === id) ?? BOTS[0];
}
