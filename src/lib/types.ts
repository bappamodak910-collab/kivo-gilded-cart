export type Category = "t-shirts" | "shirts" | "oversized" | "new";

export type Size = "S" | "M" | "L" | "XL";

export interface Product {
  id: string;
  name: string;
  category: Category;
  price: number;
  mrp: number;
  images: string[];
  description: string;
  fabric: string;
  sizes: Size[];
  stock: number;
  seller: string;
  isNew?: boolean;
  isTrending?: boolean;
}

export interface CartItem {
  productId: string;
  size: Size;
  qty: number;
}

export interface Address {
  name: string;
  phone: string;
  line: string;
  city: string;
  pincode: string;
  lat?: number;
  lon?: number;
}

export type OrderStatus =
  | "placed"
  | "accepted"
  | "packed"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type RefundStatus =
  | "not_applicable"
  | "pending"
  | "processing"
  | "refunded"
  | "failed";

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  size: Size;
  qty: number;
  price: number;
  seller: string;
}

export interface Order {
  id: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  delivery: number;
  total: number;
  couponCode?: string;
  payment: string;
  paymentLabel: string;
  status: OrderStatus;
  createdAt: string;
  address: Address;

  cancellationReason?: string;
  cancelledAt?: string;
  refundStatus?: RefundStatus;
  refundUpdatedAt?: string;
}

export interface Coupon {
  code: string;
  type: "percent" | "flat";
  value: number;
  minOrder: number;
  active: boolean;
}

export interface Seller {
  name: string;
  phone: string;
  email: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  kind: "online" | "cod";
  enabled: boolean;
  builtIn: boolean;
}
