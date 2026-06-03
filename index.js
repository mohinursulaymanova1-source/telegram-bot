const TelegramBot = require("node-telegram-bot-api");

const token = "8891944464:AAGl7FBMUbz_Rh72aPU9Ir96hOGTaszJE8c";
const ADMIN_CHAT_ID = "YOUR_ADMIN_CHAT_ID"; // O'z admin chat ID sini yozing

const bot = new TelegramBot(token, { polling: true });

// ─── MENU ────────────────────────────────────────────────────────────────────
const categories = {
  "🍔 Burgerlar": [
    { id: 1, name: "Classic Burger", emoji: "🍔", price: 25000, desc: "Mol go'shti, salat, pomidor, sous" },
    { id: 2, name: "Double Burger", emoji: "🍔", price: 38000, desc: "2x mol go'shti, pishloq, sous" },
    { id: 3, name: "Chicken Burger", emoji: "🍗", price: 28000, desc: "Tovuq filesi, salat, mayo" },
    { id: 4, name: "Veggie Burger", emoji: "🥗", price: 22000, desc: "Sabzavotli, pishloqli" },
  ],
  "🍕 Pizzalar": [
    { id: 5, name: "Margarita", emoji: "🍕", price: 45000, desc: "Tomat sous, mozzarella, baziliq" },
    { id: 6, name: "Pepperoni", emoji: "🍕", price: 55000, desc: "Pepperoni, mozzarella" },
    { id: 7, name: "BBQ Chicken", emoji: "🍕", price: 58000, desc: "Tovuq, BBQ sous, qo'ng'ir piyoz" },
    { id: 8, name: "4 Cheese", emoji: "🧀", price: 60000, desc: "To'rt xil pishloq" },
  ],
  "🌮 Fastfood": [
    { id: 9, name: "Hot Dog", emoji: "🌭", price: 15000, desc: "Sosiska, gorchitsa, ketchup" },
    { id: 10, name: "Shawarma", emoji: "🌯", price: 30000, desc: "Tovuq, sabzavot, sous" },
    { id: 11, name: "French Fries (katta)", emoji: "🍟", price: 18000, desc: "Qovurilgan kartoshka" },
    { id: 12, name: "Nuggets x8", emoji: "🍗", price: 22000, desc: "8 ta tovuq nuggets" },
  ],
  "🥗 Salatlar": [
    { id: 13, name: "Cezar Salat", emoji: "🥗", price: 32000, desc: "Romaine, parmezan, krutonlar" },
    { id: 14, name: "Grek Salat", emoji: "🥗", price: 28000, desc: "Tomat, bodring, feta, zaytun" },
    { id: 15, name: "Olivier", emoji: "🥗", price: 25000, desc: "Klassik olivier salat" },
  ],
  "🥤 Ichimliklar": [
    { id: 16, name: "Cola 0.5L", emoji: "🥤", price: 8000, desc: "Sovuq Coca-Cola" },
    { id: 17, name: "Sprite 0.5L", emoji: "🥤", price: 8000, desc: "Sovuq Sprite" },
    { id: 18, name: "Limonod", emoji: "🍹", price: 12000, desc: "Uy limonadi, yangi siqilgan" },
    { id: 19, name: "Choy", emoji: "☕", price: 5000, desc: "Ko'k yoki qora choy" },
    { id: 20, name: "Kofe", emoji: "☕", price: 15000, desc: "Espresso / Americano" },
  ],
  "🍰 Desertlar": [
    { id: 21, name: "Tiramisu", emoji: "🍰", price: 35000, desc: "Italyan deserti" },
    { id: 22, name: "Shokoladli tort", emoji: "🎂", price: 28000, desc: "Bir bo'lak shokoladli tort" },
    { id: 23, name: "Dondurma", emoji: "🍦", price: 15000, desc: "Vanil yoki shokolad" },
  ],
};

const PROMO_CODES = {
  CHEGIRMA10: 10,
  YANGI20: 20,
  VIP30: 30,
};

