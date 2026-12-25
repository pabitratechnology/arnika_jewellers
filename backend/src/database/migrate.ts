import { getSqlite } from './connection';

export function runMigrations() {
  const sqlite = getSqlite();

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const applied = new Set(
    (sqlite.prepare('SELECT name FROM _migrations').all() as { name: string }[]).map((r) => r.name)
  );

  const migrations: { name: string; sql: string }[] = [
    {
      name: '001_initial_schema',
      sql: `
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          full_name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          phone TEXT,
          password_hash TEXT NOT NULL,
          avatar_url TEXT,
          is_email_verified INTEGER NOT NULL DEFAULT 0,
          is_phone_verified INTEGER NOT NULL DEFAULT 0,
          is_active INTEGER NOT NULL DEFAULT 1,
          last_login_at TEXT,
          deleted_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
        CREATE INDEX IF NOT EXISTS idx_users_active ON users(is_active);

        CREATE TABLE IF NOT EXISTS roles (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          description TEXT,
          is_system INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS permissions (
          id TEXT PRIMARY KEY,
          code TEXT NOT NULL UNIQUE,
          module TEXT NOT NULL,
          description TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS role_permissions (
          id TEXT PRIMARY KEY,
          role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
          permission_id TEXT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE(role_id, permission_id)
        );

        CREATE TABLE IF NOT EXISTS user_roles (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
          assigned_by TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE(user_id, role_id)
        );

        CREATE TABLE IF NOT EXISTS user_sessions (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          refresh_token_hash TEXT NOT NULL,
          token_family TEXT NOT NULL,
          device_info TEXT,
          ip_address TEXT,
          is_revoked INTEGER NOT NULL DEFAULT 0,
          expires_at TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_sessions_user ON user_sessions(user_id);
        CREATE INDEX IF NOT EXISTS idx_sessions_family ON user_sessions(token_family);

        CREATE TABLE IF NOT EXISTS otp_verifications (
          id TEXT PRIMARY KEY,
          user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
          target TEXT NOT NULL,
          channel TEXT NOT NULL,
          purpose TEXT NOT NULL,
          otp_hash TEXT NOT NULL,
          attempts INTEGER NOT NULL DEFAULT 0,
          is_used INTEGER NOT NULL DEFAULT 0,
          expires_at TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_otp_target_purpose ON otp_verifications(target, purpose);

        CREATE TABLE IF NOT EXISTS customer_profiles (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
          date_of_birth TEXT,
          anniversary_date TEXT,
          preferred_metal TEXT,
          ring_size TEXT,
          bangle_size TEXT,
          loyalty_points INTEGER NOT NULL DEFAULT 0,
          lifetime_value REAL NOT NULL DEFAULT 0,
          segment TEXT NOT NULL DEFAULT 'standard',
          notes TEXT,
          notification_prefs TEXT DEFAULT '{"email":true,"sms":true,"push":true,"whatsapp":false}',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS employee_profiles (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
          employee_code TEXT NOT NULL UNIQUE,
          designation TEXT NOT NULL,
          department TEXT NOT NULL,
          joining_date TEXT NOT NULL,
          shift_start TEXT DEFAULT '10:00',
          shift_end TEXT DEFAULT '19:00',
          salary REAL DEFAULT 0,
          emergency_contact TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS stores (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          code TEXT NOT NULL UNIQUE,
          address_line1 TEXT NOT NULL,
          address_line2 TEXT,
          city TEXT NOT NULL,
          state TEXT NOT NULL,
          postal_code TEXT NOT NULL,
          country TEXT NOT NULL DEFAULT 'India',
          phone TEXT NOT NULL,
          email TEXT,
          opening_hours TEXT DEFAULT '10:30 AM - 8:30 PM',
          latitude REAL,
          longitude REAL,
          manager_id TEXT REFERENCES users(id),
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS store_employees (
          id TEXT PRIMARY KEY,
          store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          role_in_store TEXT NOT NULL DEFAULT 'sales_associate',
          is_active INTEGER NOT NULL DEFAULT 1,
          assigned_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE(store_id, user_id)
        );

        CREATE TABLE IF NOT EXISTS warehouses (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          code TEXT NOT NULL UNIQUE,
          address TEXT NOT NULL,
          city TEXT NOT NULL,
          state TEXT NOT NULL,
          postal_code TEXT NOT NULL,
          manager_id TEXT REFERENCES users(id),
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS suppliers (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          code TEXT NOT NULL UNIQUE,
          contact_person TEXT,
          email TEXT,
          phone TEXT NOT NULL,
          gst_number TEXT,
          address TEXT,
          city TEXT,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS attendance (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          store_id TEXT REFERENCES stores(id),
          date TEXT NOT NULL,
          check_in_at TEXT,
          check_out_at TEXT,
          status TEXT NOT NULL DEFAULT 'present',
          notes TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE(user_id, date)
        );

        CREATE TABLE IF NOT EXISTS employee_tasks (
          id TEXT PRIMARY KEY,
          assigned_to TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          assigned_by TEXT REFERENCES users(id),
          store_id TEXT REFERENCES stores(id),
          title TEXT NOT NULL,
          description TEXT,
          priority TEXT NOT NULL DEFAULT 'medium',
          status TEXT NOT NULL DEFAULT 'pending',
          due_date TEXT,
          completed_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_emp_tasks_assignee ON employee_tasks(assigned_to);

        CREATE TABLE IF NOT EXISTS store_expenses (
          id TEXT PRIMARY KEY,
          store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
          recorded_by TEXT NOT NULL REFERENCES users(id),
          category TEXT NOT NULL,
          amount REAL NOT NULL,
          description TEXT,
          expense_date TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_store_expenses_store ON store_expenses(store_id);

        CREATE TABLE IF NOT EXISTS categories (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          parent_id TEXT,
          description TEXT,
          image_url TEXT,
          display_order INTEGER NOT NULL DEFAULT 0,
          is_active INTEGER NOT NULL DEFAULT 1,
          seo_title TEXT,
          seo_description TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS brands (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          description TEXT,
          logo_url TEXT,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS collections (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          tagline TEXT,
          description TEXT,
          hero_image_url TEXT,
          occasion TEXT,
          display_order INTEGER NOT NULL DEFAULT 0,
          is_featured INTEGER NOT NULL DEFAULT 0,
          is_active INTEGER NOT NULL DEFAULT 1,
          seo_title TEXT,
          seo_description TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS products (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          sku TEXT NOT NULL UNIQUE,
          barcode TEXT,
          category_id TEXT NOT NULL REFERENCES categories(id),
          subcategory_id TEXT REFERENCES categories(id),
          collection_id TEXT REFERENCES collections(id),
          brand_id TEXT REFERENCES brands(id),
          short_description TEXT,
          description TEXT NOT NULL,
          highlights TEXT,
          main_image_url TEXT NOT NULL,
          images_360 TEXT,
          model_3d_url TEXT,
          metal_type TEXT NOT NULL,
          purity TEXT NOT NULL,
          gold_weight_grams REAL NOT NULL DEFAULT 0,
          diamond_weight_carats REAL NOT NULL DEFAULT 0,
          gemstone_details TEXT,
          making_charges REAL NOT NULL DEFAULT 0,
          making_charge_type TEXT NOT NULL DEFAULT 'flat',
          tax_rate_percent REAL NOT NULL DEFAULT 3.0,
          mrp REAL NOT NULL,
          selling_price REAL NOT NULL,
          discount_percent REAL NOT NULL DEFAULT 0,
          use_dynamic_pricing INTEGER NOT NULL DEFAULT 1,
          dimensions TEXT,
          occasion TEXT,
          bis_hallmark_number TEXT,
          huid_code TEXT,
          warranty_info TEXT DEFAULT 'Lifetime Buyback & Exchange Warranty',
          is_returnable INTEGER NOT NULL DEFAULT 1,
          return_policy_note TEXT DEFAULT '15-day hassle-free return & exchange with intact tag & certificate',
          shipping_info TEXT DEFAULT 'Insured complimentary express delivery',
          is_featured INTEGER NOT NULL DEFAULT 0,
          is_bestseller INTEGER NOT NULL DEFAULT 0,
          is_new_arrival INTEGER NOT NULL DEFAULT 0,
          is_active INTEGER NOT NULL DEFAULT 1,
          rating_average REAL NOT NULL DEFAULT 5.0,
          review_count INTEGER NOT NULL DEFAULT 0,
          seo_title TEXT,
          seo_description TEXT,
          seo_keywords TEXT,
          canonical_url TEXT,
          deleted_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_products_cat ON products(category_id);
        CREATE INDEX IF NOT EXISTS idx_products_col ON products(collection_id);
        CREATE INDEX IF NOT EXISTS idx_products_metal ON products(metal_type, purity);
        CREATE INDEX IF NOT EXISTS idx_products_price ON products(selling_price);

        CREATE TABLE IF NOT EXISTS product_variants (
          id TEXT PRIMARY KEY,
          product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          sku TEXT NOT NULL UNIQUE,
          size_label TEXT,
          metal_color TEXT,
          purity TEXT,
          weight_adjustment_grams REAL NOT NULL DEFAULT 0,
          price_adjustment REAL NOT NULL DEFAULT 0,
          is_default INTEGER NOT NULL DEFAULT 0,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);

        CREATE TABLE IF NOT EXISTS product_images (
          id TEXT PRIMARY KEY,
          product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          image_url TEXT NOT NULL,
          alt_text TEXT,
          display_order INTEGER NOT NULL DEFAULT 0,
          is_primary INTEGER NOT NULL DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS idx_prod_images_prod ON product_images(product_id);

        CREATE TABLE IF NOT EXISTS product_certifications (
          id TEXT PRIMARY KEY,
          product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          authority TEXT NOT NULL,
          certificate_number TEXT NOT NULL,
          issued_date TEXT,
          verification_url TEXT,
          details TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_prod_certs_prod ON product_certifications(product_id);

        CREATE TABLE IF NOT EXISTS gold_rates (
          id TEXT PRIMARY KEY,
          metal_type TEXT NOT NULL,
          purity TEXT NOT NULL,
          rate_per_gram REAL NOT NULL,
          currency TEXT NOT NULL DEFAULT 'INR',
          effective_date TEXT NOT NULL,
          updated_by TEXT,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_gold_rates_metal_purity ON gold_rates(metal_type, purity);

        CREATE TABLE IF NOT EXISTS pricing_rules (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          metal_type TEXT NOT NULL,
          purity TEXT NOT NULL,
          default_making_charge_percent REAL NOT NULL DEFAULT 12.0,
          diamond_rate_per_carat REAL NOT NULL DEFAULT 65000,
          gst_percent REAL NOT NULL DEFAULT 3.0,
          is_active INTEGER NOT NULL DEFAULT 1,
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS inventory (
          id TEXT PRIMARY KEY,
          product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          variant_id TEXT REFERENCES product_variants(id) ON DELETE CASCADE,
          location_type TEXT NOT NULL DEFAULT 'warehouse',
          warehouse_id TEXT REFERENCES warehouses(id),
          store_id TEXT REFERENCES stores(id),
          sku TEXT NOT NULL,
          batch_number TEXT,
          serial_number TEXT,
          quantity_available INTEGER NOT NULL DEFAULT 0,
          quantity_reserved INTEGER NOT NULL DEFAULT 0,
          quantity_damaged INTEGER NOT NULL DEFAULT 0,
          reorder_level INTEGER NOT NULL DEFAULT 3,
          unit_cost REAL NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_inventory_product ON inventory(product_id);
        CREATE INDEX IF NOT EXISTS idx_inventory_sku ON inventory(sku);
        CREATE INDEX IF NOT EXISTS idx_inventory_warehouse ON inventory(warehouse_id);
        CREATE INDEX IF NOT EXISTS idx_inventory_store ON inventory(store_id);

        CREATE TABLE IF NOT EXISTS inventory_movements (
          id TEXT PRIMARY KEY,
          inventory_id TEXT NOT NULL REFERENCES inventory(id) ON DELETE CASCADE,
          product_id TEXT NOT NULL REFERENCES products(id),
          movement_type TEXT NOT NULL,
          quantity INTEGER NOT NULL,
          from_location TEXT,
          to_location TEXT,
          reference_type TEXT,
          reference_id TEXT,
          notes TEXT,
          performed_by TEXT REFERENCES users(id),
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_inv_mov_inv ON inventory_movements(inventory_id);
        CREATE INDEX IF NOT EXISTS idx_inv_mov_prod ON inventory_movements(product_id);

        CREATE TABLE IF NOT EXISTS purchase_orders (
          id TEXT PRIMARY KEY,
          po_number TEXT NOT NULL UNIQUE,
          supplier_id TEXT NOT NULL REFERENCES suppliers(id),
          warehouse_id TEXT NOT NULL REFERENCES warehouses(id),
          status TEXT NOT NULL DEFAULT 'draft',
          total_amount REAL NOT NULL DEFAULT 0,
          expected_date TEXT,
          received_date TEXT,
          notes TEXT,
          created_by TEXT REFERENCES users(id),
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS purchase_order_items (
          id TEXT PRIMARY KEY,
          purchase_order_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
          product_id TEXT NOT NULL REFERENCES products(id),
          variant_id TEXT REFERENCES product_variants(id),
          quantity_ordered INTEGER NOT NULL,
          quantity_received INTEGER NOT NULL DEFAULT 0,
          unit_cost REAL NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_po_items_po ON purchase_order_items(purchase_order_id);

        CREATE TABLE IF NOT EXISTS carts (
          id TEXT PRIMARY KEY,
          user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
          session_id TEXT,
          coupon_code TEXT,
          updated_at TEXT NOT NULL DEFAULT (datetime('now')),
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_carts_user ON carts(user_id);

        CREATE TABLE IF NOT EXISTS cart_items (
          id TEXT PRIMARY KEY,
          cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
          product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          variant_id TEXT REFERENCES product_variants(id) ON DELETE SET NULL,
          quantity INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);

        CREATE TABLE IF NOT EXISTS wishlists (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS wishlist_items (
          id TEXT PRIMARY KEY,
          wishlist_id TEXT NOT NULL REFERENCES wishlists(id) ON DELETE CASCADE,
          product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE(wishlist_id, product_id)
        );

        CREATE TABLE IF NOT EXISTS addresses (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          label TEXT NOT NULL DEFAULT 'Home',
          recipient_name TEXT NOT NULL,
          phone TEXT NOT NULL,
          address_line1 TEXT NOT NULL,
          address_line2 TEXT,
          landmark TEXT,
          city TEXT NOT NULL,
          state TEXT NOT NULL,
          postal_code TEXT NOT NULL,
          country TEXT NOT NULL DEFAULT 'India',
          is_default INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id);

        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          order_number TEXT NOT NULL UNIQUE,
          user_id TEXT NOT NULL REFERENCES users(id),
          store_id TEXT REFERENCES stores(id),
          assigned_employee_id TEXT REFERENCES users(id),
          fulfillment_type TEXT NOT NULL DEFAULT 'delivery',
          status TEXT NOT NULL DEFAULT 'pending',
          payment_status TEXT NOT NULL DEFAULT 'pending',
          payment_method TEXT NOT NULL DEFAULT 'razorpay',
          subtotal REAL NOT NULL,
          discount_amount REAL NOT NULL DEFAULT 0,
          coupon_code TEXT,
          tax_amount REAL NOT NULL DEFAULT 0,
          shipping_charge REAL NOT NULL DEFAULT 0,
          total_amount REAL NOT NULL,
          shipping_address_snapshot TEXT NOT NULL,
          billing_address_snapshot TEXT,
          gstin TEXT,
          internal_notes TEXT,
          customer_notes TEXT,
          tracking_number TEXT,
          carrier_name TEXT,
          estimated_delivery_date TEXT,
          delivered_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
        CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
        CREATE INDEX IF NOT EXISTS idx_orders_store ON orders(store_id);

        CREATE TABLE IF NOT EXISTS order_items (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          product_id TEXT NOT NULL REFERENCES products(id),
          variant_id TEXT REFERENCES product_variants(id),
          product_name TEXT NOT NULL,
          sku TEXT NOT NULL,
          quantity INTEGER NOT NULL,
          unit_price REAL NOT NULL,
          tax_amount REAL NOT NULL DEFAULT 0,
          total_price REAL NOT NULL,
          applied_rate_snapshot TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

        CREATE TABLE IF NOT EXISTS order_status_history (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          from_status TEXT,
          to_status TEXT NOT NULL,
          comment TEXT,
          changed_by TEXT REFERENCES users(id),
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_order_hist_order ON order_status_history(order_id);

        CREATE TABLE IF NOT EXISTS payments (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          gateway TEXT NOT NULL,
          gateway_order_id TEXT,
          amount REAL NOT NULL,
          currency TEXT NOT NULL DEFAULT 'INR',
          status TEXT NOT NULL DEFAULT 'pending',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);

        CREATE TABLE IF NOT EXISTS payment_transactions (
          id TEXT PRIMARY KEY,
          payment_id TEXT NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
          gateway_transaction_id TEXT NOT NULL,
          event_type TEXT NOT NULL,
          amount REAL NOT NULL,
          status TEXT NOT NULL,
          raw_payload TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE(gateway_transaction_id, event_type)
        );

        CREATE TABLE IF NOT EXISTS invoices (
          id TEXT PRIMARY KEY,
          invoice_number TEXT NOT NULL UNIQUE,
          order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          subtotal REAL NOT NULL,
          cgst REAL NOT NULL DEFAULT 0,
          sgst REAL NOT NULL DEFAULT 0,
          igst REAL NOT NULL DEFAULT 0,
          total_amount REAL NOT NULL,
          issued_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS shipments (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          tracking_number TEXT NOT NULL,
          carrier TEXT NOT NULL DEFAULT 'Arnika Insured Express',
          status TEXT NOT NULL DEFAULT 'label_created',
          shipped_at TEXT,
          delivered_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id);

        CREATE TABLE IF NOT EXISTS delivery_assignments (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          delivery_user_id TEXT NOT NULL REFERENCES users(id),
          status TEXT NOT NULL DEFAULT 'assigned',
          delivery_otp_hash TEXT,
          proof_of_delivery_url TEXT,
          failure_reason TEXT,
          notes TEXT,
          picked_up_at TEXT,
          delivered_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_deliv_assign_order ON delivery_assignments(order_id);
        CREATE INDEX IF NOT EXISTS idx_deliv_assign_user ON delivery_assignments(delivery_user_id);

        CREATE TABLE IF NOT EXISTS cancellation_requests (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          user_id TEXT NOT NULL REFERENCES users(id),
          reason TEXT NOT NULL,
          comments TEXT,
          status TEXT NOT NULL DEFAULT 'requested',
          reviewed_by TEXT REFERENCES users(id),
          review_notes TEXT,
          reviewed_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_cancel_req_order ON cancellation_requests(order_id);

        CREATE TABLE IF NOT EXISTS return_requests (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          user_id TEXT NOT NULL REFERENCES users(id),
          reason TEXT NOT NULL,
          comments TEXT,
          evidence_images TEXT,
          status TEXT NOT NULL DEFAULT 'requested',
          inspection_notes TEXT,
          inspection_passed INTEGER,
          reviewed_by TEXT REFERENCES users(id),
          reviewed_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_return_req_order ON return_requests(order_id);

        CREATE TABLE IF NOT EXISTS return_items (
          id TEXT PRIMARY KEY,
          return_request_id TEXT NOT NULL REFERENCES return_requests(id) ON DELETE CASCADE,
          order_item_id TEXT NOT NULL REFERENCES order_items(id),
          quantity INTEGER NOT NULL DEFAULT 1,
          condition_note TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_return_items_req ON return_items(return_request_id);

        CREATE TABLE IF NOT EXISTS refunds (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES orders(id),
          return_request_id TEXT REFERENCES return_requests(id),
          cancellation_request_id TEXT REFERENCES cancellation_requests(id),
          user_id TEXT NOT NULL REFERENCES users(id),
          amount REAL NOT NULL,
          method TEXT NOT NULL DEFAULT 'original_payment',
          status TEXT NOT NULL DEFAULT 'requested',
          gateway_refund_id TEXT,
          processed_by TEXT REFERENCES users(id),
          notes TEXT,
          processed_at TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_refunds_order ON refunds(order_id);

        CREATE TABLE IF NOT EXISTS exchange_requests (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES orders(id),
          user_id TEXT NOT NULL REFERENCES users(id),
          original_order_item_id TEXT NOT NULL REFERENCES order_items(id),
          requested_product_id TEXT NOT NULL REFERENCES products(id),
          requested_variant_id TEXT REFERENCES product_variants(id),
          reason TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'requested',
          price_difference REAL NOT NULL DEFAULT 0,
          reviewed_by TEXT REFERENCES users(id),
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_exchange_req_order ON exchange_requests(order_id);

        CREATE TABLE IF NOT EXISTS coupons (
          id TEXT PRIMARY KEY,
          code TEXT NOT NULL UNIQUE,
          description TEXT,
          discount_type TEXT NOT NULL DEFAULT 'percent',
          discount_value REAL NOT NULL,
          min_order_amount REAL NOT NULL DEFAULT 0,
          max_discount_amount REAL,
          usage_limit INTEGER,
          used_count INTEGER NOT NULL DEFAULT 0,
          starts_at TEXT,
          expires_at TEXT,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS promotions (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          subtitle TEXT,
          badge_text TEXT,
          discount_percent REAL DEFAULT 0,
          target_type TEXT DEFAULT 'all',
          target_id TEXT,
          starts_at TEXT,
          expires_at TEXT,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS reviews (
          id TEXT PRIMARY KEY,
          product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          rating INTEGER NOT NULL,
          title TEXT,
          comment TEXT NOT NULL,
          is_verified_purchase INTEGER NOT NULL DEFAULT 0,
          is_approved INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);

        CREATE TABLE IF NOT EXISTS support_tickets (
          id TEXT PRIMARY KEY,
          ticket_number TEXT NOT NULL UNIQUE,
          user_id TEXT NOT NULL REFERENCES users(id),
          order_id TEXT REFERENCES orders(id),
          assigned_to TEXT REFERENCES users(id),
          subject TEXT NOT NULL,
          description TEXT NOT NULL,
          priority TEXT NOT NULL DEFAULT 'medium',
          status TEXT NOT NULL DEFAULT 'open',
          messages_json TEXT DEFAULT '[]',
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_tickets_user ON support_tickets(user_id);

        CREATE TABLE IF NOT EXISTS notifications (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          channel TEXT NOT NULL DEFAULT 'in_app',
          event TEXT NOT NULL,
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          data_json TEXT,
          is_read INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

        CREATE TABLE IF NOT EXISTS notification_templates (
          id TEXT PRIMARY KEY,
          event TEXT NOT NULL,
          channel TEXT NOT NULL,
          subject TEXT,
          body_template TEXT NOT NULL,
          is_active INTEGER NOT NULL DEFAULT 1,
          updated_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE(event, channel)
        );

        CREATE TABLE IF NOT EXISTS cms_pages (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          content TEXT NOT NULL,
          seo_title TEXT,
          seo_description TEXT,
          is_published INTEGER NOT NULL DEFAULT 1,
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS homepage_sections (
          id TEXT PRIMARY KEY,
          section_key TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL,
          subtitle TEXT,
          config_json TEXT NOT NULL DEFAULT '{}',
          display_order INTEGER NOT NULL DEFAULT 0,
          is_active INTEGER NOT NULL DEFAULT 1,
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS banners (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          subtitle TEXT,
          image_url TEXT NOT NULL,
          mobile_image_url TEXT,
          cta_text TEXT,
          cta_link TEXT,
          placement TEXT NOT NULL DEFAULT 'hero',
          display_order INTEGER NOT NULL DEFAULT 0,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS seo_metadata (
          id TEXT PRIMARY KEY,
          path TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          focus_keyword TEXT,
          secondary_keywords TEXT,
          canonical_url TEXT,
          og_image_url TEXT,
          no_index INTEGER NOT NULL DEFAULT 0,
          schema_json TEXT,
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS redirects (
          id TEXT PRIMARY KEY,
          from_path TEXT NOT NULL UNIQUE,
          to_path TEXT NOT NULL,
          status_code INTEGER NOT NULL DEFAULT 301,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS audit_logs (
          id TEXT PRIMARY KEY,
          user_id TEXT REFERENCES users(id),
          action TEXT NOT NULL,
          entity_type TEXT NOT NULL,
          entity_id TEXT,
          old_values_json TEXT,
          new_values_json TEXT,
          ip_address TEXT,
          user_agent TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_logs(user_id);
        CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity_type, entity_id);

        CREATE TABLE IF NOT EXISTS settings (
          id TEXT PRIMARY KEY,
          key TEXT NOT NULL UNIQUE,
          value TEXT NOT NULL,
          "group" TEXT NOT NULL DEFAULT 'general',
          is_public INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
      `,
    },
  ];

  const insertMigration = sqlite.prepare('INSERT INTO _migrations (name) VALUES (?)');
  for (const m of migrations) {
    if (!applied.has(m.name)) {
      sqlite.transaction(() => {
        sqlite.exec(m.sql);
        insertMigration.run(m.name);
      })();
      console.log(`Applied migration: ${m.name}`);
    }
  }
}

if (require.main === module) {
  runMigrations();
  console.log('All migrations completed.');
}
