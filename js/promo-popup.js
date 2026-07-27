// ==========================================================================
// تشيكن مان — محرك العرض المنبثق المطور (دعم كافة المسميات والإظهار المضمون)
// ==========================================================================

async function initPromoModal() {
  try {
    // جلب البيانات مع تجاوز التخزين المؤقت (Cache)
    const res = await fetch(`api.php?action=promo&_t=${Date.now()}`);
    if (!res.ok) return;

    const data = await res.json();

    // فحص المرونة لضمان عدم تجاهل العرض سواء كان الاسم title أو prTitle
    const title = data.title || data.prTitle || "";
    const badge = data.badge || data.prBadge || "🔥 عرض خاص";
    const price = data.price || data.prPrice || "0.00";
    const desc  = data.desc || data.prDesc || "";
    
    // معالجة قائمة العناصر بكل أشكالها (String أو Array)
    let items = [];
    if (Array.isArray(data.items)) {
      items = data.items;
    } else if (typeof data.items === 'string' && data.items.trim() !== "") {
      items = data.items.split(',').map(s => s.trim()).filter(Boolean);
    } else if (typeof data.prItems === 'string' && data.prItems.trim() !== "") {
      items = data.prItems.split(',').map(s => s.trim()).filter(Boolean);
    }

    // 🔴 إذا كان العرض محذوفاً فعلياً وبدون أي عنوان، قم بتفريغه وإخفائه
    if (!data || Object.keys(data).length === 0 || !title.trim()) {
      const existingModal = document.getElementById('promoModal');
      if (existingModal) existingModal.remove();
      return;
    }

    // إنشاء الحاوية إذا لم تكن موجودة
    let modalOverlay = document.getElementById('promoModal');
    if (!modalOverlay) {
      modalOverlay = document.createElement('div');
      modalOverlay.id = 'promoModal';
      modalOverlay.className = 'promo-modal-overlay';
      document.body.appendChild(modalOverlay);
    }

    // رسم كرت العرض المنبثق بالتصميم المتناسق
    modalOverlay.innerHTML = `
      <div class="promo-modal-content">
        <button type="button" class="close-promo" onclick="closePromoModal()">&times;</button>
        <div class="ticket">
          <div class="ticket-main">
            <span class="ticket-badge">${badge}</span>
            <h3>${title}</h3>
            <p>${desc}</p>
            <ul class="ticket-list">
              ${items.map(item => `<li>${item}</li>`).join('')}
            </ul>
            <button type="button" class="btn add-to-cart promo-add-btn" data-id="${data.id || 'promo-offer'}" data-price="${price}" data-type="meal">
              <span>أضف للسلة</span> — ${price} JD 
            </button>
          </div>
          <div class="ticket-stub">
            <div class="stub-label">السعر الإجمالي</div>
            <div class="stub-price">${price}</div>
            <div class="stub-label">دينار أردني</div>
          </div>
        </div>
      </div>
    `;

    // إظهار العرض مباشرة
    setTimeout(() => { modalOverlay.classList.add('active'); }, 400);

  } catch (e) {
    console.error('خطأ في جلب بيانات العرض المنبثق:', e);
  }
}

function closePromoModal() {
  const modalOverlay = document.getElementById('promoModal');
  if (modalOverlay) modalOverlay.classList.remove('active');
}

document.addEventListener('DOMContentLoaded', initPromoModal);