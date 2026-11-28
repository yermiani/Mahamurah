import { supabase, ORDER_TYPES, DELIVERY_METHODS } from "./config.js";

let storeSettings = {
  nama_toko: "MahaMurah Food",
  slogan: "Makan Enak, Harga Mahasiswa!",
  no_wa_admin: "6281234567890",
  status_toko: "buka",
  biaya_antar_flat: 3000,
  info_pembayaran: "QRIS / Transfer BCA 1234567890 a.n MahaMurah",
};

let allCategories = [];
let allMenus = [];
let cart = []; // [{ menu, qty }]
let activeTypeFilter = "all"; // all | ready | po
let activeCategoryFilter = "all"; // all | category_id
let activeSlideIndex = 0;

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatRupiah(num) {
  return `Rp ${Number(num || 0).toLocaleString("id-ID")}`;
}

function getCategoryNameById(catId) {
  const found = allCategories.find((c) => Number(c.id) === Number(catId));
  return found ? found.nama_kategori : "Menu Spesial";
}

function getIconByCategoryName(catName = "") {
  const txt = catName.toLowerCase();
  if (txt.includes("paket")) return "badge-percent";
  if (txt.includes("minum")) return "cup-soda";
  if (txt.includes("snack") || txt.includes("cemilan")) return "cookie";
  return "utensils";
}

function initCarousel() {
  const carousel = document.getElementById("stepsCarousel");
  const dots = document.querySelectorAll(".step-dot");
  const totalSlides = 4;

  function goToSlide(idx) {
    activeSlideIndex = ((idx % totalSlides) + totalSlides) % totalSlides;
    if (carousel) {
      carousel.scrollTo({
        left: activeSlideIndex * carousel.clientWidth,
        behavior: "smooth",
      });
    }
    dots.forEach((dot, i) => {
      if (i === activeSlideIndex) {
        dot.classList.remove("w-2", "bg-slate-300");
        dot.classList.add("w-5", "bg-brandRed");
      } else {
        dot.classList.remove("w-5", "bg-brandRed");
        dot.classList.add("w-2", "bg-slate-300");
      }
    });
  }

  document
    .getElementById("prevSlideBtn")
    ?.addEventListener("click", () => goToSlide(activeSlideIndex - 1));
  document
    .getElementById("nextSlideBtn")
    ?.addEventListener("click", () => goToSlide(activeSlideIndex + 1));

  dots.forEach((dot) => {
    dot.addEventListener("click", () =>
      goToSlide(Number(dot.dataset.slide || 0)),
    );
  });

  carousel?.addEventListener("scroll", () => {
    if (carousel.clientWidth > 0) {
      const idx = Math.round(carousel.scrollLeft / carousel.clientWidth);
      if (idx !== activeSlideIndex && idx >= 0 && idx < totalSlides) {
        activeSlideIndex = idx;
        dots.forEach((dot, i) => {
          dot.classList.toggle("w-5", i === activeSlideIndex);
          dot.classList.toggle("bg-brandRed", i === activeSlideIndex);
          dot.classList.toggle("w-2", i !== activeSlideIndex);
          dot.classList.toggle("bg-slate-300", i !== activeSlideIndex);
        });
      }
    }
  });
}

async function loadInitialData() {
  const [settingsRes, catRes, menuRes] = await Promise.all([
    supabase.from("store_settings").select("*").eq("id", 1).maybeSingle(),
    supabase
      .from("menu_categories")
      .select("*")
      .eq("aktif", true)
      .order("urutan", { ascending: true }),
    supabase
      .from("menus")
      .select("*")
      .eq("aktif", true)
      .order("is_unggulan", { ascending: false })
      .order("id", { ascending: true }),
  ]);

  if (settingsRes.data) {
    storeSettings = { ...storeSettings, ...settingsRes.data };
  }
  allCategories = catRes.data || [];
  allMenus = menuRes.data || [];

  applyStoreSettingsToUI();
  renderCategoryPills();
  renderMenuList();
}