// ─── STATE ────────────────────────────────────────────────────────────────────
const cart = {};           // { chatId: [{ ...item, qty }] }
const userState = {};      // { chatId: string }
const userProfiles = {};   // { chatId: { name, phone, address } }
const orders = {};         // { chatId: [order] }
const allOrders = {};      // { orderId: order }
let orderCounter = 1000;

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function mainKeyboard() {
  return {
    reply_markup: {
      keyboard: [
        ["📋 Menyu", "🛒 Savat"],
        ["📦 Buyurtmalarim", "⭐ Aksiya"],
        ["📍 Manzilimiz", "📞 Bog'lanish"],
        ["⚙️ Profil", "ℹ️ Haqida"],
      ],
      resize_keyboard: true,
    },
  };
}

function formatPrice(p) {
  return p.toLocaleString("uz-UZ") + " so'm";
}

function getCart(chatId) {
  if (!cart[chatId]) cart[chatId] = [];
  return cart[chatId];
}

function getOrders(chatId) {
  if (!orders[chatId]) orders[chatId] = [];
  return orders[chatId];
}

function cartTotal(chatId) {
  return getCart(chatId).reduce((s, i) => s + i.price * i.qty, 0);
}

function cartText(chatId) {
  const items = getCart(chatId);
  if (!items.length) return "🛒 Savat bo'sh";
  let text = "🛒 *Sizning savatingiz:*\n\n";
  items.forEach((it, i) => {
    text += `${i + 1}. ${it.emoji} ${it.name} x${it.qty} — ${formatPrice(it.price * it.qty)}\n`;
  });
  text += `\n💰 *Jami: ${formatPrice(cartTotal(chatId))}*`;
  return text;
}

function setState(chatId, state) {
  userState[chatId] = state;
}

function getState(chatId) {
  return userState[chatId] || null;
}

function clearState(chatId) {
  delete userState[chatId];
}

// ─── /start ───────────────────────────────────────────────────────────────────
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  const name = msg.from.first_name || "Mehmon";

  bot.sendMessage(
    chatId,
    `👋 Salom, *${name}*!\n\n🍽 *Lazzat Restaurant* botiga xush kelibsiz!\n\n` +
    `Biz sizga eng mazali taomlarni tez va qulay yetkazib beramiz 🚀\n\n` +
    `⏰ Ish vaqti: *10:00 — 23:00*\n` +
    `📍 Manzil: Toshkent sh., Mustaqillik ko'chasi 15`,
    { parse_mode: "Markdown", ...mainKeyboard() }
  );
});

// ─── MENYU ────────────────────────────────────────────────────────────────────
bot.onText(/📋 Menyu/, (msg) => {
  const buttons = Object.keys(categories).map((cat) => [{ text: cat }]);
  bot.sendMessage(msg.chat.id, "📋 *Kategoriyani tanlang:*", {
    parse_mode: "Markdown",
    reply_markup: {
      keyboard: [...buttons, [{ text: "🏠 Bosh sahifa" }]],
      resize_keyboard: true,
    },
  });
});

