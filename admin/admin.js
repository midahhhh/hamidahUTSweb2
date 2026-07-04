// admin.js - Admin Panel JavaScript untuk Crasco Shop
// Terintegrasi dengan Backend API

const API_BASE = 'https://crasco-backend-production.up.railway.app/api';
let currentOrderId = null;

// ===================== AUTH =====================
function checkAdminAuth() {
    const token = localStorage.getItem('adminToken');
    if (!token) {
        window.location.href = 'login.html';
    }
}

function logout() {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    window.location.href = 'login.html';
}

function getAuthHeaders() {
    const token = localStorage.getItem('adminToken');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}

// ===================== LOGIN PAGE =====================
async function handleAdminLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');
    const btnEl = document.getElementById('login-btn');

    errEl.textContent = '';
    btnEl.disabled = true;
    btnEl.textContent = 'Memproses...';

    try {
        const res = await fetch(`${API_BASE}/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.message || 'Login gagal');
        if (data.user && data.user.role !== 'admin') throw new Error('Akses ditolak. Akun ini bukan admin.');

        localStorage.setItem('adminToken', data.token);
        localStorage.setItem('adminUser', JSON.stringify(data.user));
        window.location.href = 'dashboard.html';
    } catch (err) {
        errEl.textContent = err.message;
        btnEl.disabled = false;
        btnEl.textContent = 'Masuk ke Dashboard';
    }
}

// ===================== DASHBOARD =====================
async function loadDashboard() {
    checkAdminAuth();
    
    // Greet admin
    const user = JSON.parse(localStorage.getItem('adminUser') || '{}');
    const nameEl = document.getElementById('admin-name');
    if (nameEl) nameEl.textContent = user.name || 'Admin';

    try {
        // Load stats
        const [productsRes, ordersRes] = await Promise.all([
            fetch(`${API_BASE}/products`, { headers: getAuthHeaders() }),
            fetch(`${API_BASE}/orders`, { headers: getAuthHeaders() })
        ]);

        const productsData = await productsRes.json();
        const ordersData = await ordersRes.json();

        const products = productsData.data || [];
        const orders = ordersData.data || [];

        const pendingOrders = orders.filter(o => o.status === 'pending').length;
        const totalRevenue = orders
            .filter(o => o.status !== 'cancelled')
            .reduce((sum, o) => sum + (parseFloat(o.total_price) || 0), 0);

        const totalProductsEl = document.getElementById('stat-total-products');
        const totalOrdersEl = document.getElementById('stat-total-orders');
        const pendingOrdersEl = document.getElementById('stat-pending-orders');
        const totalRevenueEl = document.getElementById('stat-total-revenue');

        if (totalProductsEl) totalProductsEl.textContent = products.length;
        if (totalOrdersEl) totalOrdersEl.textContent = orders.length;
        if (pendingOrdersEl) pendingOrdersEl.textContent = pendingOrders;
        if (totalRevenueEl) totalRevenueEl.textContent = formatRupiah(totalRevenue);

        // Load recent orders table
        const recentOrdersEl = document.getElementById('recent-orders-body');
        if (recentOrdersEl) {
            if (orders.length === 0) {
                recentOrdersEl.innerHTML = '<tr><td colspan="5" class="p-8 text-center text-xs text-gray-400">Belum ada pesanan masuk</td></tr>';
            } else {
                recentOrdersEl.innerHTML = orders.slice(0, 5).map(order => `
                    <tr class="border-b border-slate-50 hover:bg-slate-50 transition text-sm">
                        <td class="p-4 font-bold text-indigo-600 text-xs">#${String(order.id).padStart(4, '0')}</td>
                        <td class="p-4 font-semibold text-slate-700">${escapeHtml(order.customer_name)}</td>
                        <td class="p-4 text-slate-500 text-xs">${formatRupiah(order.total_price)}</td>
                        <td class="p-4">${statusBadge(order.status)}</td>
                        <td class="p-4 text-slate-400 text-xs">${formatDate(order.created_at)}</td>
                    </tr>
                `).join('');
            }
        }

    } catch (err) {
        console.error('Error loading dashboard:', err);
    }
}

// ===================== MANAGE PRODUCTS =====================
async function loadManageProducts() {
    checkAdminAuth();
    const listEl = document.getElementById('admin-products-list');
    if (!listEl) return;

    try {
        const res = await fetch(`${API_BASE}/products`);
        const data = await res.json();
        const products = data.data || [];

        if (products.length === 0) {
            listEl.innerHTML = '<tr><td colspan="6" class="p-8 text-center text-xs text-gray-400">Belum ada produk. <a href="add_product.html" class="text-indigo-600 font-bold">Tambahkan sekarang!</a></td></tr>';
            return;
        }

        listEl.innerHTML = products.map(p => `
            <tr class="border-b border-slate-50 hover:bg-slate-50 transition text-sm">
                <td class="p-4 text-slate-400 text-xs font-mono">#${p.id}</td>
                <td class="p-4">
                    <div class="flex items-center gap-3">
                        <img src="${escapeHtml(p.image_url || '')}" alt="${escapeHtml(p.name)}"
                            class="w-10 h-10 object-cover rounded-xl border border-slate-100"
                            onerror="this.src='https://placehold.co/40x40/e2e8f0/94a3b8?text=?'">
                        <div>
                            <div class="font-bold text-slate-800 text-xs">${escapeHtml(p.name)}</div>
                            <div class="text-[10px] text-slate-400">${escapeHtml(p.category || '-')}</div>
                        </div>
                    </div>
                </td>
                <td class="p-4 font-bold text-indigo-600 text-xs">${formatRupiah(p.price)}</td>
                <td class="p-4">
                    <span class="px-3 py-1 rounded-full text-[10px] font-bold ${p.stock > 5 ? 'bg-green-100 text-green-700' : p.stock > 0 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}">
                        ${p.stock} pcs
                    </span>
                </td>
                <td class="p-4 text-slate-500 text-xs">${escapeHtml(p.category || '-')}</td>
                <td class="p-4">
                    <div class="flex gap-2">
                        <a href="edit_product.html?id=${p.id}" class="bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-3 py-2 rounded-lg font-bold text-[10px] transition">Edit</a>
                        <button onclick="confirmDeleteProduct(${p.id}, '${escapeHtml(p.name)}')" class="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-2 rounded-lg font-bold text-[10px] transition">Hapus</button>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        listEl.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-xs text-red-500">Gagal memuat produk: ${err.message}</td></tr>`;
    }
}

