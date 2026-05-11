// ============================================================
//  SHOP CONFIGURATION — Edit everything here
// ============================================================

const SHOP_CONFIG = {

  // ── Site Info ────────────────────────────────────────────
  siteName: "VaultTrade",
  siteTagline: "Premium In-Game Items Marketplace",
  siteLogo: "⚡", // emoji or swap with an <img> tag in index.html

  // ── Discord Webhook ──────────────────────────────────────
  // Paste your Discord webhook URL below
  discordWebhook: "https://discord.com/api/webhooks/YOUR_WEBHOOK_ID/YOUR_WEBHOOK_TOKEN",

  // ── Currency ─────────────────────────────────────────────
  currency: "$",
  currencyCode: "USD",

  // ── Payment ──────────────────────────────────────────────
  // "bitcoin" — show BTC address + QR code + live USD→BTC rate
  // "stripe"  — redirect to Stripe Payment Links per product
  paymentMethod: "bitcoin", // "bitcoin" | "stripe"

  // ── Bitcoin Settings (used when paymentMethod = "bitcoin") ─
  bitcoin: {
    // YOUR Bitcoin wallet address — replace with your own BTC address
    address: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",

    // How many minutes the buyer has to send BTC before the order expires
    timeoutMinutes: 30,
  },

  // If paymentMethod = "stripe", set your Stripe payment links per product
  // (each product can have its own stripeLink)

  // ── Categories (Games) ───────────────────────────────────
  // Add as many categories as you want.
  // Each category = one game. Each has its own products array (up to 50+).

  categories: [

    // ══════════════════════════════════════════════
    //  CATEGORY 1 — Blox Fruits
    // ══════════════════════════════════════════════
    {
      id: "blox-fruits",
      name: "Blox Fruits",
      icon: "🍍",
      description: "Top-tier fruits, raid carries, and account boosts for Blox Fruits.",
      banner: "linear-gradient(135deg, #f97316 0%, #dc2626 100%)",
      products: [
        {
          id: "bf-dragon",
          name: "Dragon Fruit",
          price: 4.99,
          originalPrice: 7.99,
          description: "The strongest transformation fruit in Blox Fruits. Includes Dragon Talon moves unlock assist.",
          image: "https://placehold.co/400x300/f97316/fff?text=Dragon+Fruit",
          badge: "Best Seller",
          stock: 12,
          stripeLink: "" // add stripe link if using stripe
        },
        {
          id: "bf-leopard",
          name: "Leopard Fruit",
          price: 6.99,
          originalPrice: null,
          description: "Rarest fruit in the game. Insane speed and combat capabilities.",
          image: "https://placehold.co/400x300/7c3aed/fff?text=Leopard+Fruit",
          badge: "Rare",
          stock: 3,
          stripeLink: ""
        },
        {
          id: "bf-dark",
          name: "Dark Fruit (Awakened)",
          price: 2.49,
          originalPrice: null,
          description: "Fully awakened Dark fruit with all moves unlocked. Great for grinding.",
          image: "https://placehold.co/400x300/1e1b4b/fff?text=Dark+Fruit",
          badge: null,
          stock: 20,
          stripeLink: ""
        },
        {
          id: "bf-raid-carry",
          name: "Raid Carry (x5)",
          price: 3.99,
          originalPrice: null,
          description: "5 completed raid carries of your choice. Fast delivery, experienced team.",
          image: "https://placehold.co/400x300/059669/fff?text=Raid+Carry",
          badge: "Service",
          stock: 999,
          stripeLink: ""
        },
        {
          id: "bf-buddy",
          name: "Mastery Boost (1-2500)",
          price: 8.99,
          originalPrice: 12.99,
          description: "We level your mastery from 1 to 2500 on any weapon or fruit.",
          image: "https://placehold.co/400x300/0ea5e9/fff?text=Mastery+Boost",
          badge: "Sale",
          stock: 50,
          stripeLink: ""
        }
        // Add more Blox Fruits products here (up to 50+)
      ]
    },

    // ══════════════════════════════════════════════
    //  CATEGORY 2 — Adopt Me
    // ══════════════════════════════════════════════
    {
      id: "adopt-me",
      name: "Adopt Me",
      icon: "🐾",
      description: "Legendary pets, neons, mega-neons, and rare eggs for Adopt Me.",
      banner: "linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)",
      products: [
        {
          id: "am-shadow-dragon",
          name: "Shadow Dragon",
          price: 9.99,
          originalPrice: 14.99,
          description: "One of the most iconic and sought-after pets in Adopt Me. Full-grown.",
          image: "https://placehold.co/400x300/1e1b4b/fff?text=Shadow+Dragon",
          badge: "Hot",
          stock: 5,
          stripeLink: ""
        },
        {
          id: "am-bat-dragon",
          name: "Bat Dragon",
          price: 7.99,
          originalPrice: null,
          description: "Halloween limited legendary pet. Full-grown and ready to trade.",
          image: "https://placehold.co/400x300/7c3aed/fff?text=Bat+Dragon",
          badge: "Limited",
          stock: 4,
          stripeLink: ""
        },
        {
          id: "am-neon-unicorn",
          name: "Neon Unicorn",
          price: 2.99,
          originalPrice: null,
          description: "Fully grown Neon Unicorn. Glowing and gorgeous.",
          image: "https://placehold.co/400x300/ec4899/fff?text=Neon+Unicorn",
          badge: null,
          stock: 15,
          stripeLink: ""
        }
        // Add more Adopt Me products here
      ]
    },

    // ══════════════════════════════════════════════
    //  CATEGORY 3 — Arsenal
    // ══════════════════════════════════════════════
    {
      id: "arsenal",
      name: "Arsenal",
      icon: "🔫",
      description: "Exclusive skins, coins, and unlock services for Arsenal.",
      banner: "linear-gradient(135deg, #64748b 0%, #0f172a 100%)",
      products: [
        {
          id: "ar-skin-bundle",
          name: "Legendary Skin Bundle",
          price: 3.99,
          originalPrice: null,
          description: "Bundle of 3 rare legendary weapon skins. Delivered via trade.",
          image: "https://placehold.co/400x300/475569/fff?text=Skin+Bundle",
          badge: "Bundle",
          stock: 30,
          stripeLink: ""
        },
        {
          id: "ar-coins",
          name: "10,000 Arsenal Coins",
          price: 1.99,
          originalPrice: null,
          description: "Quick and safe 10k coin delivery for Arsenal.",
          image: "https://placehold.co/400x300/f59e0b/fff?text=10k+Coins",
          badge: null,
          stock: 999,
          stripeLink: ""
        }
        // Add more Arsenal products here
      ]
    },

    // ══════════════════════════════════════════════
    //  CATEGORY 4 — Murder Mystery 2
    // ══════════════════════════════════════════════
    {
      id: "mm2",
      name: "Murder Mystery 2",
      icon: "🗡️",
      description: "Godly knives, rare chroma weapons, and coin packages for MM2.",
      banner: "linear-gradient(135deg, #dc2626 0%, #7f1d1d 100%)",
      products: [
        {
          id: "mm2-chroma-luger",
          name: "Chroma Luger",
          price: 5.99,
          originalPrice: 8.99,
          description: "One of the most valuable guns in MM2. Safe and fast delivery.",
          image: "https://placehold.co/400x300/dc2626/fff?text=Chroma+Luger",
          badge: "Top Tier",
          stock: 7,
          stripeLink: ""
        },
        {
          id: "mm2-godly-knife",
          name: "Godly Knife Pack (x3)",
          price: 4.49,
          originalPrice: null,
          description: "3 random godly knives delivered to your account.",
          image: "https://placehold.co/400x300/7f1d1d/fff?text=Godly+Pack",
          badge: null,
          stock: 20,
          stripeLink: ""
        }
        // Add more MM2 products here
      ]
    }

    // ══════════════════════════════════════════════
    //  ADD MORE CATEGORIES BELOW ↓
    //  Copy the block above and fill in your details
    // ══════════════════════════════════════════════

  ] // end categories

}; // end SHOP_CONFIG