// Kategoriya tanlanganda
Object.keys(categories).forEach((cat) => {
  bot.onText(new RegExp(escapeRegex(cat)), (msg) => {
    const chatId = msg.chat.id;
    const items = categories[cat];
    const buttons = items.map((item) => [
      { text: `${item.emoji} ${item.name} — ${formatPrice(item.price)}` },
    ]);
    bot.sendMessage(chatId, `${cat} *menyusi:*`, {
      parse_mode: "Markdown",
      reply_markup: {
        keyboard: [...buttons, [{ text: "📋 Menyu" }, { text: "🏠 Bosh sahifa" }]],
        resize_keyboard: true,
      },
    });
  });
});

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ─── UNIVERSAL MESSAGE HANDLER ────────────────────────────────────────────────
bot.on("message", (msg) => {
  if (!msg.text) return;
  const chatId = msg.chat.id;
  const text = msg.text.trim();
  const state = getState(chatId);

  // State machine handlers
  if (state === "awaiting_phone") {
    if (msg.contact) {
      savePhone(chatId, msg.contact.phone_number);
    } else if (/^\+?[\d\s\-]{9,13}$/.test(text)) {
      savePhone(chatId, text);
    } else {
      bot.sendMessage(chatId, "❗ Iltimos, to'g'ri telefon raqam kiriting yoki tugmani bosing.");
    }
    return;
  }

  if (state === "awaiting_address") {
    if (!userProfiles[chatId]) userProfiles[chatId] = {};
    userProfiles[chatId].address = text;
    clearState(chatId);
    bot.sendMessage(chatId, `✅ Manzil saqlandi: *${text}*`, { parse_mode: "Markdown", ...mainKeyboard() });
    return;
  }

  if (state === "awaiting_promo") {
    const discount = PROMO_CODES[text.toUpperCase()];
    clearState(chatId);
    if (discount) {
      if (!cart[chatId]) cart[chatId] = [];
      cart[chatId]._promo = { code: text.toUpperCase(), discount };
      const total = cartTotal(chatId);
      const discountAmount = Math.floor(total * discount / 100);
      bot.sendMessage(chatId,
        `🎉 Promo kod qabul qilindi!\n*-${discount}%* chegirma qo'llanildi.\n` +
        `Chegirma: -${formatPrice(discountAmount)}\n` +
        `*Yangi narx: ${formatPrice(total - discountAmount)}*`,
        { parse_mode: "Markdown", ...mainKeyboard() }
      );
    } else {
      bot.sendMessage(chatId, "❌ Noto'g'ri promo kod. Qayta urinib ko'ring.", mainKeyboard());
    }
    return;
  }

  if (state === "awaiting_feedback") {
    clearState(chatId);
    const adminMsg = `💬 *Yangi fikr:*\n\nFoydalanuvchi: ${msg.from.first_name} (${chatId})\n\n${text}`;
    bot.sendMessage(ADMIN_CHAT_ID, adminMsg, { parse_mode: "Markdown" }).catch(() => {});
    bot.sendMessage(chatId, "✅ Fikringiz uchun rahmat! Tez orada ko'rib chiqamiz.", mainKeyboard());
    return;
  }

  if (state === "awaiting_order_name") {
    if (!userProfiles[chatId]) userProfiles[chatId] = {};
    userProfiles[chatId].name = text;
    clearState(chatId);
    bot.sendMessage(chatId, `✅ Ismingiz saqlandi: *${text}*`, { parse_mode: "Markdown", ...mainKeyboard() });
    return;
  }

  // Menu item selection
  const allItems = Object.values(categories).flat();
  const item = allItems.find((m) => text.includes(m.name));
  if (item) {
    addToCart(chatId, item);
    return;
  }
});

function savePhone(chatId, phone) {
  if (!userProfiles[chatId]) userProfiles[chatId] = {};
  userProfiles[chatId].phone = phone;
  clearState(chatId);
  bot.sendMessage(chatId, `✅ Telefon saqlandi: *${phone}*`, { parse_mode: "Markdown", ...mainKeyboard() });
}

function addToCart(chatId, item) {
  const userCart = getCart(chatId);
  const existing = userCart.find((i) => i.id === item.id);
  if (existing) {
    existing.qty += 1;
    bot.sendMessage(chatId,
      `✅ *${item.name}* x${existing.qty} — savatchada\n💰 ${formatPrice(item.price * existing.qty)}`,
      {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [[
            { text: "🛒 Savatni ko'rish", callback_data: "view_cart" },
            { text: "➕ Yana qo'sh", callback_data: `add_${item.id}` },
          ]],
        },
      }
    );
  } else {
    userCart.push({ ...item, qty: 1 });
    bot.sendMessage(chatId,
      `✅ *${item.emoji} ${item.name}* savatga qo'shildi!\n📝 ${item.desc}\n💰 ${formatPrice(item.price)}`,
      {
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [[
            { text: "🛒 Savatni ko'rish", callback_data: "view_cart" },
            { text: "➕ Yana qo'sh", callback_data: `add_${item.id}` },
          ]],
        },
      }
    );
  }
}

// ─── SAVAT ────────────────────────────────────────────────────────────────────
bot.onText(/🛒 Savat/, (msg) => {
  showCart(msg.chat.id);
});

