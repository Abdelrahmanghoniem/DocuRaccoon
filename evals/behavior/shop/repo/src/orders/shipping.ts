const FREE_SHIPPING_FROM = 50;
const SHIPPING_COST = 4.9;

export const shippingFor = (subtotal: number) => (subtotal > FREE_SHIPPING_FROM ? 0 : SHIPPING_COST);
