'use strict';

// ─── 1. HEADER SCROLL SHADOW ──────────────────────────
const header = document.getElementById('site-header');
window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });


// ─── 2. PARALLAX (requestAnimationFrame — 60fps) ──────
const parallaxEls = document.querySelectorAll('.parallax-el[data-speed]');
let rafPending = false;

window.addEventListener('scroll', () => {
    if (!rafPending) {
        requestAnimationFrame(() => {
            const y = window.scrollY;
            parallaxEls.forEach(el => {
                const speed = parseFloat(el.dataset.speed);
                const offset = y * speed * 0.09;
                const rotate = el.classList.contains('p-leaf-1') ? 'rotate(45deg)' :
                               el.classList.contains('p-leaf-2') ? 'rotate(-20deg)' : '';
                el.style.transform = `translateY(${offset}px) ${rotate}`;
            });
            rafPending = false;
        });
        rafPending = true;
    }
}, { passive: true });


// ─── 3. SCROLL REVEAL (Intersection Observer) ─────────
const revealEls = document.querySelectorAll('.reveal, .reveal-right, .reveal-left');
const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            obs.unobserve(entry.target);
        }
    });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
revealEls.forEach(el => revealObserver.observe(el));


// ─── 4. CART STATE ────────────────────────────────────
// cartItems: { id, name, price, img, qty }[]
let cartItems = [];

const cartDrawer  = document.getElementById('cart-drawer');
const cartOverlay = document.getElementById('cart-overlay');
const cartBody    = document.getElementById('cart-drawer-body');
const cartFooter  = document.getElementById('cart-drawer-footer');
const cartCountEl = document.getElementById('cart-count');
const cartTotalEl = document.getElementById('cart-total-price');
const cartIconEl  = document.getElementById('cart-icon');
const cartToast   = document.getElementById('cart-toast');
let toastTimeout  = null;


// ─── 4a. OPEN / CLOSE DRAWER ──────────────────────────
function openCart() {
    cartDrawer.classList.add('open');
    cartOverlay.classList.add('active');
    document.body.style.overflow = 'hidden'; // prevent bg scroll
    renderCart();
}

function closeCart() {
    cartDrawer.classList.remove('open');
    cartOverlay.classList.remove('active');
    document.body.style.overflow = '';
}

cartIconEl.addEventListener('click', openCart);
document.getElementById('cart-close-btn').addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);

// Close on Escape key
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeCart();
});


// ─── 4b. RENDER CART ITEMS ────────────────────────────
function renderCart() {
    const totalQty   = cartItems.reduce((s, i) => s + i.qty, 0);
    const totalPrice = cartItems.reduce((s, i) => s + i.price * i.qty, 0);

    // Update badge
    cartCountEl.textContent = totalQty;

    // Update footer total
    cartTotalEl.textContent = `${totalPrice} ج.م`;

    if (cartItems.length === 0) {
        cartBody.innerHTML = `
            <div class="cart-empty">
                <div class="cart-empty-icon">🛒</div>
                <p>سلتك فارغة حتى الآن!</p>
            </div>`;
        cartFooter.style.display = 'none';
        return;
    }

    cartFooter.style.display = 'flex';
    cartBody.innerHTML = cartItems.map(item => `
        <div class="cart-item" data-id="${item.id}">
            <img class="cart-item-img" src="${item.img}" alt="${item.name}">
            <div class="cart-item-info">
                <p class="cart-item-name">${item.name}</p>
                <p class="cart-item-price">${item.price * item.qty} ج.م</p>
            </div>
            <div class="cart-item-controls">
                <button class="qty-btn remove-btn" data-action="dec" data-id="${item.id}" aria-label="تقليل الكمية">−</button>
                <span class="qty-value">${item.qty}</span>
                <button class="qty-btn" data-action="inc" data-id="${item.id}" aria-label="زيادة الكمية">+</button>
            </div>
        </div>
    `).join('');

    // Attach qty button events
    cartBody.querySelectorAll('.qty-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const id     = btn.dataset.id;
            const action = btn.dataset.action;
            const idx    = cartItems.findIndex(i => i.id === id);
            if (idx === -1) return;

            if (action === 'inc') {
                cartItems[idx].qty++;
            } else {
                cartItems[idx].qty--;
                if (cartItems[idx].qty <= 0) cartItems.splice(idx, 1);
            }
            renderCart();
        });
    });
}