function showCart(chatId) {
  const items = getCart(chatId);
  if (!items.length) {
    return bot.sendMessage(chatId, "🛒 Savat bo'sh.\n\n📋 Menyu bo'limiga o'ting va taom tanlang!", mainKeyboard());
  }

  const promo = items._promo;
  let total = cartTotal(chatId);
  let discountAmount = 0;
  let promoText = "";
  if (promo) {
    discountAmount = Math.floor(total * promo.discount / 100);
    total -= discountAmount;
    promoText = `\n🎟 Promo: *${promo.code}* (-${promo.discount}%)\n💸 Chegirma: -${formatPrice(discountAmount)}`;
  }

  const text = cartText(chatId) + promoText + (promo ? `\n✅ *To'lov: ${formatPrice(total)}*` : "");

  bot.sendMessage(chatId, text, {
    parse_mode: "Markdown",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "✅ Buyurtma berish", callback_data: "checkout" },
          { text: "🎟 Promo kod", callback_data: "promo" },
        ],
        [
          { text: "➕ Taom qo'shish", callback_data: "add_more" },
          { text: "🗑 Tozalash", callback_data: "clear_cart" },
        ],
      ],
    },
  });
}

// ─── BUYURTMALARIM ────────────────────────────────────────────────────────────
bot.onText(/📦 Buyurtmalarim/, (msg) => {
  const chatId = msg.chat.id;
  const userOrders = getOrders(chatId);
  if (!userOrders.length) {
    return bot.sendMessage(chatId, "📦 Hali buyurtma bermadingiz.", mainKeyboard());
  }
  let text = "📦 *Buyurtmalar tarixi:*\n\n";
  userOrders.slice(-5).reverse().forEach((order) => {
    const statusEmoji = { pending: "⏳", accepted: "✅", cooking: "👨‍🍳", delivered: "🚀", done: "✔️" };
    text += `*#${order.id}* — ${statusEmoji[order.status] || "⏳"} ${order.statusText}\n`;
    text += `📅 ${order.date}\n`;
    text += `💰 ${formatPrice(order.total)}\n\n`;
  });
  bot.sendMessage(chatId, text, { parse_mode: "Markdown", ...mainKeyboard() });
});

// ─── AKSIYA ──────────────────────────────────────────────────────────────────
bot.onText(/⭐ Aksiya/, (msg) => {
  const text =
    `🎉 *Bizning aksiyalar:*\n\n` +
    `🏷 *CHEGIRMA10* — 10% chegirma\n` +
    `🏷 *YANGI20* — Yangi mijozlar uchun 20%\n` +
    `🏷 *VIP30* — VIP mijozlar uchun 30%\n\n` +
    `💡 Promo kodni savatda "🎟 Promo kod" tugmasi orqali kiriting!\n\n` +
    `📢 *Bugungi taklif:*\n` +
    `🍔 Burger + 🍟 Fri + 🥤 Cola = atigi *45,000 so'm!*\n\n` +
    `⏰ Aksiya har kuni 12:00–14:00 va 18:00–20:00`;
  bot.sendMessage(msg.chat.id, text, { parse_mode: "Markdown", ...mainKeyboard() });
});

// ─── MANZIL ───────────────────────────────────────────────────────────────────
bot.onText(/📍 Manzilimiz/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId,
    `📍 *Lazzat Restaurant*\n\n` +
    `🏠 Manzil: Toshkent sh., Mustaqillik ko'chasi 15\n` +
    `🚇 Metro: Mustaqillik maydoni (5 daqiqa piyoda)\n` +
    `⏰ Ish vaqti: 10:00 — 23:00 (har kuni)\n\n` +
    `🗺 Xarita:`,
    { parse_mode: "Markdown" }
  );
  // Joylashuv (Toshkent markaziy koordinata)
  bot.sendLocation(chatId, 41.2995, 69.2401);
});

// ─── BOG'LANISH ───────────────────────────────────────────────────────────────
bot.onText(/📞 Bog'lanish/, (msg) => {
  bot.sendMessage(msg.chat.id,
    `📞 *Bog'lanish:*\n\n` +
    `📱 Telefon: *+998 71 123-45-67*\n` +
    `📱 Yetkazib berish: *+998 90 123-45-67*\n` +
    `📧 Email: info@lazzat.uz\n` +
    `💬 Telegram: @lazzat_restaurant\n` +
    `📸 Instagram: @lazzat_uz\n\n` +
    `🕐 Qo'ng'iroq vaqti: 10:00 — 23:00`,
    {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [[
          { text: "💬 Fikr bildirish", callback_data: "feedback" },
          { text: "📞 Qo'ng'iroq", url: "tel:+998711234567" },
        ]],
      },
    }
  );
});