async function confirmDeleteProduct(id, name) {
    if (!confirm(`Yakin ingin menghapus produk "${name}"?`)) return;
    try {
        const res = await fetch(`${API_BASE}/products/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        if (!res.ok) throw new Error('Gagal menghapus produk');
        alert('Produk berhasil dihapus!');
        loadManageProducts();
    } catch (err) {
        alert(err.message);
    }
}

// ===================== ADD PRODUCT =====================
document.addEventListener('DOMContentLoaded', function() {
    const addForm = document.getElementById('add-product-form');
    if (addForm) {
        checkAdminAuth();
        addForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const btn = addForm.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.textContent = 'Menyimpan...';

            const body = {
                name: document.getElementById('prod-name').value,
                price: parseFloat(document.getElementById('prod-price').value),
                stock: parseInt(document.getElementById('prod-stock').value),
                category: document.getElementById('prod-category').value,
                image_url: document.getElementById('prod-image').value,
                description: document.getElementById('prod-desc').value
            };

            try {
                const res = await fetch(`${API_BASE}/products`, {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify(body)
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.message || 'Gagal menambahkan produk');
                alert('Produk berhasil ditambahkan!');
                window.location.href = 'manage_products.html';
            } catch (err) {
                alert(err.message);
                btn.disabled = false;
                btn.textContent = 'Simpan Produk ke Katalog';
            }
        });
    }
});

// ===================== EDIT PRODUCT =====================
async function loadEditProduct() {
    checkAdminAuth();
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    if (!productId) {
        window.location.href = 'manage_products.html';
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/products/${productId}`);
        const data = await res.json();
        const p = data.data || data;

        const loadingEl = document.getElementById('edit-loading');
        const formEl = document.getElementById('edit-product-form');

        if (loadingEl) loadingEl.classList.add('hidden');
        if (formEl) formEl.classList.remove('hidden');

        document.getElementById('edit-prod-id').value = p.id;
        document.getElementById('edit-prod-name').value = p.name;
        document.getElementById('edit-prod-price').value = p.price;
        document.getElementById('edit-prod-stock').value = p.stock;
        document.getElementById('edit-prod-image').value = p.image_url || '';
        document.getElementById('edit-prod-desc').value = p.description || '';

        const catEl = document.getElementById('edit-prod-category');
        if (catEl) catEl.value = p.category || 'MAN';

        // Show image preview
        const preview = document.getElementById('edit-image-preview');
        if (preview && p.image_url) {
            preview.src = p.image_url;
            preview.classList.remove('hidden');
        }

        // Image URL input preview
        const imgInput = document.getElementById('edit-prod-image');
        if (imgInput) {
            imgInput.addEventListener('input', function() {
                if (preview) {
                    preview.src = this.value;
                    preview.classList.toggle('hidden', !this.value);
                }
            });
        }

        formEl.addEventListener('submit', async function(e) {
            e.preventDefault();
            const btn = formEl.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.textContent = 'Menyimpan...';

            const body = {
                name: document.getElementById('edit-prod-name').value,
                price: parseFloat(document.getElementById('edit-prod-price').value),
                stock: parseInt(document.getElementById('edit-prod-stock').value),
                category: document.getElementById('edit-prod-category').value,
                image_url: document.getElementById('edit-prod-image').value,
                description: document.getElementById('edit-prod-desc').value
            };

            try {
                const res = await fetch(`${API_BASE}/products/${productId}`, {
                    method: 'PUT',
                    headers: getAuthHeaders(),
                    body: JSON.stringify(body)
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.message || 'Gagal mengupdate produk');
                alert('Produk berhasil diupdate!');
                window.location.href = 'manage_products.html';
            } catch (err) {
                alert(err.message);
                btn.disabled = false;
                btn.textContent = 'Simpan Perubahan';
            }
        });

    } catch (err) {
        document.getElementById('edit-loading').textContent = `Gagal memuat produk: ${err.message}`;
    }
}

// ===================== ORDERS MANAGEMENT =====================
async function loadAdminOrders(statusFilter = '') {
    checkAdminAuth();
    const listEl = document.getElementById('admin-orders-list');
    if (!listEl) return;

    try {
        let url = `${API_BASE}/orders`;
        if (statusFilter) url += `?status=${statusFilter}`;

        const res = await fetch(url, { headers: getAuthHeaders() });
        const data = await res.json();
        const orders = data.data || [];

        if (orders.length === 0) {
            listEl.innerHTML = '<tr><td colspan="7" class="p-8 text-center text-xs text-gray-400">Belum ada pesanan</td></tr>';
            return;
        }

        listEl.innerHTML = orders.map(order => `
            <tr class="border-b border-slate-50 hover:bg-slate-50 transition text-sm cursor-pointer" onclick="openOrderModal(${order.id})">
                <td class="p-4 font-bold text-indigo-600 text-xs">#${String(order.id).padStart(4, '0')}</td>
                <td class="p-4 font-semibold text-slate-700 text-xs">${escapeHtml(order.customer_name)}</td>
                <td class="p-4 text-slate-500 text-xs">${escapeHtml(order.customer_phone)}</td>
                <td class="p-4 font-bold text-xs">${formatRupiah(order.total_price)}</td>
                <td class="p-4">${statusBadge(order.status)}</td>
                <td class="p-4 text-slate-400 text-xs">${formatDate(order.created_at)}</td>
                <td class="p-4">
                    <div class="flex gap-2" onclick="event.stopPropagation()">
                        <button onclick="openOrderModal(${order.id})" class="bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-3 py-2 rounded-lg font-bold text-[10px] transition">Detail</button>
                        <a href="https://wa.me/${order.customer_phone.replace(/\D/g, '')}" target="_blank" class="bg-green-50 text-green-600 hover:bg-green-100 px-3 py-2 rounded-lg font-bold text-[10px] transition">WA</a>
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        listEl.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-xs text-red-500">Gagal memuat pesanan: ${err.message}</td></tr>`;
    }
}

async function openOrderModal(orderId) {
    currentOrderId = orderId;
    const modal = document.getElementById('order-modal');
    const content = document.getElementById('order-modal-content');
    if (!modal || !content) return;

    content.innerHTML = '<p class="text-center text-slate-400 text-sm">Loading...</p>';
    modal.classList.remove('hidden');

    try {
        const res = await fetch(`${API_BASE}/orders/${orderId}`, { headers: getAuthHeaders() });
        const data = await res.json();
        const order = data.data || data;

        const statusSelect = document.getElementById('modal-status-select');
        if (statusSelect) statusSelect.value = order.status;

        const items = order.items || order.order_items || [];

        content.innerHTML = `
            <div class="space-y-4">
                <div class="grid grid-cols-2 gap-4 text-xs">
                    <div>
                        <p class="text-slate-400 font-bold uppercase tracking-widest text-[9px]">Pelanggan</p>
                        <p class="font-bold text-slate-800">${escapeHtml(order.customer_name)}</p>
                    </div>
                    <div>
                        <p class="text-slate-400 font-bold uppercase tracking-widest text-[9px]">No. WhatsApp</p>
                        <p class="font-bold text-slate-800">${escapeHtml(order.customer_phone)}</p>
                    </div>
                    <div class="col-span-2">
                        <p class="text-slate-400 font-bold uppercase tracking-widest text-[9px]">Alamat Pengiriman</p>
                        <p class="font-semibold text-slate-700">${escapeHtml(order.customer_address || '-')}</p>
                    </div>
                    <div class="col-span-2">
                        <p class="text-slate-400 font-bold uppercase tracking-widest text-[9px]">Catatan</p>
                        <p class="text-slate-600 italic">${escapeHtml(order.notes || 'Tidak ada catatan')}</p>
                    </div>
                </div>
                <div class="border-t border-slate-100 pt-4">
                    <p class="text-[9px] uppercase font-bold text-slate-400 tracking-widest mb-3">Item Dipesan</p>
                    ${items.length > 0 ? items.map(item => `
                        <div class="flex justify-between items-center py-2 border-b border-slate-50">
                            <div class="text-xs">
                                <span class="font-bold text-slate-700">${escapeHtml(item.product_name || `Produk #${item.product_id}`)}</span>
                                <span class="text-slate-400 ml-2">x${item.quantity}</span>
                            </div>
                            <span class="text-xs font-bold text-indigo-600">${formatRupiah(item.price * item.quantity)}</span>
                        </div>
                    `).join('') : '<p class="text-xs text-slate-400">Tidak ada detail item</p>'}
                    <div class="flex justify-between items-center pt-3 font-black text-sm">
                        <span>Total</span>
                        <span class="text-indigo-600">${formatRupiah(order.total_price)}</span>
                    </div>
                </div>
            </div>
        `;
    } catch (err) {
        content.innerHTML = `<p class="text-center text-red-500 text-sm">Gagal memuat detail: ${err.message}</p>`;
    }
}

function closeOrderModal() {
    const modal = document.getElementById('order-modal');
    if (modal) modal.classList.add('hidden');
    currentOrderId = null;
}

async function updateOrderStatus() {
    if (!currentOrderId) return;
    const statusEl = document.getElementById('modal-status-select');
    if (!statusEl) return;

    const newStatus = statusEl.value;
    try {
        const res = await fetch(`${API_BASE}/orders/${currentOrderId}/status`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ status: newStatus })
        });
        if (!res.ok) throw new Error('Gagal update status');
        alert(`Status pesanan berhasil diubah ke: ${newStatus}`);
        closeOrderModal();
        loadAdminOrders();
    } catch (err) {
        alert(err.message);
    }
}

// ===================== HELPERS =====================
function formatRupiah(amount) {
    if (!amount) return 'Rp 0';
    return 'Rp ' + parseFloat(amount).toLocaleString('id-ID');
}

function formatDate(dateStr) {
    if (!dateStr) return '-';
    try {
        const d = new Date(dateStr);
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
        return dateStr;
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function statusBadge(status) {
    const map = {
        pending: 'bg-yellow-100 text-yellow-700',
        processing: 'bg-blue-100 text-blue-700',
        delivered: 'bg-purple-100 text-purple-700',
        completed: 'bg-green-100 text-green-700',
        cancelled: 'bg-red-100 text-red-700'
    };
    const cls = map[status] || 'bg-gray-100 text-gray-700';
    return `<span class="px-3 py-1 rounded-full text-[10px] font-black ${cls}">${status || 'unknown'}</span>`;
}

// Close modal on backdrop click
document.addEventListener('click', function(e) {
    const modal = document.getElementById('order-modal');
    if (modal && e.target === modal) closeOrderModal();
});
