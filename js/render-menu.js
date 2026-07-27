function renderAllMenuPanels() {
  if (typeof menuData === 'undefined') return;

  for (const category in menuData) {
    const container = document.getElementById(category);
    if (!container) continue;

    container.innerHTML = menuData[category].map(item => {
      const isMultiOption = Number(item.hasOptions) === 1;

      // 1. الأصناف بخيارات (ساندويش / وجبة)
      if (isMultiOption) {
        const basePrice = Number(item.basePrice || item.price || 0);
        const mealPrice = Number(item.mealPrice || (basePrice + 1.00));
        
        const sandwichName = item.sandwichName || item.name || 'ساندويش';
        const mealName = (item.mealName && item.mealName !== 0) ? item.mealName : `وجبة ${sandwichName}`;
        const sandwichDesc = item.sandwichDesc || item.desc || '';
        const mealDesc = (item.mealDesc && item.mealDesc !== 0) ? item.mealDesc : `وجبة ${sandwichName} + بطاطا + مشروب غازي + صوص وثوم.`;

        return `
          <div class="menu-card" 
               data-base-price="${basePrice}" 
               data-meal-price="${mealPrice}"
               data-sandwich-name="${sandwichName}"
               data-meal-name="${mealName}"
               data-sandwich-desc="${sandwichDesc}"
               data-meal-desc="${mealDesc}">

            <div class="menu-img"><img src="${item.img}" alt="${sandwichName}"></div>
            <div class="menu-info">
              <h4>${sandwichName}</h4>
              <p>${sandwichDesc}</p>

              <div class="option-selector">
                <label class="option-btn active">
                  <input type="radio" name="opt-${item.id}" value="sandwich" checked onchange="updateCardPrice(this)">
                  <span class="opt-title">ساندويش</span>
                  <span class="opt-price">${basePrice.toFixed(2)} JD</span>
                </label>
                <label class="option-btn">
                  <input type="radio" name="opt-${item.id}" value="meal" onchange="updateCardPrice(this)">
                  <span class="opt-title">وجبة</span>
                  <span class="opt-price">${mealPrice.toFixed(2)} JD</span>
                </label>
              </div>

              <div class="price-row">
                <div class="price-tag-group">
                  <div class="main-price"><span class="current-price">${basePrice.toFixed(2)}</span> <small>JD</small></div>
                  <div class="type-sub">
                    <span class="type-label">ساندويش</span>
                    <img src="images/G.png" alt="icon">
                  </div>
                </div>            
                <button type="button" class="mini-call add-to-cart" 
                        data-id="${item.id}" 
                        data-name="${sandwichName}"
                        data-price="${basePrice}" 
                        data-type="sandwich">
                  <span data-i18n="menu.addcart">أضف للسلة</span> +
                </button>
              </div>
            </div>
          </div>
        `;
      }

      // 2. الأصناف العادية
      const singlePrice = Number(item.price || item.basePrice || 0);
      const singleName = item.name || item.sandwichName || 'صنف';
      const singleDesc = item.desc || item.sandwichDesc || '';

      return `
        <div class="menu-card">
          <div class="menu-img"><img src="${item.img}" alt="${singleName}"></div>
          <div class="menu-info">
            <h4>${singleName}</h4>
            <p>${singleDesc}</p>
            <div class="price-row">
              <span class="price-tag">${singlePrice.toFixed(2)}<small> JD</small></span>
              <button type="button" class="mini-call add-to-cart" 
                      data-id="${item.id}" 
                      data-name="${singleName}"
                      data-price="${singlePrice}">
                <span data-i18n="menu.addcart">أضف للسلة</span> +
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }
}

// دالة التبديل بين ساندويش ووجبة
function updateCardPrice(radio) {
  const card = radio.closest('.menu-card');
  if (!card) return;

  const priceEl = card.querySelector('.current-price');
  const typeLabel = card.querySelector('.type-label');
  const iconImg = card.querySelector('.type-sub img');
  const btn = card.querySelector('.add-to-cart');
  const titleEl = card.querySelector('h4');
  const descEl = card.querySelector('p');
  const labels = card.querySelectorAll('.option-btn');

  labels.forEach(lbl => lbl.classList.remove('active'));
  radio.parentElement.classList.add('active');

  const basePrice = parseFloat(card.dataset.basePrice);
  const mealPrice = parseFloat(card.dataset.mealPrice);

  if (radio.value === 'meal') {
    if (priceEl) priceEl.textContent = mealPrice.toFixed(2);
    if (btn) {
      btn.setAttribute('data-price', mealPrice);
      btn.setAttribute('data-type', 'meal');
      btn.setAttribute('data-name', card.dataset.mealName);
    }
    if (typeLabel) typeLabel.textContent = "وجبة";
    if (titleEl) titleEl.textContent = card.dataset.mealName;
    if (descEl) descEl.textContent = card.dataset.mealDesc;
    if (iconImg) iconImg.src = "images/G1.png";
  } else {
    if (priceEl) priceEl.textContent = basePrice.toFixed(2);
    if (btn) {
      btn.setAttribute('data-price', basePrice);
      btn.setAttribute('data-type', 'sandwich');
      btn.setAttribute('data-name', card.dataset.sandwichName);
    }
    if (typeLabel) typeLabel.textContent = "ساندويش";
    if (titleEl) titleEl.textContent = card.dataset.sandwichName;
    if (descEl) descEl.textContent = card.dataset.sandwichDesc;
    if (iconImg) iconImg.src = "images/G.png";
  }
}

// تشغيل البناء والتبويبات عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
  renderAllMenuPanels();

  // تفعيل التبديل بين أزرار الأقسام (Tabs)
  const tabBtns = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.menu-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;

      tabBtns.forEach(b => b.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const activePanel = document.getElementById(target);
      if (activePanel) activePanel.classList.add('active');
    });
  });
});