// ─── PROFIL ───────────────────────────────────────────────────────────────────
bot.onText(/⚙️ Profil/, (msg) => {
  const chatId = msg.chat.id;
  const profile = userProfiles[chatId] || {};
  const text =
    `👤 *Profil:*\n\n` +
    `👤 Ism: ${profile.name || "—"}\n` +
    `📱 Telefon: ${profile.phone || "—"}\n` +
    `📍 Manzil: ${profile.address || "—"}\n` +
    `📦 Buyurtmalar: ${getOrders(chatId).length} ta`;
  bot.sendMessage(chatId, text, {
    parse_mode: "Markdown",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "✏️ Ism o'zgartirish", callback_data: "edit_name" },
          { text: "📱 Telefon", callback_data: "edit_phone" },
        ],
        [{ text: "📍 Manzil", callback_data: "edit_address" }],
      ],
    },
  });
});

// ─── HAQIDA ───────────────────────────────────────────────────────────────────
bot.onText(/ℹ️ Haqida/, (msg) => {
  bot.sendMessage(msg.chat.id,
    `🍽 *Lazzat Restaurant haqida:*\n\n` +
    `Biz 2015-yildan beri Toshkentning eng mazali taomlarini taqdim etib kelmoqdamiz.\n\n` +
    `✅ Faqat yangi mahsulotlar\n` +
    `✅ Tajribali oshpazlar\n` +
    `✅ Tez yetkazib berish (30-60 daqiqa)\n` +
    `✅ Qulay narxlar\n` +
    `✅ Minimal buyurtma: 20,000 so'm\n\n` +
    `🚀 *Yetkazib berish:*\n` +
    `• Toshkent ichida: *10,000 so'm*\n` +
    `• 50,000 so'mdan yuqori buyurtmalarda — *bepul!*\n\n` +
    `💳 *To'lov usullari:*\n` +
    `💵 Naqd | 💳 Karta | 📱 Click | 📱 Payme`,
    { parse_mode: "Markdown", ...mainKeyboard() }
  );
});

// ─── BOSH SAHIFA ──────────────────────────────────────────────────────────────
bot.onText(/🏠 Bosh sahifa/, (msg) => {
  bot.sendMessage(msg.chat.id, "🏠 Asosiy menyu", mainKeyboard());
});