function applyStoreSettingsToUI() {
  const sloganEl = document.getElementById("storeSloganHeader");
  const statusPill = document.getElementById("storeStatusPill");
  const infoCountEl = document.getElementById("infoMenuCountText");
  const payBox = document.getElementById("paymentInstructionBox");

  if (sloganEl && storeSettings.slogan) {
    sloganEl.textContent = storeSettings.slogan;
  }

  const isBuka = storeSettings.status_toko === "buka";
  if (statusPill) {
    statusPill.textContent = isBuka ? "Buka" : "Tutup";
    statusPill.className = isBuka
      ? "px-2.5 py-1 rounded-full bg-emerald-500/25 border border-emerald-200/40 text-[10px] font-extrabold text-emerald-100"
      : "px-2.5 py-1 rounded-full bg-rose-950/60 border border-rose-200/40 text-[10px] font-extrabold text-rose-200";
  }

  if (infoCountEl) {
    infoCountEl.textContent = `${allMenus.length} Pilihan Menu`;
  }

  if (payBox && storeSettings.info_pembayaran) {
    payBox.textContent = `Info Pembayaran: ${storeSettings.info_pembayaran}`;
  }
}

function renderCategoryPills() {
  const container = document.getElementById("categoryPillsContainer");
  if (!container) return;

  const pillsHtml = [
    `<button type="button" data-cat-filter="all" class="cat-pill-btn px-3 py-1.5 rounded-full text-[11px] font-extrabold ${
      activeCategoryFilter === "all"
        ? "bg-brandCharcoal text-white"
        : "bg-white text-slate-600 border border-slate-200"
    } shrink-0">Semua Kategori</button>`,
    ...allCategories.map((cat) => {
      const aktif = String(activeCategoryFilter) === String(cat.id);
      return `<button type="button" data-cat-filter="${escapeHtml(cat.id)}" class="cat-pill-btn px-3 py-1.5 rounded-full text-[11px] font-bold ${
        aktif
          ? "bg-brandCharcoal text-white font-extrabold"
          : "bg-white text-slate-600 border border-slate-200"
      } shrink-0">${escapeHtml(cat.nama_kategori)}</button>`;
    }),
  ].join("");

  container.innerHTML = pillsHtml;

  container.querySelectorAll(".cat-pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategoryFilter = btn.dataset.catFilter || "all";
      renderCategoryPills();
      renderMenuList();
    });
  });
}

