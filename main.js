// API Configuration - Ubah URL ini ke URL Railway Anda setelah dideploy
const API_BASE_URL = 'https://crasco-backend-production.up.railway.app/api';

let allProducts = [];
let cart = JSON.parse(localStorage.getItem('h_cart')) || [];

// --- 1. AUTHENTICATION LOGIC ---
let isRegisterMode = false;

window.toggleAuthMode = () => {
    isRegisterMode = !isRegisterMode;
    const titleEl = document.getElementById('auth-title');
    const nameInput = document.getElementById('auth-name');
    const submitBtn = document.getElementById('auth-submit-btn');
    const toggleText = document.getElementById('auth-toggle-text');
    const toggleBtn = document.getElementById('auth-toggle-btn');
    
    if (isRegisterMode) {
        titleEl.textContent = 'Daftar akun baru';
        nameInput.classList.remove('hidden');
        nameInput.required = true;
        submitBtn.textContent = 'Daftar';
        toggleText.textContent = 'Sudah punya akun?';
        toggleBtn.textContent = 'Masuk';
    } else {
        titleEl.textContent = 'Masuk ke akun Anda';
        nameInput.classList.add('hidden');
        nameInput.required = false;
        submitBtn.textContent = 'Masuk';
        toggleText.textContent = 'Belum punya akun?';
        toggleBtn.textContent = 'Daftar Sekarang';
    }
};

const authForm = document.getElementById('auth-form');
if (authForm) {
    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const pass = document.getElementById('password').value;
        const name = document.getElementById('auth-name').value;

        if (pass.length < 6) return alert("Password minimal 6 karakter!");

        try {
            if (isRegisterMode) {
                // Register Mode
                const regRes = await fetch(`${API_BASE_URL}/users/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password: pass })
                });

                const regData = await regRes.json();

                if (regRes.ok) {
                    alert('Registrasi berhasil! Silakan login.');
                    toggleAuthMode(); // Switch back to login mode
                    document.getElementById('auth-name').value = '';
                } else {
                    alert(regData.message || 'Pendaftaran gagal');
                }
            } else {
                // Login Mode
                const loginRes = await fetch(`${API_BASE_URL}/users/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password: pass })
                });

                const loginData = await loginRes.json();

                if (loginRes.ok) {
                    sessionStorage.setItem('isLogged', 'true');
                    localStorage.setItem('token', loginData.token);
                    localStorage.setItem('user', JSON.stringify(loginData.user));
                    loginSuccess();
                } else {
                    alert(loginData.message || 'Login gagal');
                }
            }
        } catch (err) {
            console.error(err);
            alert("Gagal terhubung ke server backend API!");
        }
    });
}

function loginSuccess() {
    location.reload();
}

if (sessionStorage.getItem('isLogged')) {
    const authPage = document.getElementById('auth-page');
    const shopPage = document.getElementById('shop-page');
    if (authPage) authPage.classList.add('hidden');
    if (shopPage) {
        shopPage.classList.remove('hidden');
        
        // Add navigation links for Admin if logged-in user is Admin
        const user = JSON.parse(localStorage.getItem('user'));
        if (user && user.role === 'admin') {
            const navDiv = document.querySelector('nav .flex.items-center.gap-4');
            if (navDiv) {
                const adminLink = document.createElement('a');
                adminLink.href = 'admin/dashboard.html';
                adminLink.className = 'text-xs font-black bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition mr-2';
                adminLink.innerText = 'PANEL ADMIN';
                navDiv.insertBefore(adminLink, navDiv.firstChild);
            }
        }
    }
    loadProducts();
    renderOrderHistory();
}

function logout() { 
    sessionStorage.clear(); 
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    location.reload(); 
}

// Ensure logout is available globally
window.logout = logout;