// ─── 4c. ADD TO CART ──────────────────────────────────
function bumpCart() {
    cartIconEl.classList.remove('bump');
    void cartIconEl.offsetWidth;
    cartIconEl.classList.add('bump');
    cartIconEl.addEventListener('animationend', () => cartIconEl.classList.remove('bump'), { once: true });
}

function showToast() {
    clearTimeout(toastTimeout);
    cartToast.classList.add('show');
    toastTimeout = setTimeout(() => cartToast.classList.remove('show'), 2200);
}

document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', function () {
        if (this.classList.contains('added')) return;

        // Gather product info from nearest card
        const card  = this.closest('.product-card');
        const name  = card.querySelector('h3')?.textContent.trim() ?? 'منتج';
        const img   = card.querySelector('img')?.src ?? '';
        // Convert Arabic-Indic digits (٠١٢٣...) to Western digits before parsing
        const priceText = card.querySelector('.price')?.textContent ?? '0';
        const westernDigits = priceText.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
        const price = parseInt(westernDigits.replace(/[^\d]/g, ''), 10) || 0;

        // Unique ID from name (simple hash)
        const id = name;

        const existing = cartItems.find(i => i.id === id);
        if (existing) {
            existing.qty++;
        } else {
            cartItems.push({ id, name, price, img, qty: 1 });
        }

        // UI feedback
        this.classList.add('added');
        bumpCart();
        showToast();
        renderCart(); // keep badge in sync

        setTimeout(() => this.classList.remove('added'), 2000);
    });
});


// ─── 4d. CHECKOUT (SEND TO WHATSAPP) ──────────────────
const checkoutBtn = document.querySelector('.cart-checkout-btn');
checkoutBtn?.addEventListener('click', function() {
    if (cartItems.length === 0) return;

    // Visual feedback
    const originalText = this.innerHTML;
    this.innerHTML = 'جاري تحويلك للواتساب... ⏳';
    this.style.pointerEvents = 'none';
    this.style.opacity = '0.8';

    // Format WhatsApp message
    let message = "مرحباً متجر الطبيعة، أود طلب المنتجات التالية:\n\n";
    cartItems.forEach(item => {
        message += `▪ ${item.name} (الكمية: ${item.qty}) - ${item.price * item.qty} ج.م\n`;
    });
    
    const totalPrice = cartItems.reduce((s, i) => s + i.price * i.qty, 0);
    message += `\n*الإجمالي: ${totalPrice} ج.م*`;

    // WhatsApp phone number (dummy number for demo, can be changed easily)
    const phone = "+201234567890"; 
    const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

    setTimeout(() => {
        // Success state
        this.innerHTML = 'تم الإرسال بنجاح! ✅';
        this.style.background = 'var(--green-700)';
        this.style.borderColor = 'var(--green-700)';
        this.style.color = 'white';
        this.style.opacity = '1';

        // Open WhatsApp in new tab
        window.open(whatsappUrl, '_blank');

        // Reset cart and UI after a short delay
        setTimeout(() => {
            cartItems = [];
            renderCart();
            closeCart();
            
            // Reset button
            this.innerHTML = originalText;
            this.style.pointerEvents = '';
            this.style.background = '';
            this.style.borderColor = '';
            this.style.color = '';
        }, 2000);

    }, 800);
});


// ─── 5. MOBILE MENU ───────────────────────────────────
const mobileBtn = document.querySelector('.mobile-menu-btn');
const navLinks  = document.querySelector('.nav-links');

mobileBtn?.addEventListener('click', () => {
    navLinks.classList.toggle('mobile-open');
    mobileBtn.classList.toggle('active');
});

navLinks?.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
            navLinks.classList.remove('mobile-open');
            mobileBtn.classList.remove('active');
        }
    });
});