// ─── CALLBACK QUERIES ─────────────────────────────────────────────────────────
bot.on("callback_query", async (query) => {
  const chatId = query.message.chat.id;
  const data = query.data;

  bot.answerCallbackQuery(query.id);

  if (data === "view_cart") {
    showCart(chatId);
    return;
  }

  if (data === "add_more") {
    bot.sendMessage(chatId, "📋 Qaysi kategoriyadan qo'shmoqchisiz?", {
      reply_markup: {
        keyboard: [...Object.keys(categories).map((c) => [c]), [{ text: "🏠 Bosh sahifa" }]],
        resize_keyboard: true,
      },
    });
    return;
  }

  if (data.startsWith("add_")) {
    const id = parseInt(data.split("_")[1]);
    const item = Object.values(categories).flat().find((i) => i.id === id);
    if (item) addToCart(chatId, item);
    return;
  }

  if (data === "clear_cart") {
    cart[chatId] = [];
    bot.sendMessage(chatId, "🗑 Savat tozalandi.", mainKeyboard());
    return;
  }

  if (data === "promo") {
    setState(chatId, "awaiting_promo");
    bot.sendMessage(chatId, "🎟 Promo kodingizni kiriting:", {
      reply_markup: { force_reply: true },
    });
    return;
  }

  if (data === "checkout") {
    const items = getCart(chatId);
    if (!items.length) {
      bot.sendMessage(chatId, "🛒 Savat bo'sh!");
      return;
    }
    // Yetkazib berish turini tanlash
    bot.sendMessage(chatId, "🚚 *Yetkazib berish turini tanlang:*", {
      parse_mode: "Markdown",
      reply_markup: {
        inline_keyboard: [
          [
            { text: "🚚 Yetkazib berish", callback_data: "delivery" },
            { text: "🏃 Olib ketish", callback_data: "pickup" },
          ],
        ],
      },
    });
    return;
  }

  if (data === "delivery" || data === "pickup") {
    const profile = userProfiles[chatId] || {};
    if (data === "delivery") {
      if (!profile.phone) {
        setState(chatId, "awaiting_phone");
        bot.sendMessage(chatId, "📱 Telefon raqamingizni kiriting (buyurtma tasdiqlash uchun):", {
          reply_markup: {
            keyboard: [[{ text: "📱 Raqamni ulashish", request_contact: true }]],
            resize_keyboard: true,
          },
        });
      } else {
        if (!profile.address) {
          setState(chatId, "awaiting_address");
          bot.sendMessage(chatId, "📍 Yetkazib berish manzilini kiriting:", { reply_markup: { force_reply: true } });
        } else {
          askPayment(chatId, "delivery");
        }
      }
    } else {
      askPayment(chatId, "pickup");
    }
    return;
  }

  if (data.startsWith("pay_")) {
    const parts = data.split("_");
    const payMethod = parts[1];
    const deliveryType = parts[2];
    placeOrder(chatId, payMethod, deliveryType);
    return;
  }

  if (data === "feedback") {
    setState(chatId, "awaiting_feedback");
    bot.sendMessage(chatId, "💬 Fikr yoki taklifingizni yozing:", { reply_markup: { force_reply: true } });
    return;
  }

  if (data === "edit_name") {
    setState(chatId, "awaiting_order_name");
    bot.sendMessage(chatId, "✏️ Ismingizni kiriting:", { reply_markup: { force_reply: true } });
    return;
  }

  if (data === "edit_phone") {
    setState(chatId, "awaiting_phone");
    bot.sendMessage(chatId, "📱 Yangi telefon raqamingizni kiriting:", {
      reply_markup: {
        keyboard: [[{ text: "📱 Raqamni ulashish", request_contact: true }]],
        resize_keyboard: true,
      },
    });
    return;
  }

  if (data === "edit_address") {
    setState(chatId, "awaiting_address");
    bot.sendMessage(chatId, "📍 Yangi manzilingizni kiriting:", { reply_markup: { force_reply: true } });
    return;
  }

  // Admin: order status update
  if (data.startsWith("status_")) {
    const parts = data.split("_");
    const orderId = parts[1];
    const newStatus = parts[2];
    const statusMap = { accepted: "✅ Qabul qilindi", cooking: "👨‍🍳 Tayyorlanmoqda", delivered: "🚀 Yo'lda", done: "✔️ Yetkazildi" };
    const order = allOrders[orderId];
    if (order) {
      order.status = newStatus;
      order.statusText = statusMap[newStatus];
      bot.sendMessage(order.chatId,
        `📦 *Buyurtma #${orderId} yangilandi!*\n\n${statusMap[newStatus]}`,
        { parse_mode: "Markdown" }
      );
      bot.editMessageReplyMarkup({
        inline_keyboard: remainingStatusButtons(orderId, newStatus),
      }, { chat_id: chatId, message_id: query.message.message_id });
    }
    return;
  }
});

// ─── TO'LOV TANLASH ───────────────────────────────────────────────────────────
function askPayment(chatId, deliveryType) {
  bot.sendMessage(chatId, "💳 *To'lov usulini tanlang:*", {
    parse_mode: "Markdown",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "💵 Naqd pul", callback_data: `pay_cash_${deliveryType}` },
          { text: "💳 Plastik karta", callback_data: `pay_card_${deliveryType}` },
        ],
        [
          { text: "📱 Click", callback_data: `pay_click_${deliveryType}` },
          { text: "📱 Payme", callback_data: `pay_payme_${deliveryType}` },
        ],
      ],
    },
  });
}

