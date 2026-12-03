export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      coupons: {
        Row: {
          active: boolean
          code: string
          expires_at: string | null
          min_order: number
          type: string
          value: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          expires_at?: string | null
          min_order?: number
          type: string
          value: number
        }
        Update: {
          active?: boolean
          code?: string
          expires_at?: string | null
          min_order?: number
          type?: string
          value?: number
        }
        Relationships: []
      }
      hero_banners: {
        Row: {
          active: boolean
          created_at: string
          cta_label: string
          cta_link: string
          headline: string
          id: string
          image_url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          cta_label?: string
          cta_link?: string
          headline: string
          id?: string
          image_url: string
        }
        Update: {
          active?: boolean
          created_at?: string
          cta_label?: string
          cta_link?: string
          headline?: string
          id?: string
          image_url?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          address: NonNullable<Json>
          code: string
          coupon_code: string | null
          created_at: string
          customer_email: string
          delivered_at: string | null
          delivery: number
          discount: number
          id: string
          idempotency_key: string | null
          items: NonNullable<Json>
          paid_at: string | null
          payment: string
          payment_status: string
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          status: string
          subtotal: number
          total: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          address: NonNullable<Json>
          code: string
          coupon_code?: string | null
          created_at?: string
          customer_email?: string
          delivered_at?: string | null
          delivery?: number
          discount?: number
          id?: string
          idempotency_key?: string | null
          items: NonNullable<Json>
          paid_at?: string | null
          payment: string
          payment_status?: string
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          status?: string
          subtotal: number
          total: number
          user_id?: string | null
        }
        Update: {
          address?: NonNullable<Json>
          code?: string
          coupon_code?: string | null
          created_at?: string
          customer_email?: string
          delivered_at?: string | null
          delivery?: number
          discount?: number
          id?: string
          idempotency_key?: string | null
          items?: NonNullable<Json>
          paid_at?: string | null
          payment?: string
          payment_status?: string
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          status?: string
          subtotal?: number
          total?: number
          user_id?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          active: boolean
          approval_status: string
          category: string
          colors: NonNullable<Json>
          created_at: string
          description: string
          fabric: string
          id: string
          images: NonNullable<Json>
          is_new: boolean
          is_trending: boolean
          mrp: number
          name: string
          owner_id: string | null
          price: number
          rejection_reason: string
          seller: string
          sizes: NonNullable<Json>
          stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          approval_status?: string
          category?: string
          colors?: NonNullable<Json>
          created_at?: string
          description?: string
          fabric?: string
          id: string
          images?: NonNullable<Json>
          is_new?: boolean
          is_trending?: boolean
          mrp?: number
          name: string
          owner_id?: string | null
          price: number
          rejection_reason?: string
          seller?: string
          sizes?: NonNullable<Json>
          stock?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          approval_status?: string
          category?: string
          colors?: NonNullable<Json>
          created_at?: string
          description?: string
          fabric?: string
          id?: string
          images?: NonNullable<Json>
          is_new?: boolean
          is_trending?: boolean
          mrp?: number
          name?: string
          owner_id?: string | null
          price?: number
          rejection_reason?: string
          seller?: string
          sizes?: NonNullable<Json>
          stock?: number
          updated_at?: string
        }
        Relationships: []
      }
      return_requests: {
        Row: {
          admin_note: string
          created_at: string
          id: string
          order_id: string
          reason: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          created_at?: string
          id?: string
          order_id: string
          reason: string
          status?: string
          user_id: string
        }
        Update: {
          admin_note?: string
          created_at?: string
          id?: string
          order_id?: string
          reason?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "return_requests_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_payouts: {
        Row: {
          commission_amount: number
          eligible_at: string
          gross_amount: number
          id: string
          net_amount: number
          order_id: string
          paid_at: string | null
          reference: string
          seller_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          commission_amount: number
          eligible_at: string
          gross_amount: number
          id?: string
          net_amount: number
          order_id: string
          paid_at?: string | null
          reference?: string
          seller_id: string
          status?: string
        }
        Update: {
          commission_amount?: number
          eligible_at?: string
          gross_amount?: number
          id?: string
          net_amount?: number
          order_id?: string
          paid_at?: string | null
          reference?: string
          seller_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_payouts_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_payouts_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "sellers"
            referencedColumns: ["user_id"]
          },
        ]
      }
      sellers: {
        Row: {
          bank_status: string
          commission_percent: number | null
          created_at: string
          email: string
          kyc_status: string
          phone: string
          shop_name: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bank_status?: string
          commission_percent?: number | null
          created_at?: string
          email: string
          kyc_status?: string
          phone?: string
          shop_name: string
          status?: string
          user_id: string
        }
        Update: {
          bank_status?: string
          commission_percent?: number | null
          created_at?: string
          email?: string
          kyc_status?: string
          phone?: string
          shop_name?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          commission_percent: number
          id: boolean
          return_window_days: number
        }
        ComputedFields: never
        Insert: {
          commission_percent?: number
          id?: boolean
          return_window_days?: number
        }
        Update: {
          commission_percent?: number
          id?: boolean
          return_window_days?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "seller"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "seller"],
    },
  },
} as const
