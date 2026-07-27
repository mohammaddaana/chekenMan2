// ==========================================================================
// تشيكن مان — ملف السلة والتسجيل التلقائي الذكي للعملاء
// ==========================================================================

// 🚀 إدارة التخزين LocalStorage (متاحة عالمياً)
window.Store = {
  getUsers(){ try { return JSON.parse(localStorage.getItem('cm_users')) || {}; } catch(e){ return {}; } },
  saveUsers(u){ localStorage.setItem('cm_users', JSON.stringify(u)); },
  getSession(){ try { return JSON.parse(localStorage.getItem('cm_session')); } catch(e){ return null; } },
  setSession(phone){ localStorage.setItem('cm_session', JSON.stringify({ phone })); },
  clearSession(){ localStorage.removeItem('cm_session'); },
  getCart(){ try { return JSON.parse(localStorage.getItem('cm_cart')) || []; } catch(e){ return []; } },
  saveCart(c){ localStorage.setItem('cm_cart', JSON.stringify(c)); },
  
  // 🔑 قراءة بيانات الأدمن المخزنة
  getAdmin(){ try { return JSON.parse(localStorage.getItem('cm_admin_creds')); } catch(e){ return null; } }
};

document.addEventListener('DOMContentLoaded', () => {

  const WHATSAPP_NUMBER = '962790605057';

  // 1. حقن عناصر السلة وواجهات الحساب بصفحة الـ HTML تلقائياً
  function injectCartAndAuthHTML() {
    if (document.getElementById('dynamic-cart-auth-wrap')) return;

    const wrapper = document.createElement('div');
    wrapper.id = 'dynamic-cart-auth-wrap';
    wrapper.innerHTML = `
      <!-- الخلفية المعتمة -->
      <div class="overlay" id="overlay"></div>

      <!-- فقاعة السلة العائمة + لوحة العناصر -->
      <button type="button" class="cart-bubble" id="cartBubble" aria-label="صحنك">
        <i class="fa-vellum fa-solid fa-utensils"></i>        
        <span class="cart-badge" id="cartBadge" style="display:none;">0</span>
      </button>

      <div class="cart-panel" id="cartPanel">
        <div class="panel-head">
          <h3>صحنك <i class="fa-vellum fa-solid fa-utensils"></i></h3>
          <button type="button" class="panel-close" id="cartClose">✕</button>
        </div>
        <div class="cart-items" id="cartItems">
          <p class="cart-empty" id="cartEmptyMsg">السلة فاضية لهلق، ابدأ تصفح المنيو وأضف أصنافك المفضلة!</p>
        </div>
        <div class="cart-footer">
          <div class="cart-total-row"><span>المجموع</span><span id="cartTotal">0.00 JD</span></div>
          <div id="cartPointsHint" class="points-hint"></div>
          <form id="checkoutForm" class="checkout-form">
            <input type="text" id="checkoutName" placeholder="اسمك الكامل" required>
            <input type="tel" id="checkoutPhone" placeholder="رقم الهاتف" required>
            <button type="submit" class="btn btn-call" style="width:100%;">تأكيد الطلب عبر واتساب</button>
            <p class="checkout-msg" id="checkoutMsg"></p>
          </form>
        </div>
      </div>

      <!-- نافذة التسجيل والدخول والنقاط -->
      <div class="auth-modal" id="authModal">
        <div class="auth-box">
          <button type="button" class="panel-close" id="authClose" style="position:absolute; top:14px; left:14px;">✕</button>

          <div class="auth-tabs" id="authTabsWrap">
            <button type="button" class="auth-tab active" data-tab="login">تسجيل الدخول</button>
            <button type="button" class="auth-tab" data-tab="register">حساب جديد</button>
          </div>

          <!-- نموذج تسجيل الدخول -->
          <form id="loginForm" class="auth-form active">
            <input type="text" id="loginPhone" placeholder="رقم الهاتف أو اسم المستخدم" required autocomplete="off">
            <input type="password" id="loginPass" placeholder="كلمة المرور" required>
            <button type="submit" class="btn btn-call" style="width:100%">دخول</button>
            <p class="auth-msg" id="loginMsg"></p>
          </form>

          <!-- نموذج حساب جديد -->
          <form id="registerForm" class="auth-form">
            <input type="text" id="regName" placeholder="اسمك" required>
            <input type="tel" id="regPhone" placeholder="رقم الهاتف" required>
            <input type="password" id="regPass" placeholder="كلمة مرور" required>
            <button type="submit" class="btn btn-call" style="width:100%">إنشاء حساب</button>
            <p class="auth-msg" id="regMsg"></p>
          </form>

          <!-- لوحة عرض حساب الزبون ونقاطه -->
          <div id="accountView" style="display:none;">
            <h3 style="text-align:center; color:var(--maroon-dark); font-size:19px; margin-bottom:6px;">أهلاً، <span id="accName"></span></h3>
            <div class="points-display"><span id="accPoints">0</span> نقطة</div>
            <p class="points-note">كل دينار بتصرفه = نقطة وحدة. اجمعها مع كل طلب من السلة.</p>
            <button type="button" class="btn btn-outline-gold" id="logoutBtn" style="width:100%; border-color:var(--maroon-dark); color:var(--maroon-dark);">تسجيل خروج</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrapper);
  }

  injectCartAndAuthHTML();

  function normalizePhone(phone){ return (phone || '').replace(/[^\d]/g, ''); }
  function getCurrentUser(){
    const session = window.Store.getSession();
    if (!session) return null;
    return window.Store.getUsers()[session.phone] || null;
  }

  // التحكم بقائمة الموبايل (الهامبرغر)
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const headerCta = document.getElementById('headerCta');
  if (hamburgerBtn && headerCta) {
    hamburgerBtn.addEventListener('click', () => {
      hamburgerBtn.classList.toggle('open');
      headerCta.classList.toggle('open');
    });
    headerCta.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      hamburgerBtn.classList.remove('open');
      headerCta.classList.remove('open');
    }));
  }

  // ربط أحداث السلة والحساب
  const overlay = document.getElementById('overlay');
  const cartBubble = document.getElementById('cartBubble');
  const cartPanel = document.getElementById('cartPanel');
  const cartClose = document.getElementById('cartClose');
  const cartItemsBox = document.getElementById('cartItems');
  const cartEmptyMsg = document.getElementById('cartEmptyMsg');
  const cartTotalEl = document.getElementById('cartTotal');
  const cartBadge = document.getElementById('cartBadge');
  const cartPointsHint = document.getElementById('cartPointsHint');
  const checkoutForm = document.getElementById('checkoutForm');
  const checkoutName = document.getElementById('checkoutName');
  const checkoutPhone = document.getElementById('checkoutPhone');

  function closeAllPanels(){
    if (cartPanel) cartPanel.classList.remove('show');
    if (document.getElementById('authModal')) document.getElementById('authModal').classList.remove('show');
    if (overlay) overlay.classList.remove('show');
  }
  if (overlay) overlay.addEventListener('click', closeAllPanels);

  function renderCart(){
    const cart = window.Store.getCart();
    if (!cartItemsBox) return;
    cartItemsBox.innerHTML = '';

    if (cart.length === 0) {
      if (cartEmptyMsg) cartEmptyMsg.style.display = 'block';
    } else {
      if (cartEmptyMsg) cartEmptyMsg.style.display = 'none';
      cart.forEach(item => {
        const row = document.createElement('div');
        row.className = 'cart-item';
        row.dataset.id = item.id;
        row.innerHTML = `
          <div class="ci-info"><b>${item.name}</b><span>${item.price.toFixed(2)} JD × ${item.qty}</span></div>
          <div class="ci-qty">
            <button type="button" class="qty-btn minus">-</button>
            <span>${item.qty}</span>
            <button type="button" class="qty-btn plus">+</button>
          </div>
          <button type="button" class="ci-remove">🗑</button>
        `;
        cartItemsBox.appendChild(row);
      });
    }

    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    if (cartTotalEl) cartTotalEl.textContent = total.toFixed(2) + ' JD';

    const count = cart.reduce((sum, i) => sum + i.qty, 0);
    if (cartBadge) {
      cartBadge.textContent = count;
      cartBadge.style.display = count > 0 ? 'flex' : 'none';
    }

    const user = getCurrentUser();
    if (cartPointsHint) {
      if (user) {
        cartPointsHint.textContent = `بتكسب ${Math.floor(total)} نقطة على هالطلب (رصيدك الحالي: ${user.points} نقطة)`;
      } else if (total > 0) {
        cartPointsHint.innerHTML = '<a href="#" id="cartLoginLink" style="text-decoration:underline;">سجّل دخول أو أنشئ حساب</a> عشان تجمع نقاط';
        const link = document.getElementById('cartLoginLink');
        if (link) link.addEventListener('click', (e) => { e.preventDefault(); openAuthModal(); });
      } else {
        cartPointsHint.textContent = '';
      }
    }

    if (checkoutName && checkoutPhone) {
      if (user) {
        checkoutName.value = user.name;
        checkoutPhone.value = user.phone;
        checkoutName.readOnly = true;
        checkoutPhone.readOnly = true;
      } else {
        checkoutName.readOnly = false;
        checkoutPhone.readOnly = false;
      }
    }
  }

  function addToCart(id, name, price){
    const cart = window.Store.getCart();
    const existing = cart.find(i => i.id === id);
    if (existing) { existing.qty += 1; }
    else { cart.push({ id, name, price, qty: 1 }); }
    window.Store.saveCart(cart);
    renderCart();
  }

  if (cartBubble) cartBubble.addEventListener('click', () => { closeAllPanels(); renderCart(); cartPanel.classList.add('show'); overlay.classList.add('show'); });
  if (cartClose) cartClose.addEventListener('click', closeAllPanels);

  if (cartItemsBox) {
    cartItemsBox.addEventListener('click', (e) => {
      const row = e.target.closest('.cart-item');
      if (!row) return;
      const id = row.dataset.id;
      let cart = window.Store.getCart();
      const item = cart.find(i => i.id === id);
      if (!item) return;

      if (e.target.classList.contains('plus')) item.qty += 1;
      else if (e.target.classList.contains('minus')) item.qty -= 1;
      else if (e.target.classList.contains('ci-remove')) item.qty = 0;

      cart = cart.filter(i => i.qty > 0);
      window.Store.saveCart(cart);
      renderCart();
    });
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.mini-add, .add-to-cart, .mini-call');
    if (!btn) return;
    const id = btn.dataset.id;
    const card = btn.closest('.menu-card, .ticket');
    const name = btn.dataset.name || card?.querySelector('h3, h4')?.textContent || 'صنف من المنيو';
    const price = parseFloat(btn.dataset.price);
    if (id && !isNaN(price)) addToCart(id, name, price);
  });

  // تأكيد الطلب عبر واتساب
  if (checkoutForm) {
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const cart = window.Store.getCart();
      if (cart.length === 0) return;
      const name = checkoutName.value.trim();
      const phone = normalizePhone(checkoutPhone.value);
      if (!name || !phone) return;

      const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
      let lines = ['طلب جديد من تشيكن مان 🍗', `الاسم: ${name}`, `الهاتف: ${phone}`, '', 'تفاصيل الطلب:'];
      cart.forEach(i => { lines.push(`- ${i.name} × ${i.qty} = ${(i.price * i.qty).toFixed(2)} JD`); });
      lines.push('', `المجموع: ${total.toFixed(2)} JD`);

      const user = getCurrentUser();
      if (user) {
        const earned = Math.floor(total);
        lines.push(`النقاط المكتسبة: ${earned} نقطة`);
        const users = window.Store.getUsers();
        if (users[user.phone]) {
          users[user.phone].points = (users[user.phone].points || 0) + earned;
          window.Store.saveUsers(users);
        }
      }

      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
      window.Store.saveCart([]);
      renderCart();
    });
  }

  // إدارة تسجيل الدخول والتبويبات
  const accountBtn = document.getElementById('accountBtn');
  const authModal = document.getElementById('authModal');
  const authClose = document.getElementById('authClose');
  const authTabs = document.querySelectorAll('.auth-tab');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');

  function openAuthModal(){
    closeAllPanels();
    refreshAccountUI();
    if (authModal) authModal.classList.add('show');
    if (overlay) overlay.classList.add('show');
  }
  if (accountBtn) accountBtn.addEventListener('click', openAuthModal);
  if (authClose) authClose.addEventListener('click', closeAllPanels);

  authTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      authTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;
      if (loginForm) loginForm.classList.toggle('active', target === 'login');
      if (registerForm) registerForm.classList.toggle('active', target === 'register');
    });
  });

  function refreshAccountUI(){
    const user = getCurrentUser();
    if (user) {
      if (accountBtn) accountBtn.textContent = ` ${user.name.split(' ')[0]} — ${user.points} نقطة`;
      if (document.getElementById('authTabsWrap')) document.getElementById('authTabsWrap').style.display = 'none';
      if (loginForm) loginForm.classList.remove('active');
      if (registerForm) registerForm.classList.remove('active');
      if (document.getElementById('accountView')) document.getElementById('accountView').style.display = 'block';
      if (document.getElementById('accName')) document.getElementById('accName').textContent = user.name;
      if (document.getElementById('accPoints')) document.getElementById('accPoints').textContent = user.points;
    } else {
      if (accountBtn) accountBtn.textContent = ' تسجيل الدخول';
      if (document.getElementById('authTabsWrap')) document.getElementById('authTabsWrap').style.display = 'flex';
      if (document.getElementById('accountView')) document.getElementById('accountView').style.display = 'none';
    }
    renderCart();
  }

  // 🔑 معالجة تسجيل الدخول (أدمن أو عميل عادي)
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const phoneInput = document.getElementById('loginPhone').value.trim();
      const passInput = document.getElementById('loginPass').value.trim();
      const phone = normalizePhone(phoneInput);

      // 🔑 1. جلب بيانات الأدمن المخزنة إن وجدت
      const savedAdmin = window.Store.getAdmin();
      
      // اسم المستخدم المقبول للأدمن (إما admin أو الاسم المخزن في cm_admin_creds)
      const validAdminUser = savedAdmin ? savedAdmin.user : 'admin';
      // كلمة المرور المقبولة للأدمن (إما الكلمة المخزنة أو admin123)
      const validAdminPass = savedAdmin ? savedAdmin.pass : 'admin123';

      // فحص هل المدخلات تطابق الأدمن؟
      if (phoneInput.toLowerCase() === validAdminUser.toLowerCase() && passInput === validAdminPass) {
        // تفعيل جلسة الأدمن
        localStorage.setItem('cm_admin_session', 'true');
        loginForm.reset();
        closeAllPanels();
        
        // 🚀 التوجيه تلقائياً إلى صفحة الأدمن داخل مجلد admin/index.html
        window.location.href = 'admin/index.html';
        return;
      }

      // 👤 2. تسجيل دخول الزبون العادي (إذا لم يكن أدمن)
      const user = window.Store.getUsers()[phone];
      if (user && user.password === passInput) {
        window.Store.setSession(phone);
        loginForm.reset();
        refreshAccountUI();
        closeAllPanels();
      } else {
        const msgEl = document.getElementById('loginMsg');
        if (msgEl) msgEl.textContent = 'بيانات الدخول غير صحيحة!';
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('regName').value.trim();
      const phone = normalizePhone(document.getElementById('regPhone').value);
      const pass = document.getElementById('regPass').value;
      if (name && phone && pass) {
        const users = window.Store.getUsers();
        users[phone] = { name, phone, password: pass, points: 0, createdAt: Date.now() };
        window.Store.saveUsers(users);
        window.Store.setSession(phone);
        registerForm.reset();
        refreshAccountUI();
        closeAllPanels();
      }
    });
  }

  if (document.getElementById('logoutBtn')) {
    document.getElementById('logoutBtn').addEventListener('click', () => {
      window.Store.clearSession();
      refreshAccountUI();
      closeAllPanels();
    });
  }

  renderCart();
  refreshAccountUI();
});