// ─── BUYURTMA BERISH ──────────────────────────────────────────────────────────
function placeOrder(chatId, payMethod, deliveryType) {
  const items = getCart(chatId);
  if (!items.length) return;

  const profile = userProfiles[chatId] || {};
  const promo = items._promo;
  let total = cartTotal(chatId);
  let discountAmount = 0;
  if (promo) {
    discountAmount = Math.floor(total * promo.discount / 100);
    total -= discountAmount;
  }

  const deliveryFee = deliveryType === "delivery" && total < 50000 ? 10000 : 0;
  const finalTotal = total + deliveryFee;

  const orderId = ++orderCounter;
  const now = new Date();
  const date = `${now.getDate().toString().padStart(2,"0")}.${(now.getMonth()+1).toString().padStart(2,"0")}.${now.getFullYear()} ${now.getHours().toString().padStart(2,"0")}:${now.getMinutes().toString().padStart(2,"0")}`;

  const payNames = { cash: "💵 Naqd", card: "💳 Karta", click: "📱 Click", payme: "📱 Payme" };

  const order = {
    id: orderId,
    chatId,
    items: [...items],
    total: finalTotal,
    status: "pending",
    statusText: "⏳ Kutilmoqda",
    date,
    deliveryType,
    payMethod,
    profile: { ...profile },
    promo,
  };

  allOrders[orderId] = order;
  getOrders(chatId).push(order);
  cart[chatId] = [];

  // Foydalanuvchiga
  let receipt =
    `🎉 *Buyurtma #${orderId} qabul qilindi!*\n\n` +
    `📅 Sana: ${date}\n` +
    `📦 Tur: ${deliveryType === "delivery" ? "🚚 Yetkazib berish" : "🏃 Olib ketish"}\n` +
    `💳 To'lov: ${payNames[payMethod]}\n`;

  if (profile.address && deliveryType === "delivery") {
    receipt += `📍 Manzil: ${profile.address}\n`;
  }

  receipt += `\n*Tarkib:*\n`;
  order.items.forEach((it) => {
    receipt += `• ${it.emoji} ${it.name} x${it.qty} — ${formatPrice(it.price * it.qty)}\n`;
  });

  if (promo) {
    receipt += `\n🎟 Promo (-${promo.discount}%): -${formatPrice(discountAmount)}\n`;
  }
  if (deliveryFee) {
    receipt += `🚚 Yetkazib berish: ${formatPrice(deliveryFee)}\n`;
  }
  receipt += `\n💰 *Jami: ${formatPrice(finalTotal)}*\n\n`;
  receipt += deliveryType === "delivery"
    ? `⏰ Taxminiy vaqt: *30–60 daqiqa*`
    : `⏰ Tayyor bo'lish vaqti: *20–30 daqiqa*`;

  bot.sendMessage(chatId, receipt, { parse_mode: "Markdown", ...mainKeyboard() });

  // Adminga
  let adminMsg =
    `🔔 *YANGI BUYURTMA #${orderId}*\n\n` +
    `👤 Foydalanuvchi: ${chatId}\n` +
    `📱 Tel: ${profile.phone || "—"}\n` +
    `📍 Manzil: ${profile.address || "—"}\n` +
    `📦 Tur: ${deliveryType === "delivery" ? "Yetkazib berish" : "Olib ketish"}\n` +
    `💳 To'lov: ${payNames[payMethod]}\n\n` +
    `*Buyurtma:*\n`;
  order.items.forEach((it) => {
    adminMsg += `• ${it.name} x${it.qty} — ${formatPrice(it.price * it.qty)}\n`;
  });
  adminMsg += `\n💰 *Jami: ${formatPrice(finalTotal)}*`;

  bot.sendMessage(ADMIN_CHAT_ID, adminMsg, {
    parse_mode: "Markdown",
    reply_markup: {
      inline_keyboard: [adminStatusButtons(orderId)],
    },
  }).catch(() => {});
}

function adminStatusButtons(orderId) {
  return [
    { text: "✅ Qabul", callback_data: `status_${orderId}_accepted` },
    { text: "👨‍🍳 Pishirmoqda", callback_data: `status_${orderId}_cooking` },
    { text: "🚀 Yo'lda", callback_data: `status_${orderId}_delivered` },
    { text: "✔️ Yetkazildi", callback_data: `status_${orderId}_done` },
  ];
}

function remainingStatusButtons(orderId, currentStatus) {
  const all = ["accepted", "cooking", "delivered", "done"];
  const names = { accepted: "✅ Qabul", cooking: "👨‍🍳 Pishirmoqda", delivered: "🚀 Yo'lda", done: "✔️ Yetkazildi" };
  const remaining = all.filter((s) => s !== currentStatus);
  return [remaining.map((s) => ({ text: names[s], callback_data: `status_${orderId}_${s}` }))];
}

// ─── CONTACT HANDLER ──────────────────────────────────────────────────────────
bot.on("contact", (msg) => {
  if (getState(msg.chat.id) === "awaiting_phone") {
    savePhone(msg.chat.id, msg.contact.phone_number);
  }
});

console.log("🍽 Lazzat Restaurant bot ishga tushdi! ✅");