function renderMenuList() {
  const container = document.getElementById("menuListContainer");
  const badgeEl = document.getElementById("menuFilteredBadge");
  if (!container) return;

  const filtered = allMenus.filter((m) => {
    const matchType =
      activeTypeFilter === "all" || m.tipe_order === activeTypeFilter;
    const matchCat =
      activeCategoryFilter === "all" ||
      String(m.kategori_id) === String(activeCategoryFilter);
    return matchType && matchCat;
  });

  if (badgeEl) {
    badgeEl.textContent = `${filtered.length} Menu`;
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="bg-white p-6 rounded-3xl border border-orange-100 text-center space-y-1.5">
        <p class="text-xs font-extrabold text-brandCharcoal">Menu tidak ditemukan</p>
        <p class="text-[11px] text-slate-500">Coba ganti filter Ready / Open PO atau pilih kategori lainnya.</p>
      </div>`;
    return;
  }

  container.innerHTML = filtered
    .map((m) => {
      const isPO = m.tipe_order === ORDER_TYPES.PO;
      const stok = Number(m.stok_atau_kuota || 0);
      const habis = stok <= 0;
      const catName = getCategoryNameById(m.kategori_id);
      const iconName = getIconByCategoryName(catName);
      const inCartItem = cart.find((c) => Number(c.menu.id) === Number(m.id));
      const qtyInCart = inCartItem ? inCartItem.qty : 0;

      const badgeTipe = isPO
        ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-brandAmberDark text-[10px] font-extrabold"><i data-lucide="calendar-clock" class="w-3 h-3"></i> PO • Sisa ${stok} Slot</span>`
        : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold"><i data-lucide="zap" class="w-3 h-3"></i> Ready • Stok ${stok}</span>`;

      const hargaCoretHtml =
        m.harga_coret && Number(m.harga_coret) > Number(m.harga)
          ? `<span class="text-[10px] text-slate-400 line-through">${formatRupiah(m.harga_coret)}</span>`
          : "";

      const jadwalPoHtml =
        isPO && m.jadwal_po
          ? `<p class="text-[10px] font-bold text-brandAmberDark mt-1 flex items-center gap-1"><i data-lucide="clock" class="w-3 h-3"></i> ${escapeHtml(m.jadwal_po)}</p>`
          : "";

      const actionHtml = habis
        ? `<span class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-400 text-[11px] font-extrabold">Habis</span>`
        : qtyInCart > 0
          ? `<div class="inline-flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-xl px-2 py-1">
              <button type="button" data-dec-id="${m.id}" class="w-6 h-6 rounded-lg bg-white text-brandRed font-extrabold text-xs shadow-xs">-</button>
              <span class="text-xs font-extrabold text-brandCharcoal min-w-[16px] text-center">${qtyInCart}</span>
              <button type="button" data-inc-id="${m.id}" class="w-6 h-6 rounded-lg bg-brandRed text-white font-extrabold text-xs">+</button>
            </div>`
          : `<button type="button" data-add-id="${m.id}" class="px-3.5 py-2 rounded-xl bg-brandRed hover:bg-brandRedDark text-white text-[11px] font-extrabold shadow-xs active:scale-95 transition">+ Pesan</button>`;

      const visualThumb = m.foto_url
        ? `<img src="${escapeHtml(m.foto_url)}" alt="${escapeHtml(m.nama_menu)}" class="w-20 h-20 rounded-2xl object-cover border border-orange-100 shrink-0" />`
        : `<div class="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-100 to-amber-50 border border-orange-200/70 flex flex-col items-center justify-center text-brandRed shrink-0">
            <i data-lucide="${iconName}" class="w-7 h-7"></i>
            <span class="text-[9px] font-extrabold mt-1 text-brandAmberDark uppercase">${isPO ? "PO" : "READY"}</span>
          </div>`;

      return `
        <div class="bg-white p-3.5 rounded-3xl border border-orange-100 shadow-sm flex items-start gap-3">
          ${visualThumb}
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-1 mb-1">
              ${badgeTipe}
              <span class="text-[10px] font-semibold text-slate-400 truncate">${escapeHtml(catName)}</span>
            </div>
            <h3 class="text-xs font-extrabold text-brandCharcoal leading-snug">${escapeHtml(m.nama_menu)}</h3>
            <p class="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">${escapeHtml(m.deskripsi || "Menu spesial MahaMurah dengan porsi pas & harga hemat.")}</p>
            ${jadwalPoHtml}
            <div class="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-100">
              <div>
                ${hargaCoretHtml}
                <p class="text-xs font-extrabold text-brandRed">${formatRupiah(m.harga)}</p>
              </div>
              ${actionHtml}
            </div>
          </div>
        </div>`;
    })
    .join("");

  lucide.createIcons();

  container.querySelectorAll("[data-add-id]").forEach((btn) => {
    btn.addEventListener("click", () => addToCart(Number(btn.dataset.addId)));
  });
  container.querySelectorAll("[data-inc-id]").forEach((btn) => {
    btn.addEventListener("click", () =>
      updateCartQty(Number(btn.dataset.incId), 1),
    );
  });
  container.querySelectorAll("[data-dec-id]").forEach((btn) => {
    btn.addEventListener("click", () =>
      updateCartQty(Number(btn.dataset.decId), -1),
    );
  });
}

