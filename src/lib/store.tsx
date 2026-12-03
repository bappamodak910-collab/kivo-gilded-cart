import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_PRODUCTS, DEFAULT_PRODUCT_IMAGES } from "./products";
import { DEFAULT_COUPONS } from "./pricing";
import type { Address, CartItem, Coupon, Order, OrderStatus, PaymentMethod, Product, Seller, Size } from "./types";
import { detectLocation } from "./location";
import { legacyProductOverrides, loadLiveProducts } from "./catalog";
import { deleteProduct, saveProduct } from "./product-admin.functions";
import type { Category } from "./types";

const STORAGE_KEY = "kivo-preview-v1";
const GEO_ASKED_KEY = "kivo-geo-asked";

export const OWNER_EMAIL = "kivo88720@gmail.com";

interface State {
  products: Product[];
  productOverrides: Product[];
  deletedProductIds: string[];
  cart: CartItem[];
  orders: Order[];
  coupons: Coupon[];
  paymentMethods: PaymentMethod[];
  team: string[];
  alertEmails: string[];
  user: { phone: string; name: string; email?: string } | null;
  savedAddress: Address | null;
  seller: Seller | null;
  adminEmail: string | null;
}

const demoAddress = (name: string, phone: string, city: string, pincode: string, lat: number, lon: number): Address => ({
  name,
  phone,
  line: "Demo street",
  city,
  pincode,
  lat,
  lon,
});

function seedOrders(): Order[] {
  const p0 = DEFAULT_PRODUCTS[0]!;
  const p3 = DEFAULT_PRODUCTS[3]!;
  const p4 = DEFAULT_PRODUCTS[4]!;
  return [
    {
      id: "KV10241",
      items: [{ productId: p0.id, name: p0.name, image: p0.images[0]!, size: "L", qty: 2, price: p0.price, seller: p0.seller }],
      subtotal: 1798,
      discount: 180,
      delivery: 0,
      total: 1618,
      couponCode: "KIVO10",
      payment: "razorpay",
      paymentLabel: "Razorpay",
      status: "packed",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
      address: demoAddress("Riya Sen", "9830012345", "Kolkata", "700029", 22.5175, 88.3639),
    },
    {
      id: "KV10240",
      items: [
        { productId: p3.id, name: p3.name, image: p3.images[0]!, size: "M", qty: 1, price: p3.price, seller: p3.seller },
        { productId: p4.id, name: p4.name, image: p4.images[0]!, size: "XL", qty: 1, price: p4.price, seller: p4.seller },
      ],
      subtotal: 2798,
      discount: 200,
      delivery: 0,
      total: 2598,
      couponCode: "WELCOME200",
      payment: "cod",
      paymentLabel: "Cash on Delivery",
      status: "placed",
      createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      address: demoAddress("Arjun Das", "9874455667", "Howrah", "711101", 22.5958, 88.2636),
    },
  ];
}

export const DEFAULT_PAYMENT_METHODS: PaymentMethod[] = [
  { id: "razorpay", name: "Razorpay", description: "UPI (GPay, PhonePe, Paytm), cards, net banking", kind: "online", enabled: true, builtIn: true },
  { id: "cashfree", name: "Cashfree", description: "UPI, cards, wallets, EMI", kind: "online", enabled: false, builtIn: true },
  { id: "paypal", name: "PayPal", description: "International cards & PayPal wallet", kind: "online", enabled: false, builtIn: true },
  { id: "phonepe", name: "PhonePe PG", description: "UPI & cards via PhonePe", kind: "online", enabled: false, builtIn: true },
  { id: "cod", name: "Cash on Delivery", description: "Pay in cash or UPI when the parcel arrives", kind: "cod", enabled: true, builtIn: true },
];

const initialState = (): State => ({
  products: DEFAULT_PRODUCTS,
  productOverrides: [],
  deletedProductIds: [],
  cart: [],
  orders: seedOrders(),
  coupons: DEFAULT_COUPONS,
  paymentMethods: DEFAULT_PAYMENT_METHODS,
  team: [OWNER_EMAIL],
  alertEmails: [OWNER_EMAIL],
  user: null,
  savedAddress: null,
  seller: null,
  adminEmail: null,
});

function loadState(): State | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as State;
    parsed.productOverrides ??= legacyProductOverrides(parsed.products, DEFAULT_PRODUCTS);
    parsed.deletedProductIds ??= DEFAULT_PRODUCTS.filter((p) => !parsed.products.some((row) => row.id === p.id)).map((p) => p.id);
    parsed.orders = parsed.orders.map((o) => ({
      ...o,
      items: o.items.map((i) => {
        const imgs = DEFAULT_PRODUCT_IMAGES[i.productId];
        return imgs ? { ...i, image: imgs[0]! } : i;
      }),
    }));
    // Force adminEmail null on reload so Google Sign-In session is always verified first
    return { ...initialState(), ...parsed, team: [OWNER_EMAIL], adminEmail: null };
  } catch {
    return null;
  }
}

