// ==========================================================================
// تشيكن مان — لوحة التحكّم المتقدمة الشاملة (بدون ريفرش + تجاوز امتلاد الذاكرة + ضغط الصور)
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {

  // ==========================================
  // الجزء 1: الإعدادات العامة والمتغيرات الأساسية
  // ==========================================
  const API_URL = '../api.php';
  let currentCategoryFilter = null;

  const categoriesList = [
    { key: "burger", name: "البرغر" },
    { key: "snacks", name: "السناكات" },
    { key: "brosted", name: "البروستد والكرسبي" },
    { key: "saving", name: "وجبات التوفير" },
    { key: "kids", name: "وجبات الأطفال" },
    { key: "fries", name: "البطاطا والإضافات" },
    { key: "sauces", name: "الصوصات" }
  ];

  // ==========================================
  // الجزء 2: دوال التعامل مع الملفات والصور الآمنة
  // ==========================================
  async function fetchFile(file) {
    try {
      const res = await fetch(`${API_URL}?action=${file}&_t=${Date.now()}`);
      if (res.ok) return await res.json();
    } catch(e) {}
    return JSON.parse(localStorage.getItem('cm_file_' + file)) || [];
  }

  // 🛡️ دالة الحفظ الآمنة: تتجاوز امتلاء الذاكرة وتعتمد على السيرفر مباشرة
  async function saveFile(file, content) {
    try {
      localStorage.setItem('cm_file_' + file, JSON.stringify(content));
    } catch (e) {
      console.warn('ملاحظة: ذاكرة المتصفح ممتلئة، يتم الحفظ عبر السيرفر.');
    }

    try {
      await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file, content })
      });
    } catch(e) {
      console.error('خطأ في الاتصال بالسيرفر للحفظ:', e);
    }
  }

  // ⚡ ضغط الصور الذكي لتفادي أي أخطاء حجم
  function handleImageUpload(fileInput, callback) {
    const file = fileInput ? fileInput.files[0] : null;
    if (!file) {
      callback(null);
      return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        const MAX_WIDTH = 400; 
        const MAX_HEIGHT = 400;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
        callback(compressedBase64);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function setupImagePreview(fileInputId, previewImgId, previewBoxId) {
    setTimeout(() => {
      const input = document.getElementById(fileInputId);
      const img = document.getElementById(previewImgId);
      const box = document.getElementById(previewBoxId);
      if (input && img && box) {
        input.addEventListener('change', () => {
          const file = input.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
              img.src = e.target.result;
              box.style.display = 'block';
            };
            reader.readAsDataURL(file);
          } else {
            box.style.display = 'none';
          }
        });
      }
    }, 100);
  }

  function normalizeItem(item, catKey) {
    const id = item.id || catKey + '_' + Math.random().toString(36).substr(2, 7);
    const name = item.sandwichName || item.name || 'صنف بدون اسم';
    const price = parseFloat(item.basePrice || item.price || 0);
    const desc = item.sandwichDesc || item.desc || '';
    const mealName = item.mealName || '';
    const mealPrice = parseFloat(item.mealPrice || 0);
    const mealDesc = item.mealDesc || '';
    const hasMeal = Boolean(item.hasMeal || item.hasOptions === 1 || mealPrice > 0);
    const img = item.img || '../images/G.png';

    return { id, name, price, desc, mealName, mealPrice, mealDesc, hasMeal, img, cat: catKey };
  }

  function createFoodCardHtml(item) {
    return `
      <div class="cms-item-card" id="food-card-${item.id}">
        <div class="card-thumb"><img src="${item.img}" alt=""></div>
        <div class="card-details">
          <h4>${item.name}</h4>
          <div class="price-tag">${item.price.toFixed(2)} JD ${item.hasMeal ? ' | وجبة: ' + item.mealPrice.toFixed(2) + ' JD' : ''}</div>
          <p class="desc">${item.desc}</p>
        </div>
        <div class="card-actions-bar">
          <button class="edit-food-btn btn-card-action btn-card-edit" data-id="${item.id}"><i class="fa-solid fa-pen-to-square"></i> تعديل</button>
          <button class="del-food-btn btn-card-action btn-card-del" data-id="${item.id}"><i class="fa-solid fa-trash-can"></i> حذف</button>
        </div>
      </div>
    `;
  }

  function createDrinkCardHtml(d, idx) {
    return `
      <div class="cms-item-card" id="drink-card-${idx}">
        <div class="card-thumb"><img src="${d.img || '../images/G.png'}" alt=""></div>
        <div class="card-details">
          <h4>${d.name || d.sandwichName}</h4>
          <div class="price-tag">${parseFloat(d.price || d.basePrice || 0).toFixed(2)} JD</div>
          <p class="desc">${d.desc || ''}</p>
        </div>
        <div class="card-actions-bar">
          <button class="edit-drink-btn btn-card-action btn-card-edit" data-idx="${idx}"><i class="fa-solid fa-pen-to-square"></i> تعديل</button>
          <button class="del-drink-btn btn-card-action btn-card-del" data-idx="${idx}"><i class="fa-solid fa-trash-can"></i> حذف</button>
        </div>
      </div>
    `;
  }

  // ==========================================
  // الجزء 3: بناء لوحة التحكم وتسجيل الدخول
  // ==========================================
  async function renderAdminDashboard() {
    const adminApp = document.getElementById('adminApp');
    if (!adminApp) return;

    if (localStorage.getItem('cm_admin_session') !== 'true') {
      const settings = await fetchFile('settings');
      adminApp.innerHTML = `
        <div class="admin-login-box">
          <div class="login-logo-wrap">
            <img src="${settings.logoUrl || '../images/logo1.png'}" onerror="this.src='../images/logo1.png'" alt="Logo" class="login-logo">
          </div>
          <h2>دخول لوحة التحكّم</h2>
          <form id="adminLoginForm">
            <input type="text" id="adminUser" placeholder="اسم المستخدم" required autocomplete="off">
            <input type="password" id="adminPass" placeholder="كلمة المرور" required>
            <button type="submit" class="btn btn-call">تسجيل الدخول</button>
            <p id="adminLoginMsg" style="color:#e74c3c; font-weight:bold; margin-top:12px; font-size:14px;"></p>
          </form>
        </div>
      `;

      document.getElementById('adminLoginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const userInput = document.getElementById('adminUser').value.trim();
        const passInput = document.getElementById('adminPass').value.trim();

        if (userInput.toLowerCase() === 'admin' && passInput === 'admin123') {
          localStorage.setItem('cm_admin_session', 'true');
          renderAdminDashboard();
        } else {
          document.getElementById('adminLoginMsg').textContent = 'بيانات الدخول غير صحيحة!';
        }
      });
      return;
    }

    // ==========================================
    // الجزء 4: تحميل البيانات
    // ==========================================
    let currentCategoryItems = [];
    let rawCategoryData = [];
    if (currentCategoryFilter) {
      rawCategoryData = await fetchFile(`food/${currentCategoryFilter}`);
      currentCategoryItems = rawCategoryData.map(i => normalizeItem(i, currentCategoryFilter));
    }

    const drinks = await fetchFile('drinks');
    const promo = await fetchFile('promo');
    const reviews = await fetchFile('reviews');
    const settings = await fetchFile('settings');
    const usersObj = JSON.parse(localStorage.getItem('cm_users')) || {};
    const users = Object.values(usersObj);

    // ==========================================
    // الجزء 5: طباعة هيكل الواجهة HTML
    // ==========================================
    adminApp.innerHTML = `
      <div class="cms-layout">
        <aside class="cms-sidebar">
          <div class="sidebar-brand">
            <img src="${settings.logoUrl || '../images/logo1.png'}" onerror="this.src='../images/logo1.png'" alt="Logo" class="sidebar-logo">
            <h3>${settings.siteName || 'تشيكن مان'}</h3>
          </div>

          <div class="collections-group">
            <span class="group-title">المجموعات وإدارة المنيو</span>
            <button class="nav-item active" data-tab="tab-food"><i class="fa-solid fa-burger"></i> قائمة الطعام</button>
            <button class="nav-item" data-tab="tab-drinks"><i class="fa-solid fa-glass-water"></i> قسم المشروبات</button>
            <button class="nav-item" data-tab="tab-promo"><i class="fa-solid fa-bullhorn"></i> شاشة العرض (Promo)</button>
            <button class="nav-item" data-tab="tab-reviews"><i class="fa-solid fa-star"></i> تقييمات العملاء</button>
            <button class="nav-item" data-tab="tab-users"><i class="fa-solid fa-users"></i> المسجلين والنقاط</button>
            <button class="nav-item" data-tab="tab-settings"><i class="fa-solid fa-gear"></i> الشعار والإعدادات</button>
          </div>

          <div class="sidebar-footer">
            <button type="button" id="adminLogoutBtn" class="btn btn-logout"><i class="fa-solid fa-right-from-bracket"></i> تسجيل الخروج</button>
          </div>
        </aside>

        <main class="cms-main">
          <header class="cms-header">
            <div class="header-title">لوحة إدارة المحتوى والمنيو الذكية</div>
            <div style="display:flex; align-items:center; gap:15px;">
              <span style="background:rgba(212,175,55,0.15); color:var(--gold-bright); padding:5px 12px; border-radius:15px; font-size:12px; border:1px solid var(--border-color);">
                👥 عدد مستخدمي التطبيق: <b id="header-user-count">${users.length}</b>
              </span>
              <div class="admin-profile"><i class="fa-solid fa-user-shield"></i> أدمن تشيكن مان</div>
            </div>
          </header>

          <div class="cms-body">
            <!-- 1. قائمة الطعام -->
            <section class="cms-panel active" id="tab-food">
              ${currentCategoryFilter === null ? `
                <div class="panel-top-bar"><h2>أقسام قائمة الطعام</h2></div>
                <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap:20px; margin-top:10px;">
                  ${categoriesList.map(cat => `
                    <div class="category-card-btn" data-cat="${cat.key}" style="background:var(--maroon-card); border:1px solid var(--border-color); border-radius:12px; padding:35px 20px; cursor:pointer; text-align:center; transition:all 0.3s;">
                      <h3 style="color:var(--gold-bright); font-size:20px;">${cat.name}</h3>
                    </div>
                  `).join('')}
                </div>
              ` : `
                <div class="panel-top-bar">
                  <div style="display:flex; align-items:center; gap:12px;">
                    <button id="backToCategories" class="btn" style="background:var(--maroon-card); border:1px solid var(--border-color); color:var(--gold-bright); font-size:14px;">← العودة للأقسام</button>
                    <h2>قسم: ${categoriesList.find(c => c.key === currentCategoryFilter)?.name} (<span id="title-food-count">${currentCategoryItems.length}</span>)</h2>
                  </div>
                  <button class="btn btn-add-pts" id="toggleAddFood">+ إضافة صنف جديد</button>
                </div>

                <div id="addFoodWrap" class="cms-card-form" style="display:none; margin-bottom:25px; position:relative;">
                  <button type="button" class="close-form-btn" id="closeAddFoodBtn" style="position:absolute; top:15px; left:15px; background:rgba(232,67,46,0.2); color:#ff8b7b; border:1px solid var(--chili); width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:16px; font-weight:bold;">✕</button>
                  <h3 style="color:var(--gold-bright); margin-bottom:18px;">إضافة صنف بقسم (${categoriesList.find(c => c.key === currentCategoryFilter)?.name})</h3>
                  <form id="addFoodForm">
                    <div class="form-grid">
                      <div class="field-wrap">
                        <label>نوع الخيارات:</label>
                        <select id="fTypeSelect">
                          <option value="single">ساندويش / صنف عادي فقط</option>
                          <option value="meal_option">يتيح خيارين (ساندويش + وجبة)</option>
                        </select>
                      </div>
                      <div class="field-wrap"><label>الاسم:</label><input type="text" id="fName" required></div>
                      <div class="field-wrap"><label>السعر الأساسي (JD):</label><input type="number" step="0.01" id="fBasePrice" required></div>
                      <div class="field-wrap full-width"><label>الوصف:</label><textarea id="fDesc" rows="2" required></textarea></div>
                      
                      <div id="mealFieldsWrap" class="field-wrap full-width meal-fields-box" style="display:none;">
                        <div class="sub-section-title" style="color:var(--gold-bright); margin-bottom:10px;"><i class="fa-solid fa-utensils"></i> تفاصيل الوجبة:</div>
                        <div class="form-grid">
                          <div class="field-wrap"><label>اسم الوجبة:</label><input type="text" id="fMealName"></div>
                          <div class="field-wrap"><label>سعر الوجبة (JD):</label><input type="number" step="0.01" id="fMealPrice"></div>
                          <div class="field-wrap full-width"><label>وصف الوجبة:</label><textarea id="fMealDesc" rows="2"></textarea></div>
                        </div>
                      </div>

                      <div class="field-wrap full-width">
                        <label>صورة الصنف:</label>
                        <input type="file" id="fImgFile" accept="image/*">
                        <div id="fImgPreviewBox" class="img-preview-box" style="display:none;"><img id="fImgPreview" src="" alt="معاينة"></div>
                      </div>
                    </div>
                    <button type="submit" class="btn btn-call full-width" style="margin-top:20px;">حفظ الصنف</button>
                  </form>
                </div>

                <div id="editFoodWrap" class="cms-card-form" style="display:none; margin-bottom:25px; border:2px solid var(--gold); position:relative;">
                  <button type="button" class="close-form-btn" id="closeEditFoodBtn" style="position:absolute; top:15px; left:15px; background:rgba(232,67,46,0.2); color:#ff8b7b; border:1px solid var(--chili); width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:16px; font-weight:bold;">✕</button>
                  <h3 style="color:var(--gold-bright); margin-bottom:18px;">تعديل الصنف</h3>
                  <form id="editFoodForm">
                    <input type="hidden" id="editFoodId">
                    <div class="form-grid">
                      <div class="field-wrap">
                        <label>نوع الخيارات:</label>
                        <select id="editFTypeSelect">
                          <option value="single">ساندويش / صنف عادي فقط</option>
                          <option value="meal_option">يتيح خيارين (ساندويش + وجبة)</option>
                        </select>
                      </div>
                      <div class="field-wrap"><label>اسم الصنف:</label><input type="text" id="editFName" required></div>
                      <div class="field-wrap"><label>السعر (JD):</label><input type="number" step="0.01" id="editFBasePrice" required></div>
                      <div class="field-wrap full-width"><label>الوصف:</label><textarea id="editFDesc" rows="2" required></textarea></div>

                      <div id="editMealFieldsWrap" class="field-wrap full-width meal-fields-box" style="display:none;">
                        <div class="sub-section-title" style="color:var(--gold-bright); margin-bottom:10px;"><i class="fa-solid fa-utensils"></i> تفاصيل الوجبة:</div>
                        <div class="form-grid">
                          <div class="field-wrap"><label>اسم الوجبة:</label><input type="text" id="editFMealName"></div>
                          <div class="field-wrap"><label>سعر الوجبة (JD):</label><input type="number" step="0.01" id="editFMealPrice"></div>
                          <div class="field-wrap full-width"><label>وصف الوجبة:</label><textarea id="editFMealDesc" rows="2"></textarea></div>
                        </div>
                      </div>

                      <div class="field-wrap full-width">
                        <label>تغيير الصورة:</label>
                        <input type="file" id="editFImgFile" accept="image/*">
                        <div id="editFImgPreviewBox" class="img-preview-box" style="display:none;"><img id="editFImgPreview" src="" alt="معاينة"></div>
                      </div>
                    </div>
                    <button type="submit" class="btn btn-call full-width" style="margin-top:20px;">تحديث التعديل</button>
                  </form>
                </div>

                <div class="grid-cards" id="food-items-container">
                  ${currentCategoryItems.length === 0 ? 
                    '<p id="empty-food-msg" style="color:var(--text-muted); padding:20px;">لا توجد أصناف مضافة حالياً.</p>' : 
                    currentCategoryItems.map(item => createFoodCardHtml(item)).join('')
                  }
                </div>
              `}
            </section>

            <!-- 2. المشروبات -->
            <section class="cms-panel" id="tab-drinks">
              <div class="panel-top-bar">
                <h2>إدارة قسم المشروبات <span id="title-drinks-count">(${drinks.length})</span></h2>
                <button class="btn btn-add-pts" id="toggleAddDrink">+ إضافة مشروب جديد</button>
              </div>

              <div id="addDrinkWrap" class="cms-card-form" style="display:none; margin-bottom:25px; position:relative;">
                <button type="button" class="close-form-btn" id="closeAddDrinkBtn" style="position:absolute; top:15px; left:15px; background:rgba(232,67,46,0.2); color:#ff8b7b; border:1px solid var(--chili); width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:16px; font-weight:bold;">✕</button>
                <form id="addDrinkForm" class="form-grid">
                  <div class="field-wrap"><label>اسم المشروب:</label><input type="text" id="dName" required></div>
                  <div class="field-wrap"><label>السعر (JD):</label><input type="number" step="0.01" id="dPrice" required></div>
                  <div class="field-wrap full-width"><label>وصف المشروب:</label><input type="text" id="dDesc"></div>
                  <div class="field-wrap full-width">
                    <label>تحميل صورة المشروب:</label>
                    <input type="file" id="dImgFile" accept="image/*">
                    <div id="dImgPreviewBox" class="img-preview-box" style="display:none;"><img id="dImgPreview" src="" alt="معاينة"></div>
                  </div>
                  <button type="submit" class="btn btn-call full-width">حفظ المشروب</button>
                </form>
              </div>

              <div id="editDrinkWrap" class="cms-card-form" style="display:none; margin-bottom:25px; border:2px solid var(--gold); position:relative;">
                <button type="button" class="close-form-btn" id="closeEditDrinkBtn" style="position:absolute; top:15px; left:15px; background:rgba(232,67,46,0.2); color:#ff8b7b; border:1px solid var(--chili); width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:16px; font-weight:bold;">✕</button>
                <h3 style="color:var(--gold-bright); margin-bottom:18px;">تعديل المشروب</h3>
                <form id="editDrinkForm" class="form-grid">
                  <input type="hidden" id="editDrinkIdx">
                  <div class="field-wrap"><label>اسم المشروب:</label><input type="text" id="editDName" required></div>
                  <div class="field-wrap"><label>السعر (JD):</label><input type="number" step="0.01" id="editDPrice" required></div>
                  <div class="field-wrap full-width"><label>وصف المشروب:</label><input type="text" id="editDDesc"></div>
                  <div class="field-wrap full-width">
                    <label>تغيير صورة المشروب:</label>
                    <input type="file" id="editDImgFile" accept="image/*">
                    <div id="editDImgPreviewBox" class="img-preview-box" style="display:none;"><img id="editDImgPreview" src="" alt="معاينة"></div>
                  </div>
                  <button type="submit" class="btn btn-call full-width">حفظ تعديل المشروب</button>
                </form>
              </div>

              <div class="grid-cards" id="drinks-items-container">
                ${drinks.map((d, idx) => createDrinkCardHtml(d, idx)).join('')}
              </div>
            </section>

            <!-- 3. شاشة العرض -->
            <section class="cms-panel" id="tab-promo">
              <div class="panel-top-bar"><h2>إدارة العرض المنبثق</h2></div>
              <div class="cms-card-form">
                <form id="promoForm" class="form-grid">
                  <div class="field-wrap"><label>شارة العرض:</label><input type="text" id="prBadge" value="${promo.badge || ''}"></div>
                  <div class="field-wrap"><label>العنوان:</label><input type="text" id="prTitle" value="${promo.title || ''}"></div>
                  <div class="field-wrap full-width"><label>السعر (JD):</label><input type="text" id="prPrice" value="${promo.price || ''}"></div>
                  <div class="field-wrap full-width"><label>الوصف:</label><textarea id="prDesc" rows="2">${promo.desc || ''}</textarea></div>
                  <div class="field-wrap full-width"><label>المحتويات (مفصولة بفاصلة ,):</label><input type="text" id="prItems" value="${(promo.items || []).join(', ')}"></div>
                  
                  <div class="field-wrap full-width" style="display:flex; justify-content:flex-end; gap:12px; margin-top:15px;">
                    <button type="button" id="deletePromoBtn" class="btn" style="background:rgba(232, 67, 46, 0.2); color:#ff8b7b; border:1px solid var(--chili); padding:10px 24px;">
                      <i class="fa-solid fa-trash-can"></i> حذف العرض
                    </button>
                    <button type="submit" class="btn btn-call" style="padding:10px 30px;">
                      <i class="fa-solid fa-floppy-disk"></i> حفظ التغييرات
                    </button>
                  </div>
                </form>
              </div>
            </section>

            <!-- 4. قسم التقييمات -->
            <section class="cms-panel" id="tab-reviews">
              <div class="panel-top-bar">
                <h2>إدارة تقييمات العملاء <span id="title-reviews-count">(${reviews.length})</span></h2>
                <button class="btn btn-add-pts" id="toggleAddReview">+ إضافة تقييم جديد</button>
              </div>

              <div id="addReviewWrap" class="cms-card-form" style="display:none; margin-bottom:25px; position:relative;">
                <button type="button" class="close-form-btn" id="closeAddReviewBtn" style="position:absolute; top:15px; left:15px; background:rgba(232,67,46,0.2); color:#ff8b7b; border:1px solid var(--chili); width:32px; height:32px; border-radius:50%; cursor:pointer; font-size:16px; font-weight:bold;">✕</button>
                <form id="addReviewForm" class="form-grid">
                  <div class="field-wrap"><label>اسم صاحب التقييم:</label><input type="text" id="rAuthor" required></div>
                  <div class="field-wrap"><label>عدد النجوم (1-5):</label><input type="number" min="1" max="5" id="rStars" value="5" required></div>
                  <div class="field-wrap full-width"><label>نص التقييم:</label><textarea id="rText" rows="2" required></textarea></div>
                  <button type="submit" class="btn btn-call full-width">إضافة للتقييمات</button>
                </form>
              </div>

              <div class="grid-cards" id="reviews-items-container">
                ${reviews.length === 0 ? '<p id="empty-reviews-msg" style="color:var(--text-muted); padding:20px;">لا توجد تقييمات حالياً.</p>' : 
                  reviews.map((rev, idx) => `
                    <div class="cms-item-card" id="review-card-${idx}">
                      <div style="color:var(--gold); font-size:18px; padding:12px 12px 4px;">${'★'.repeat(rev.stars || 5)}${'☆'.repeat(5 - (rev.stars || 5))}</div>
                      <div class="card-details" style="padding-top:4px;">
                        <p class="desc" style="font-size:13.5px; color:#fff; line-height:1.5;">"${rev.text}"</p>
                        <b style="color:var(--gold-bright); margin-top:8px; display:block;">— ${rev.author}</b>
                      </div>
                      <div class="card-actions-bar">
                        <button class="del-review-btn btn-card-action btn-card-del" data-idx="${idx}">
                          <i class="fa-solid fa-trash-can"></i> حذف التقييم
                        </button>
                      </div>
                    </div>
                  `).join('')
                }
              </div>
            </section>

            <!-- 5. العملاء والنقاط -->
            <section class="cms-panel" id="tab-users">
              <div class="panel-top-bar"><h2>العملاء المسجلون بالنظام (${users.length})</h2></div>
              <div class="table-responsive">
                <table>
                  <thead>
                    <tr>
                      <th>الاسم</th>
                      <th>رقم الهاتف</th>
                      <th>كلمة المرور</th>
                      <th>النقاط</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${users.length === 0 ? '<tr><td colspan="4" style="text-align:center;">لا يوجد عملاء مسجلون حالياً.</td></tr>' :
                      users.map(u => `
                        <tr>
                          <td><b>${u.name}</b></td>
                          <td>${u.phone}</td>
                          <td><code style="background:rgba(212,175,55,0.15); color:var(--gold-bright); padding:4px 8px; border-radius:6px; font-weight:bold;">${u.pass || u.password || 'غير مسجلة'}</code></td>
                          <td><span style="color:var(--gold-bright); font-weight:bold;">${u.points || 0} نقطة</span></td>
                        </tr>
                      `).join('')
                    }
                  </tbody>
                </table>
              </div>
            </section>

            <!-- 6. الشعار والإعدادات -->
            <section class="cms-panel" id="tab-settings">
              <div class="panel-top-bar"><h2>إعدادات الموقع والشعار</h2></div>
              <div class="cms-card-form">
                <form id="settingsForm" class="form-grid">
                  <div class="field-wrap full-width"><label>اسم المطعم:</label><input type="text" id="stName" value="${settings.siteName || 'تشيكن مان'}" required></div>
                  <div class="field-wrap full-width">
                    <label>صورة الشعار (logo1.png):</label>
                    <input type="file" id="stLogoFile" accept="image/*">
                    <div id="stLogoPreviewBox" class="img-preview-box" style="display:none;"><img id="stLogoPreview" src="" alt="الشعار"></div>
                  </div>
                  <div class="field-wrap full-width"><label>رقم الواتساب:</label><input type="text" id="stWa" value="${settings.whatsapp || ''}" required></div>
                  <button type="submit" class="btn btn-call">حفظ الإعدادات</button>
                </form>
              </div>
            </section>
          </div>
        </main>
      </div>
    `;

    // ==========================================
    // الجزء 6: التجهيز والتنقل بين التبويبات
    // ==========================================
    setupImagePreview('fImgFile', 'fImgPreview', 'fImgPreviewBox');
    setupImagePreview('editFImgFile', 'editFImgPreview', 'editFImgPreviewBox');
    setupImagePreview('dImgFile', 'dImgPreview', 'dImgPreviewBox');
    setupImagePreview('editDImgFile', 'editDImgPreview', 'editDImgPreviewBox');
    setupImagePreview('stLogoFile', 'stLogoPreview', 'stLogoPreviewBox');

    document.querySelectorAll('.cms-sidebar .nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.cms-sidebar .nav-item').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.cms-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.add('active');
      });
    });

    document.querySelectorAll('.category-card-btn').forEach(card => {
      card.addEventListener('click', () => {
        currentCategoryFilter = card.dataset.cat;
        renderAdminDashboard();
      });
    });

    const backBtn = document.getElementById('backToCategories');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        currentCategoryFilter = null;
        renderAdminDashboard();
      });
    }

    document.getElementById('adminLogoutBtn').addEventListener('click', () => {
      localStorage.removeItem('cm_admin_session');
      renderAdminDashboard();
    });

    // ==========================================
    // الجزء 7: التحديث المباشر السلس بدون ريفرش للطعام
    // ==========================================
    const toggleAddFood = document.getElementById('toggleAddFood');
    const addFoodWrap = document.getElementById('addFoodWrap');
    const closeAddFoodBtn = document.getElementById('closeAddFoodBtn');
    const fTypeSelect = document.getElementById('fTypeSelect');
    const mealFieldsWrap = document.getElementById('mealFieldsWrap');

    if (toggleAddFood && addFoodWrap) {
      toggleAddFood.addEventListener('click', () => {
        document.getElementById('editFoodWrap').style.display = 'none';
        addFoodWrap.style.display = addFoodWrap.style.display === 'none' ? 'block' : 'none';
      });
    }
    if (closeAddFoodBtn && addFoodWrap) {
      closeAddFoodBtn.addEventListener('click', () => addFoodWrap.style.display = 'none');
    }

    if (fTypeSelect && mealFieldsWrap) {
      fTypeSelect.addEventListener('change', () => {
        mealFieldsWrap.style.display = fTypeSelect.value === 'meal_option' ? 'block' : 'none';
      });
    }

    const addFoodForm = document.getElementById('addFoodForm');
    if (addFoodForm) {
      addFoodForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const imgInput = document.getElementById('fImgFile');
        handleImageUpload(imgInput, async (base64Img) => {
          const typeVal = document.getElementById('fTypeSelect').value;
          const newItem = {
            id: currentCategoryFilter + '_' + Math.random().toString(36).substr(2, 7),
            sandwichName: document.getElementById('fName').value.trim(),
            basePrice: parseFloat(document.getElementById('fBasePrice').value) || 0,
            sandwichDesc: document.getElementById('fDesc').value.trim(),
            hasMeal: typeVal === 'meal_option',
            hasOptions: typeVal === 'meal_option' ? 1 : 0,
            mealName: typeVal === 'meal_option' ? document.getElementById('fMealName').value.trim() : '',
            mealPrice: typeVal === 'meal_option' ? (parseFloat(document.getElementById('fMealPrice').value) || 0) : 0,
            mealDesc: typeVal === 'meal_option' ? document.getElementById('fMealDesc').value.trim() : '',
            img: base64Img || '../images/G.png'
          };

          rawCategoryData.push(newItem);
          await saveFile(`food/${currentCategoryFilter}`, rawCategoryData);

          const normalized = normalizeItem(newItem, currentCategoryFilter);
          const container = document.getElementById('food-items-container');
          const emptyMsg = document.getElementById('empty-food-msg');
          if (emptyMsg) emptyMsg.remove();

          container.insertAdjacentHTML('beforeend', createFoodCardHtml(normalized));
          bindFoodCardEvents(normalized.id);

          const foodCount = document.getElementById('title-food-count');
          if (foodCount) foodCount.textContent = rawCategoryData.length;

          addFoodForm.reset();
          addFoodWrap.style.display = 'none';
        });
      });
    }

    const editFoodWrap = document.getElementById('editFoodWrap');
    const closeEditFoodBtn = document.getElementById('closeEditFoodBtn');
    const editFTypeSelect = document.getElementById('editFTypeSelect');
    const editMealFieldsWrap = document.getElementById('editMealFieldsWrap');

    if (closeEditFoodBtn && editFoodWrap) {
      closeEditFoodBtn.addEventListener('click', () => editFoodWrap.style.display = 'none');
    }

    if (editFTypeSelect && editMealFieldsWrap) {
      editFTypeSelect.addEventListener('change', () => {
        editMealFieldsWrap.style.display = editFTypeSelect.value === 'meal_option' ? 'block' : 'none';
      });
    }

    function bindFoodCardEvents(id) {
      const card = document.getElementById(`food-card-${id}`);
      if (!card) return;

      const editBtn = card.querySelector('.edit-food-btn');
      if (editBtn) {
        editBtn.addEventListener('click', () => {
          const targetItem = rawCategoryData.find(i => (i.id === id || i.sandwichName === id));
          if (!targetItem) return;

          if (addFoodWrap) addFoodWrap.style.display = 'none';
          editFoodWrap.style.display = 'block';

          const norm = normalizeItem(targetItem, currentCategoryFilter);
          document.getElementById('editFoodId').value = norm.id;
          document.getElementById('editFName').value = norm.name;
          document.getElementById('editFBasePrice').value = norm.price;
          document.getElementById('editFDesc').value = norm.desc;

          if (norm.hasMeal) {
            editFTypeSelect.value = 'meal_option';
            editMealFieldsWrap.style.display = 'block';
            document.getElementById('editFMealName').value = norm.mealName;
            document.getElementById('editFMealPrice').value = norm.mealPrice;
            document.getElementById('editFMealDesc').value = norm.mealDesc;
          } else {
            editFTypeSelect.value = 'single';
            editMealFieldsWrap.style.display = 'none';
          }

          editFoodWrap.scrollIntoView({ behavior: 'smooth' });
        });
      }

      const delBtn = card.querySelector('.del-food-btn');
      if (delBtn) {
        delBtn.addEventListener('click', async () => {
          card.style.transition = 'all 0.3s';
          card.style.opacity = '0';
          card.style.transform = 'scale(0.8)';
          setTimeout(() => card.remove(), 300);

          rawCategoryData = rawCategoryData.filter(f => f.id !== id && f.sandwichName !== id);
          await saveFile(`food/${currentCategoryFilter}`, rawCategoryData);
          
          const foodCount = document.getElementById('title-food-count');
          if (foodCount) foodCount.textContent = rawCategoryData.length;
        });
      }
    }

    currentCategoryItems.forEach(item => bindFoodCardEvents(item.id));

    const editFoodForm = document.getElementById('editFoodForm');
    if (editFoodForm) {
      editFoodForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const idToEdit = document.getElementById('editFoodId').value;
        const imgInput = document.getElementById('editFImgFile');

        handleImageUpload(imgInput, async (base64Img) => {
          const typeVal = document.getElementById('editFTypeSelect').value;
          const idx = rawCategoryData.findIndex(i => (i.id === idToEdit || i.sandwichName === idToEdit));

          if (idx !== -1) {
            rawCategoryData[idx] = {
              ...rawCategoryData[idx],
              sandwichName: document.getElementById('editFName').value.trim(),
              basePrice: parseFloat(document.getElementById('editFBasePrice').value) || 0,
              sandwichDesc: document.getElementById('editFDesc').value.trim(),
              hasMeal: typeVal === 'meal_option',
              hasOptions: typeVal === 'meal_option' ? 1 : 0,
              mealName: typeVal === 'meal_option' ? document.getElementById('editFMealName').value.trim() : '',
              mealPrice: typeVal === 'meal_option' ? (parseFloat(document.getElementById('editFMealPrice').value) || 0) : 0,
              mealDesc: typeVal === 'meal_option' ? document.getElementById('editFMealDesc').value.trim() : '',
              img: base64Img || rawCategoryData[idx].img || '../images/G.png'
            };

            await saveFile(`food/${currentCategoryFilter}`, rawCategoryData);

            const norm = normalizeItem(rawCategoryData[idx], currentCategoryFilter);
            const oldCard = document.getElementById(`food-card-${idToEdit}`);
            if (oldCard) {
              oldCard.outerHTML = createFoodCardHtml(norm);
              bindFoodCardEvents(norm.id);
            }

            editFoodWrap.style.display = 'none';
            editFoodForm.reset();
          }
        });
      });
    }

    // ==========================================
    // 🍹 الجزء 8: إدارة المشروبات بدون ريفرش
    // ==========================================
    const toggleAddDrink = document.getElementById('toggleAddDrink');
    const addDrinkWrap = document.getElementById('addDrinkWrap');
    const closeAddDrinkBtn = document.getElementById('closeAddDrinkBtn');

    if (toggleAddDrink && addDrinkWrap) {
      toggleAddDrink.addEventListener('click', () => {
        document.getElementById('editDrinkWrap').style.display = 'none';
        addDrinkWrap.style.display = addDrinkWrap.style.display === 'none' ? 'block' : 'none';
      });
    }
    if (closeAddDrinkBtn && addDrinkWrap) {
      closeAddDrinkBtn.addEventListener('click', () => addDrinkWrap.style.display = 'none');
    }

    const addDrinkForm = document.getElementById('addDrinkForm');
    if (addDrinkForm) {
      addDrinkForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const imgInput = document.getElementById('dImgFile');
        handleImageUpload(imgInput, async (base64Img) => {
          const newDrink = {
            name: document.getElementById('dName').value.trim(),
            price: parseFloat(document.getElementById('dPrice').value) || 0,
            desc: document.getElementById('dDesc').value.trim(),
            img: base64Img || '../images/G.png'
          };
          drinks.push(newDrink);
          await saveFile('drinks', drinks);

          const idx = drinks.length - 1;
          const container = document.getElementById('drinks-items-container');
          container.insertAdjacentHTML('beforeend', createDrinkCardHtml(newDrink, idx));
          bindDrinkCardEvents(idx);

          const countEl = document.getElementById('title-drinks-count');
          if (countEl) countEl.textContent = `(${drinks.length})`;

          addDrinkForm.reset();
          addDrinkWrap.style.display = 'none';
        });
      });
    }

    const editDrinkWrap = document.getElementById('editDrinkWrap');
    const closeEditDrinkBtn = document.getElementById('closeEditDrinkBtn');

    if (closeEditDrinkBtn && editDrinkWrap) {
      closeEditDrinkBtn.addEventListener('click', () => editDrinkWrap.style.display = 'none');
    }

    function bindDrinkCardEvents(idx) {
      const card = document.getElementById(`drink-card-${idx}`);
      if (!card) return;

      const editBtn = card.querySelector('.edit-drink-btn');
      if (editBtn) {
        editBtn.addEventListener('click', () => {
          const drink = drinks[idx];
          if (!drink) return;

          if (addDrinkWrap) addDrinkWrap.style.display = 'none';
          editDrinkWrap.style.display = 'block';

          document.getElementById('editDrinkIdx').value = idx;
          document.getElementById('editDName').value = drink.name || drink.sandwichName || '';
          document.getElementById('editDPrice').value = parseFloat(drink.price || drink.basePrice || 0);
          document.getElementById('editDDesc').value = drink.desc || drink.sandwichDesc || '';

          editDrinkWrap.scrollIntoView({ behavior: 'smooth' });
        });
      }

      const delBtn = card.querySelector('.del-drink-btn');
      if (delBtn) {
        delBtn.addEventListener('click', async () => {
          card.style.transition = 'all 0.3s';
          card.style.opacity = '0';
          card.style.transform = 'scale(0.8)';
          setTimeout(() => card.remove(), 300);

          drinks.splice(idx, 1);
          await saveFile('drinks', drinks);
          const countEl = document.getElementById('title-drinks-count');
          if (countEl) countEl.textContent = `(${drinks.length})`;
        });
      }
    }

    drinks.forEach((_, idx) => bindDrinkCardEvents(idx));

    const editDrinkForm = document.getElementById('editDrinkForm');
    if (editDrinkForm) {
      editDrinkForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const idx = parseInt(document.getElementById('editDrinkIdx').value);
        const imgInput = document.getElementById('editDImgFile');

        handleImageUpload(imgInput, async (base64Img) => {
          if (drinks[idx]) {
            drinks[idx] = {
              ...drinks[idx],
              name: document.getElementById('editDName').value.trim(),
              price: parseFloat(document.getElementById('editDPrice').value) || 0,
              desc: document.getElementById('editDDesc').value.trim(),
              img: base64Img || drinks[idx].img || '../images/G.png'
            };
            await saveFile('drinks', drinks);

            const oldCard = document.getElementById(`drink-card-${idx}`);
            if (oldCard) {
              oldCard.outerHTML = createDrinkCardHtml(drinks[idx], idx);
              bindDrinkCardEvents(idx);
            }

            editDrinkWrap.style.display = 'none';
            editDrinkForm.reset();
          }
        });
      });
    }

    // ==========================================
    // الجزء 9: العروض والتقييمات والإعدادات
    // ==========================================
    const promoForm = document.getElementById('promoForm');
    if (promoForm) {
      promoForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const itemsArr = document.getElementById('prItems').value.split(',').map(s => s.trim()).filter(Boolean);
        await saveFile('promo', {
          badge: document.getElementById('prBadge').value.trim(),
          title: document.getElementById('prTitle').value.trim(),
          price: document.getElementById('prPrice').value.trim(),
          desc: document.getElementById('prDesc').value.trim(),
          items: itemsArr
        });
        alert('تم حفظ العرض المنبثق بنجاح!');
      });
    }

    const deletePromoBtn = document.getElementById('deletePromoBtn');
    if (deletePromoBtn) {
      deletePromoBtn.addEventListener('click', async () => {
        document.getElementById('prBadge').value = '';
        document.getElementById('prTitle').value = '';
        document.getElementById('prPrice').value = '';
        document.getElementById('prDesc').value = '';
        document.getElementById('prItems').value = '';
        await saveFile('promo', {});
        alert('تم حذف العرض المنبثق!');
      });
    }

    const toggleAddReview = document.getElementById('toggleAddReview');
    const addReviewWrap = document.getElementById('addReviewWrap');
    const closeAddReviewBtn = document.getElementById('closeAddReviewBtn');

    if (toggleAddReview && addReviewWrap) {
      toggleAddReview.addEventListener('click', () => addReviewWrap.style.display = addReviewWrap.style.display === 'none' ? 'block' : 'none');
    }
    if (closeAddReviewBtn && addReviewWrap) {
      closeAddReviewBtn.addEventListener('click', () => addReviewWrap.style.display = 'none');
    }

    const addReviewForm = document.getElementById('addReviewForm');
    if (addReviewForm) {
      addReviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newRev = {
          author: document.getElementById('rAuthor').value.trim(),
          stars: parseInt(document.getElementById('rStars').value) || 5,
          text: document.getElementById('rText').value.trim()
        };
        reviews.unshift(newRev);
        await saveFile('reviews', reviews);

        const container = document.getElementById('reviews-items-container');
        const emptyMsg = document.getElementById('empty-reviews-msg');
        if (emptyMsg) emptyMsg.remove();

        const idx = 0;
        const revHtml = `
          <div class="cms-item-card" id="review-card-${idx}">
            <div style="color:var(--gold); font-size:18px; padding:12px 12px 4px;">${'★'.repeat(newRev.stars)}${'☆'.repeat(5 - newRev.stars)}</div>
            <div class="card-details" style="padding-top:4px;">
              <p class="desc" style="font-size:13.5px; color:#fff; line-height:1.5;">"${newRev.text}"</p>
              <b style="color:var(--gold-bright); margin-top:8px; display:block;">— ${newRev.author}</b>
            </div>
            <div class="card-actions-bar">
              <button class="del-review-btn btn-card-action btn-card-del" data-idx="${idx}">
                <i class="fa-solid fa-trash-can"></i> حذف التقييم
              </button>
            </div>
          </div>
        `;
        container.insertAdjacentHTML('afterbegin', revHtml);

        const countEl = document.getElementById('title-reviews-count');
        if (countEl) countEl.textContent = `(${reviews.length})`;

        addReviewForm.reset();
        addReviewWrap.style.display = 'none';
      });
    }

    document.querySelectorAll('.del-review-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const idx = parseInt(btn.dataset.idx);
        const card = document.getElementById(`review-card-${idx}`);
        if (card) {
          card.style.transition = 'all 0.3s';
          card.style.opacity = '0';
          card.style.transform = 'scale(0.8)';
          setTimeout(() => card.remove(), 300);
        }

        reviews.splice(idx, 1);
        await saveFile('reviews', reviews);
        const countEl = document.getElementById('title-reviews-count');
        if (countEl) countEl.textContent = `(${reviews.length})`;
      });
    });

    const settingsForm = document.getElementById('settingsForm');
    if (settingsForm) {
      settingsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const logoFileInput = document.getElementById('stLogoFile');
        handleImageUpload(logoFileInput, async (base64Logo) => {
          await saveFile('settings', {
            siteName: document.getElementById('stName').value.trim(),
            logoUrl: base64Logo || settings.logoUrl || '../images/logo1.png',
            whatsapp: document.getElementById('stWa').value.trim()
          });
          alert('تم حفظ الإعدادات بنجاح!');
        });
      });
    }

  }

  renderAdminDashboard();
});