function addToCart(menuId) {
  if (storeSettings.status_toko !== "buka") {
    alert("Maaf, toko MahaMurah sedang tutup sementara.");
    return;
  }

  const menu = allMenus.find((m) => Number(m.id) === Number(menuId));
  if (!menu) return;

  // Pastikan keranjang tidak mencampur Ready & PO sekaligus agar jadwal jelas
  if (cart.length > 0 && cart[0].menu.tipe_order !== menu.tipe_order) {
    const lanjutGanti = confirm(
      `Keranjangmu saat ini berisi menu ${cart[0].menu.tipe_order.toUpperCase()}. Ganti keranjang untuk memesan menu ${menu.tipe_order.toUpperCase()} ini?`,
    );
    if (!lanjutGanti) return;
    cart = [];
  }

  const existing = cart.find((c) => Number(c.menu.id) === Number(menuId));
  if (existing) {
    if (existing.qty >= Number(menu.stok_atau_kuota || 0)) {
      alert("Jumlah pesanan sudah mencapai batas stok/kuota tersedia.");
      return;
    }
    existing.qty += 1;
  } else {
    cart.push({ menu, qty: 1 });
  }

  syncCartUI();
  renderMenuList();
}

function updateCartQty(menuId, delta) {
  const idx = cart.findIndex((c) => Number(c.menu.id) === Number(menuId));
  if (idx === -1) return;

  const maxStok = Number(cart[idx].menu.stok_atau_kuota || 0);
  const nextQty = cart[idx].qty + delta;

  if (nextQty <= 0) {
    cart.splice(idx, 1);
  } else if (nextQty > maxStok) {
    alert("Jumlah pesanan melebihi stok/kuota tersedia.");
    return;
  } else {
    cart[idx].qty = nextQty;
  }

  syncCartUI();
  renderMenuList();
  renderCheckoutCartItems();
}

function getCartTotals() {
  const totalQty = cart.reduce((acc, item) => acc + item.qty, 0);
  const subtotal = cart.reduce(
    (acc, item) => acc + Number(item.menu.harga || 0) * item.qty,
    0,
  );
  const method =
    document.getElementById("deliveryMethod")?.value ||
    DELIVERY_METHODS.DELIVERY;
  const ongkir =
    totalQty > 0 && method === DELIVERY_METHODS.DELIVERY
      ? Number(storeSettings.biaya_antar_flat || 0)
      : 0;

  return {
    totalQty,
    subtotal,
    ongkir,
    grandTotal: subtotal + ongkir,
    tipeOrder: cart[0]?.menu?.tipe_order || ORDER_TYPES.READY,
  };
}

function syncCartUI() {
  const { totalQty, grandTotal, tipeOrder } = getCartTotals();
  const topBadge = document.getElementById("topCartBadge");
  const bottomBar = document.getElementById("floatingCartBar");
  const bottomCount = document.getElementById("bottomCartCount");
  const bottomTotal = document.getElementById("bottomCartTotal");
  const bottomHint = document.getElementById("bottomCartTypeHint");

  if (topBadge) topBadge.textContent = String(totalQty);
  if (bottomCount) bottomCount.textContent = String(totalQty);
  if (bottomTotal) bottomTotal.textContent = formatRupiah(grandTotal);
  if (bottomHint) {
    bottomHint.textContent =
      tipeOrder === ORDER_TYPES.PO
        ? "Pesanan Pre-Order (PO)"
        : "Pesanan Ready Langsung";
  }

  if (bottomBar) {
    bottomBar.classList.toggle("hidden", totalQty === 0);
  }
}