// --- 2. PRODUCT MANAGEMENT ---
async function loadProducts() {
    try {
        const res = await fetch(`${API_BASE_URL}/products`);
        const json = await res.json();
        // Backend returns { success: true, data: [...] }
        allProducts = json.data || json;
        renderProducts(allProducts);
        updateCartUI();
    } catch (err) {
        console.error("Gagal memuat katalog produk:", err);
    }
}

function renderProducts(data) {
    const list = document.getElementById('product-list');
    if (!list) return;
    if (!data || data.length === 0) {
        list.innerHTML = '<p class="text-slate-400 text-sm col-span-full text-center py-12">Belum ada produk tersedia.</p>';
        return;
    }
    list.innerHTML = data.map(p => `
        <div class="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border dark:border-slate-700 flex flex-col">
            <img src="${p.image_url || p.image || ''}" class="w-full h-48 object-cover rounded-xl mb-4" alt="${p.name}" onerror="this.src='https://placehold.co/400x300/e2e8f0/94a3b8?text=No+Image'">
            <h3 class="font-bold text-lg">${p.name}</h3>
            <p class="text-xs text-slate-400 mb-1">${p.category || ''}</p>
            <p class="text-xs text-slate-400 mb-4 flex-1">${p.description || ''}</p>
            <div class="flex justify-between items-center mt-auto">
                <span class="text-indigo-600 font-black">Rp ${parseFloat(p.price).toLocaleString('id-ID')}</span>
                <div class="flex items-center gap-2">
                    <span class="text-[10px] ${p.stock > 0 ? 'text-green-500' : 'text-red-500'}">${p.stock > 0 ? `Stok: ${p.stock}` : 'Habis'}</span>
                    <button onclick="addToCart(${p.id})" class="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-sm font-bold shadow-md shadow-indigo-200 dark:shadow-none ${p.stock <= 0 ? 'opacity-50 cursor-not-allowed' : ''}" ${p.stock <= 0 ? 'disabled' : ''}>+ Cart</button>
                </div>
            </div>
        </div>
    `).join('');
}

// --- 3. SEARCH ---
const searchInput = document.getElementById('search');
if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = allProducts.filter(p => p.name.toLowerCase().includes(term));
        renderProducts(filtered);
    });
}

// --- 4. CART LOGIC ---
window.addToCart = (id) => {
    const prod = allProducts.find(p => p.id === id);
    if (!prod || prod.stock <= 0) return alert('Stok produk habis!');
    const inCart = cart.find(i => i.id === id);
    if (inCart) {
        if (inCart.qty >= prod.stock) return alert(`Stok tersisa hanya ${prod.stock} item`);
        inCart.qty++;
    } else {
        cart.push({ 
            id: prod.id, 
            name: prod.name, 
            price: parseFloat(prod.price), 
            image_url: prod.image_url || prod.image || '', 
            qty: 1 
        });
    }
    saveCart();
};

window.updateQty = (id, n) => {
    const i = cart.find(x => x.id === id);
    if (i) { i.qty += n; if (i.qty <= 0) cart = cart.filter(x => x.id !== id); }
    saveCart();
};

function saveCart() {
    localStorage.setItem('h_cart', JSON.stringify(cart));
    updateCartUI();
}

function updateCartUI() {
    const container = document.getElementById('cart-items');
    if (!container) return;
    let total = 0;
    if (cart.length === 0) {
        container.innerHTML = '<p class="text-xs text-slate-400 text-center py-4">Keranjang kosong</p>';
    } else {
        container.innerHTML = cart.map(i => {
            total += i.price * i.qty;
            return `<div class="flex justify-between text-xs bg-slate-50 dark:bg-slate-900 p-2 rounded-lg items-center">
                <span>${i.name}</span>
                <div class="flex items-center gap-2">
                    <button onclick="updateQty(${i.id},-1)">-</button>
                    <span class="font-bold">${i.qty}</span>
                    <button onclick="updateQty(${i.id},1)">+</button>
                </div>
            </div>`;
        }).join('');
    }
    document.getElementById('total-price').innerText = `Rp ${total.toLocaleString('id-ID')}`;
    document.getElementById('btn-checkout').disabled = cart.length === 0;
}