interface StoreApi extends State {
  ready: boolean;
  ensureCatalog: (category?: Category, productId?: string) => Promise<void>;
  cartCount: number;
  locating: boolean;
  locate: () => Promise<void>;
  setPincode: (pin: string) => void;
  addToCart: (productId: string, size: Size, qty?: number) => void;
  updateQty: (productId: string, size: Size, qty: number) => void;
  clearCart: () => void;
  placeOrder: (order: Omit<Order, "id" | "createdAt" | "status">) => Order;
  setOrderStatus: (id: string, status: OrderStatus) => void;
  login: (phone: string, name: string, email?: string) => void;
  logout: () => void;
  saveAddress: (a: Address) => void;
  upsertProduct: (p: Product) => Promise<void>;
  removeProduct: (id: string) => Promise<void>;
  upsertCoupon: (c: Coupon) => void;
  upsertPaymentMethod: (m: PaymentMethod) => void;
  removePaymentMethod: (id: string) => void;
  inviteTeam: (email: string) => void;
  removeTeam: (email: string) => void;
  addAlertEmail: (email: string) => void;
  removeAlertEmail: (email: string) => void;
  adminLogin: (email: string) => boolean;
  adminLoginWithGoogle: () => Promise<void>;
  adminLogout: () => void;
  sellerLogin: (s: Seller) => void;
  sellerLogout: () => void;
}