function renderCheckoutCartItems() {
  const listEl = document.getElementById("cartItemsList");
  const subEl = document.getElementById("summarySubtotal");
  const ongkirEl = document.getElementById("summaryOngkir");
  const totalEl = document.getElementById("summaryGrandTotal");
  const modeSubEl = document.getElementById("checkoutModeSubtitle");
  const scheduleInput = document.getElementById("deliverySchedule");

  const { totalQty, subtotal, ongkir, grandTotal, tipeOrder } = getCartTotals();

  if (modeSubEl) {
    modeSubEl.textContent =
      tipeOrder === ORDER_TYPES.PO
        ? "Mode Pre-Order (PO Batch)"
        : "Mode Order Langsung (Ready Stock)";
  }

  if (
    scheduleInput &&
    tipeOrder === ORDER_TYPES.PO &&
    cart[0]?.menu?.jadwal_po
  ) {
    scheduleInput.value = cart[0].menu.jadwal_po;
  }

  if (listEl) {
    if (totalQty === 0) {
      listEl.innerHTML = `<p class="text-xs text-slate-500 text-center py-3">Keranjang masih kosong.</p>`;
    } else {
      listEl.innerHTML = cart
        .map(
          (item) => `
          <div class="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <p class="text-xs font-extrabold text-brandCharcoal truncate">${escapeHtml(item.menu.nama_menu)}</p>
              <p class="text-[11px] font-bold text-brandRed">${formatRupiah(item.menu.harga)} x ${item.qty}</p>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" data-modal-dec="${item.menu.id}" class="w-6 h-6 rounded-lg bg-white border border-slate-200 text-xs font-extrabold">-</button>
              <span class="text-xs font-extrabold w-5 text-center">${item.qty}</span>
              <button type="button" data-modal-inc="${item.menu.id}" class="w-6 h-6 rounded-lg bg-brandRed text-white text-xs font-extrabold">+</button>
            </div>
          </div>`,
        )
        .join("");

      listEl.querySelectorAll("[data-modal-dec]").forEach((b) => {
        b.addEventListener("click", () =>
          updateCartQty(Number(b.dataset.modalDec), -1),
        );
      });
      listEl.querySelectorAll("[data-modal-inc]").forEach((b) => {
        b.addEventListener("click", () =>
          updateCartQty(Number(b.dataset.modalInc), 1),
        );
      });
    }
  }

  if (subEl) subEl.textContent = formatRupiah(subtotal);
  if (ongkirEl) ongkirEl.textContent = formatRupiah(ongkir);
  if (totalEl) totalEl.textContent = formatRupiah(grandTotal);
}

function openCheckoutModal() {
  if (cart.length === 0) {
    alert("Pilih minimal 1 menu terlebih dahulu.");
    return;
  }
  renderCheckoutCartItems();
  const modal = document.getElementById("checkoutModal");
  modal?.classList.remove("hidden");
  modal?.classList.add("flex");
}

function closeCheckoutModal() {
  const modal = document.getElementById("checkoutModal");
  modal?.classList.add("hidden");
  modal?.classList.remove("flex");
}