// --- 5. CHECKOUT & 6. HISTORY ---
window.openCheckout = () => document.getElementById('checkout-modal').classList.replace('hidden','flex');
window.closeCheckout = () => document.getElementById('checkout-modal').classList.replace('flex','hidden');

const checkoutForm = document.getElementById('checkout-form');
if (checkoutForm) {
    checkoutForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const token = localStorage.getItem('token');
        if (!token) return alert('Silakan login terlebih dahulu!');

        // Format items sesuai backend: { product_id, quantity }
        const bodyData = {
            customer_name: document.getElementById('cust-name').value,
            customer_address: document.getElementById('cust-address').value,
            customer_phone: document.getElementById('cust-phone').value,
            customer_email: JSON.parse(localStorage.getItem('user') || '{}').email || '',
            items: cart.map(item => ({ product_id: item.id, quantity: item.qty }))
        };

        try {
            const res = await fetch(`${API_BASE_URL}/orders`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(bodyData)
            });

            const data = await res.json();

            if (res.ok) {
                alert(`Pesanan berhasil dibuat! Order ID: #${String(data.data.orderId).padStart(4, '0')}\nTotal: Rp ${parseFloat(data.data.total_price).toLocaleString('id-ID')}`);
                
                // Clear cart
                cart = [];
                saveCart();
                closeCheckout();
                checkoutForm.reset();
                renderOrderHistory();

                // Open WhatsApp notification link for owner
                if (data.data && data.data.wa_notification_link) {
                    window.open(data.data.wa_notification_link, '_blank');
                }
            } else {
                alert(data.message || 'Checkout gagal');
            }
        } catch (err) {
            console.error(err);
            alert('Gagal memproses checkout di server!');
        }
    });
}

async function renderOrderHistory() {
    const container = document.getElementById('order-history');
    if (!container) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    try {
        const res = await fetch(`${API_BASE_URL}/orders`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        const orders = json.data || json;
        
        if (res.ok && orders && orders.length > 0) {
            container.innerHTML = orders.map(o => `
                <div class="bg-white dark:bg-slate-800 p-4 rounded-xl border dark:border-slate-700">
                    <div class="flex justify-between font-bold mb-2">
                        <span class="text-indigo-600">#${String(o.id).padStart(4, '0')}</span>
                        <span>Rp ${parseFloat(o.total_price).toLocaleString('id-ID')}</span>
                    </div>
                    <div class="flex justify-between items-center text-[10px] text-slate-400">
                        <span>${new Date(o.created_at).toLocaleString('id-ID')}</span>
                        <span class="px-2 py-0.5 rounded-full text-[9px] font-bold ${getStatusClass(o.status)}">${o.status}</span>
                    </div>
                    <div class="text-[10px] text-slate-400 mt-1">${o.customer_name || ''} - ${o.customer_phone || ''}</div>
                </div>
            `).join('');
        } else {
            container.innerHTML = '<p class="text-xs text-slate-400 col-span-full text-center py-8">Belum ada riwayat pesanan</p>';
        }
    } catch (err) {
        console.error("Gagal mengambil riwayat pesanan:", err);
        container.innerHTML = '<p class="text-xs text-slate-400 col-span-full text-center py-8">Gagal memuat riwayat pesanan</p>';
    }
}

function getStatusClass(status) {
    const map = {
        pending: 'bg-yellow-100 text-yellow-700',
        processing: 'bg-blue-100 text-blue-700',
        delivered: 'bg-purple-100 text-purple-700',
        completed: 'bg-green-100 text-green-700',
        cancelled: 'bg-red-100 text-red-700'
    };
    return map[status] || 'bg-gray-100 text-gray-700';
}

// --- 7. DARK MODE ---
window.toggleDark = () => document.documentElement.classList.toggle('dark');