const StoreContext = createContext<StoreApi | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initialState);
  const [ready, setReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const skipSave = useRef(false);

  const ensureCatalog = useCallback(async (category?: Category, _productId?: string) => {
    const rows = await loadLiveProducts(category === "new" ? undefined : category);
    setState((s) => {
      const keep = category && category !== "new" ? s.products.filter((p) => p.category !== category) : [];
      return { ...s, products: [...rows, ...keep] };
    });
  }, []);

  useEffect(() => {
    let active = true;
    const saved = loadState();
    if (saved) setState(saved);

    const syncAuthSession = (sessionUser: any) => {
      if (!active) return;
      if (sessionUser) {
        const email = (sessionUser.email || "").trim().toLowerCase();
        const phone = sessionUser.phone || sessionUser.user_metadata?.phone || "";
        const name =
          sessionUser.user_metadata?.full_name ||
          sessionUser.user_metadata?.name ||
          (email ? email.split("@")[0] : "KIVO Member");

        const isGoogleProvider =
          sessionUser.app_metadata?.provider === "google" ||
          (Array.isArray(sessionUser.app_metadata?.providers) && sessionUser.app_metadata.providers.includes("google"));

        const isOwnerGoogle = email === OWNER_EMAIL.toLowerCase() && isGoogleProvider;

        setState((s) => ({
          ...s,
          user: s.user ?? { phone, name, ...(email ? { email } : {}) },
          adminEmail: isOwnerGoogle ? email : null,
        }));
      }
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      syncAuthSession(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "SIGNED_OUT") {
        setState((s) => ({ ...s, user: null, seller: null, adminEmail: null }));
      } else if (session?.user) {
        syncAuthSession(session.user);
      }
    });

    void loadLiveProducts()
      .then((rows) => { if (active) setState((s) => ({ ...s, products: rows })); })
      .catch((error: unknown) => { if (active) console.error("Live catalog unavailable; using saved catalog", error); })
      .finally(() => { if (active) setReady(true); });

    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const next = loadState();
      if (next) {
        skipSave.current = true;
        setState(next);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      subscription.unsubscribe();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    try {
      const toSave = { ...state, adminEmail: null };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      /* storage full: keep working in memory */
    }
  }, [state, ready]);

  const locate = useCallback(async () => {
    setLocating(true);
    try {
      const loc = await detectLocation();
      setState((s) => ({
        ...s,
        savedAddress: {
          name: s.savedAddress?.name ?? s.user?.name ?? "",
          phone: s.savedAddress?.phone ?? s.user?.phone ?? "",
          line: loc.line || s.savedAddress?.line || "",
          city: loc.city || s.savedAddress?.city || "",
          pincode: loc.pincode || s.savedAddress?.pincode || "",
          ...(loc.lat !== undefined ? { lat: loc.lat } : {}),
          ...(loc.lon !== undefined ? { lon: loc.lon } : {}),
        },
      }));
    } finally {
      setLocating(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (window.localStorage.getItem(GEO_ASKED_KEY)) return;
    window.localStorage.setItem(GEO_ASKED_KEY, "1");
    if (!state.savedAddress?.pincode) locate().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const api = useMemo<StoreApi>(
    () => ({
      ...state,
      ready,
      ensureCatalog,
      locating,
      cartCount: state.cart.reduce((n, i) => n + i.qty, 0),
      locate,
      setPincode: (pin) =>
        setState((s) => ({
          ...s,
          savedAddress: {
            name: s.savedAddress?.name ?? s.user?.name ?? "",
            phone: s.savedAddress?.phone ?? s.user?.phone ?? "",
            line: s.savedAddress?.line ?? "",
            city: s.savedAddress?.city ?? "",
            pincode: pin,
          },
        })),
      addToCart: (productId, size, qty = 1) =>
        setState((s) => {
          const existing = s.cart.find((i) => i.productId === productId && i.size === size);
          return {
            ...s,
            cart: existing
              ? s.cart.map((i) => (i === existing ? { ...i, qty: Math.min(10, i.qty + qty) } : i))
              : [...s.cart, { productId, size, qty }],
          };
        }),
      updateQty: (productId, size, qty) =>
        setState((s) => ({
          ...s,
          cart:
            qty <= 0
              ? s.cart.filter((i) => !(i.productId === productId && i.size === size))
              : s.cart.map((i) => (i.productId === productId && i.size === size ? { ...i, qty: Math.min(10, qty) } : i)),
        })),
      clearCart: () => setState((s) => ({ ...s, cart: [] })),
      placeOrder: (o) => {
        const order: Order = {
          ...o,
          id: "KV" + Math.floor(10300 + Math.random() * 89000),
          createdAt: new Date().toISOString(),
          status: "placed",
        };
        setState((s) => {
          const products = s.products.map((p) => {
            const bought = order.items.filter((i) => i.productId === p.id).reduce((n, i) => n + i.qty, 0);
            return bought ? { ...p, stock: Math.max(0, p.stock - bought) } : p;
          });
          const purchased = products.filter((p) => order.items.some((i) => i.productId === p.id));
          return {
            ...s,
            orders: [order, ...s.orders],
            cart: [],
            products,
            productOverrides: [...s.productOverrides.filter((p) => !purchased.some((row) => row.id === p.id)), ...purchased],
          };
        });
        return order;
      },
      setOrderStatus: (id, status) =>
        setState((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? { ...o, status } : o)) })),
      login: (phone, name, email) =>
        setState((s) => ({
          ...s,
          user: { phone, name, ...(email ? { email } : {}) },
          savedAddress: s.savedAddress
            ? { ...s.savedAddress, phone: s.savedAddress.phone || phone, name: s.savedAddress.name || name }
            : null,
        })),
      logout: () => {
        void supabase.auth.signOut();
        setState((s) => ({ ...s, user: null, adminEmail: null }));
      },
      saveAddress: (a) => setState((s) => ({ ...s, savedAddress: a })),
      upsertProduct: async (p) => {
        await saveProduct({ data: { ...p, category: p.category === "new" ? "t-shirts" : p.category } });
        await ensureCatalog();
      },
      removeProduct: async (id) => {
        await deleteProduct({ data: { id } });
        setState((s) => ({ ...s, products: s.products.filter((p) => p.id !== id) }));
      },
      upsertCoupon: (c) =>
        setState((s) => ({
          ...s,
          coupons: s.coupons.some((x) => x.code === c.code)
            ? s.coupons.map((x) => (x.code === c.code ? c : x))
            : [...s.coupons, c],
        })),
      upsertPaymentMethod: (m) =>
        setState((s) => ({
          ...s,
          paymentMethods: s.paymentMethods.some((x) => x.id === m.id)
            ? s.paymentMethods.map((x) => (x.id === m.id ? m : x))
            : [...s.paymentMethods, m],
        })),
      removePaymentMethod: (id) =>
        setState((s) => ({ ...s, paymentMethods: s.paymentMethods.filter((m) => m.id !== id || m.builtIn) })),
      inviteTeam: (email) =>
        setState((s) => ({ ...s, team: s.team.includes(email) ? s.team : [...s.team, email] })),
      removeTeam: (email) =>
        setState((s) => ({ ...s, team: email === OWNER_EMAIL ? s.team : s.team.filter((e) => e !== email) })),
      addAlertEmail: (email) =>
        setState((s) => ({ ...s, alertEmails: s.alertEmails.includes(email) ? s.alertEmails : [...s.alertEmails, email] })),
      removeAlertEmail: (email) =>
        setState((s) => ({ ...s, alertEmails: s.alertEmails.filter((e) => e !== email) })),
      adminLogin: (email) => {
        const clean = email.trim().toLowerCase();
        if (clean !== OWNER_EMAIL.toLowerCase()) return false;
        setState((s) => ({ ...s, adminEmail: clean }));
        return true;
      },
      adminLoginWithGoogle: async () => {
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/admin`,
            queryParams: { prompt: "select_account" },
          },
        });
      },
      adminLogout: () => {
        void supabase.auth.signOut();
        setState((s) => ({ ...s, adminEmail: null }));
      },
      sellerLogin: (seller) => setState((s) => ({ ...s, seller })),
      sellerLogout: () => {
        void supabase.auth.signOut();
        setState((s) => ({ ...s, seller: null }));
      },
    }),
    [state, ready, locating, locate, ensureCatalog],
  );

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export const STATUS_STEPS: { id: OrderStatus; label: string }[] = [
  { id: "placed", label: "Order placed" },
  { id: "accepted", label: "Accepted" },
  { id: "packed", label: "Packed" },
  { id: "out_for_delivery", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
];