async function handleCheckoutSubmit(e) {
  e.preventDefault();
  if (cart.length === 0) return;

  const btnSubmit = document.getElementById("btnSubmitOrder");
  const namaPembeli = document.getElementById("buyerName")?.value.trim() || "";
  const noWaPembeli = document.getElementById("buyerWa")?.value.trim() || "";
  const metodeAmbil =
    document.getElementById("deliveryMethod")?.value ||
    DELIVERY_METHODS.DELIVERY;
  const alamatAntar =
    document.getElementById("deliveryAddress")?.value.trim() || "";
  const jadwalPengiriman =
    document.getElementById("deliverySchedule")?.value.trim() ||
    "Langsung Sekarang";
  const metodeBayar = document.getElementById("paymentMethod")?.value || "cod";
  const catatanPembeli =
    document.getElementById("buyerNotes")?.value.trim() || "";

  if (!namaPembeli || !noWaPembeli) {
    alert("Nama pembeli dan nomor WhatsApp wajib diisi.");
    return;
  }
  if (metodeAmbil === DELIVERY_METHODS.DELIVERY && !alamatAntar) {
    alert("Alamat atau titik antar wajib diisi untuk pesanan Delivery.");
    return;
  }

  const { subtotal, ongkir, grandTotal, tipeOrder } = getCartTotals();

  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.textContent = "Memproses Pesanan...";
  }

  try {
    const { data: orderData, error: orderErr } = await supabase
      .from("orders")
      .insert({
        kode_order: "",
        nama_pembeli: namaPembeli,
        no_wa_pembeli: noWaPembeli,
        tipe_order: tipeOrder,
        metode_ambil: metodeAmbil,
        alamat_antar:
          metodeAmbil === DELIVERY_METHODS.DELIVERY
            ? alamatAntar
            : "Ambil di Tempat (Pick-up)",
        jadwal_pengiriman: jadwalPengiriman,
        metode_bayar: metodeBayar,
        status_bayar: "belum_bayar",
        subtotal,
        ongkir,
        total_harga: grandTotal,
        catatan_pembeli: catatanPembeli || null,
        status_pesanan: "Menunggu",
      })
      .select("id, kode_order")
      .single();

    if (orderErr) throw new Error(orderErr.message);

    const itemsPayload = cart.map((c) => ({
      order_id: orderData.id,
      menu_id: c.menu.id,
      nama_menu: c.menu.nama_menu,
      harga_satuan: Number(c.menu.harga),
      qty: c.qty,
      subtotal: Number(c.menu.harga) * c.qty,
    }));

    const { error: itemsErr } = await supabase
      .from("order_items")
      .insert(itemsPayload);

    if (itemsErr) throw new Error(itemsErr.message);

    const kodeBaru = orderData.kode_order;
    const daftarItemTeks = cart
      .map((c) => `- ${c.menu.nama_menu} (${c.qty}x)`)
      .join("\n");

    const waText = encodeURIComponent(
      `Halo Admin MahaMurah! Saya baru saja memesan:\n\nKode Order: *${kodeBaru}*\nNama: ${namaPembeli}\nTipe: ${tipeOrder.toUpperCase()}\nMetode: ${metodeAmbil.toUpperCase()}\nJadwal: ${jadwalPengiriman}\nTotal: ${formatRupiah(grandTotal)} (${metodeBayar.toUpperCase()})\n\nMenu:\n${daftarItemTeks}`,
    );

    const waNumberClean = String(storeSettings.no_wa_admin || "6281234567890")
      .replace(/\D/g, "")
      .replace(/^0/, "62");

    const waLinkEl = document.getElementById("btnWaConfirmLink");
    if (waLinkEl) {
      waLinkEl.href = `https://wa.me/${waNumberClean}?text=${waText}`;
    }

    const createdCodeEl = document.getElementById("createdOrderCode");
    if (createdCodeEl) createdCodeEl.textContent = kodeBaru;

    cart = [];
    syncCartUI();
    closeCheckoutModal();
    await loadInitialData();

    const successModal = document.getElementById("orderSuccessModal");
    successModal?.classList.remove("hidden");
    successModal?.classList.add("flex");

    const trackInput = document.getElementById("trackOrderInput");
    if (trackInput) trackInput.value = kodeBaru;
    await trackOrderByCode(kodeBaru);
  } catch (err) {
    alert("Gagal membuat pesanan: " + (err?.message || err));
  } finally {
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = "Buat Pesanan Sekarang";
    }
  }
}

async function trackOrderByCode(kodeRaw) {
  const kode = String(
    kodeRaw ?? document.getElementById("trackOrderInput")?.value ?? "",
  )
    .trim()
    .toUpperCase();

  const resultBox = document.getElementById("trackOrderResult");
  if (!resultBox) return;

  if (!kode) {
    resultBox.innerHTML = "";
    return;
  }

  resultBox.innerHTML = `<p class="text-xs text-slate-500">Mencari pesanan ${escapeHtml(kode)}...</p>`;

  const { data: order, error } = await supabase
    .from("orders")
    .select("*")
    .eq("kode_order", kode)
    .maybeSingle();

  if (error || !order) {
    resultBox.innerHTML = `
      <div class="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
        Kode pesanan <strong>${escapeHtml(kode)}</strong> tidak ditemukan.
      </div>`;
    return;
  }

  const { data: items } = await supabase
    .from("order_items")
    .select("*")
    .eq("order_id", order.id);

  const itemsHtml = (items || [])
    .map(
      (i) =>
        `<li>${escapeHtml(i.nama_menu)} <strong>(${i.qty}x)</strong> — ${formatRupiah(i.subtotal)}</li>`,
    )
    .join("");

  resultBox.innerHTML = `
    <div class="p-3.5 rounded-2xl bg-brandCream border border-orange-200 space-y-1.5 text-xs">
      <div class="flex items-center justify-between">
        <span class="font-extrabold text-brandCharcoal">${escapeHtml(order.kode_order)}</span>
        <span class="px-2.5 py-0.5 rounded-full bg-brandRed text-white text-[10px] font-extrabold">${escapeHtml(order.status_pesanan)}</span>
      </div>
      <p class="text-slate-700"><strong>Pemesan:</strong> ${escapeHtml(order.nama_pembeli)} (${escapeHtml(order.tipe_order).toUpperCase()})</p>
      <p class="text-slate-700"><strong>Jadwal:</strong> ${escapeHtml(order.jadwal_pengiriman || "-")}</p>
      <p class="text-slate-700"><strong>Pengambilan:</strong> ${escapeHtml(order.alamat_antar || "-")}</p>
      <ul class="list-disc pl-4 text-[11px] text-slate-600 pt-1">${itemsHtml}</ul>
      <p class="font-extrabold text-brandRed pt-1 border-t border-orange-200/80">Total: ${formatRupiah(order.total_harga)} (${escapeHtml(order.metode_bayar).toUpperCase()})</p>
    </div>`;
}

function bindEvents() {
  document.querySelectorAll(".type-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTypeFilter = btn.dataset.typeFilter || "all";
      document.querySelectorAll(".type-filter-btn").forEach((b) => {
        const aktif = b === btn;
        b.classList.toggle("bg-brandRed", aktif);
        b.classList.toggle("text-white", aktif);
        b.classList.toggle("font-extrabold", aktif);
        b.classList.toggle("text-slate-600", !aktif);
        b.classList.toggle("font-bold", !aktif);
      });
      renderMenuList();
    });
  });

  document.querySelectorAll("[data-quick-filter]").forEach((el) => {
    el.addEventListener("click", () => {
      const targetType = el.dataset.quickFilter;
      const btn = document.querySelector(
        `.type-filter-btn[data-type-filter="${targetType}"]`,
      );
      btn?.click();
    });
  });

  document.querySelectorAll("[data-quick-cat]").forEach((el) => {
    el.addEventListener("click", () => {
      const targetName = el.dataset.quickCat?.toLowerCase();
      const found = allCategories.find((c) =>
        c.nama_kategori.toLowerCase().includes(targetName),
      );
      if (found) {
        activeCategoryFilter = String(found.id);
        renderCategoryPills();
        renderMenuList();
      }
    });
  });

  document
    .getElementById("btnOpenCartTop")
    ?.addEventListener("click", openCheckoutModal);
  document
    .getElementById("btnOpenCartBottom")
    ?.addEventListener("click", openCheckoutModal);
  document
    .getElementById("btnCloseCheckoutModal")
    ?.addEventListener("click", closeCheckoutModal);

  document.getElementById("deliveryMethod")?.addEventListener("change", (e) => {
    const isDelivery = e.target.value === DELIVERY_METHODS.DELIVERY;
    document
      .getElementById("deliveryAddressGroup")
      ?.classList.toggle("hidden", !isDelivery);
    renderCheckoutCartItems();
    syncCartUI();
  });

  document.getElementById("paymentMethod")?.addEventListener("change", (e) => {
    const showInfo = e.target.value !== "cod";
    document
      .getElementById("paymentInstructionBox")
      ?.classList.toggle("hidden", !showInfo);
  });

  document
    .getElementById("checkoutForm")
    ?.addEventListener("submit", handleCheckoutSubmit);

  document.getElementById("trackOrderForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    trackOrderByCode();
  });

  document
    .getElementById("btnCloseSuccessModal")
    ?.addEventListener("click", () => {
      const modal = document.getElementById("orderSuccessModal");
      modal?.classList.add("hidden");
      modal?.classList.remove("flex");
      document
        .getElementById("lacak-pesanan")
        ?.scrollIntoView({ behavior: "smooth" });
    });
}

export async function initMahaMurahApp() {
  initCarousel();
  bindEvents();
  await loadInitialData();
}
