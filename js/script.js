document.addEventListener('DOMContentLoaded', () => {

  // 1. فتح وإغلاق قائمة الموبايل
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const headerCta = document.getElementById('headerCta');

  if (hamburgerBtn && headerCta) {
    hamburgerBtn.addEventListener('click', () => {
      hamburgerBtn.classList.toggle('active');
      headerCta.classList.toggle('active');
    });
  }

  // 2. إظهار كافة العناصر اللي عليها كلاس reveal فوراً
  const reveals = document.querySelectorAll('.reveal');
  reveals.forEach(el => el.classList.add('in', 'active'));

  window.addEventListener('scroll', () => {
    reveals.forEach(el => {
      const top = el.getBoundingClientRect().top;
      if (top < window.innerHeight - 50) {
        el.classList.add('in', 'active');
      }
    });
  });

  // 3. جلب التقييمات من data/reviews.json
  async function loadReviews() {
    const container = document.getElementById('reviews-container');
    if (!container) return;

    try {
      const res = await fetch(`api.php?action=reviews&_t=${Date.now()}`);
      if (!res.ok) return;
      const reviews = await res.json();

      if (!reviews || !reviews.length) {
        container.innerHTML = '';
        return;
      }

      const html = reviews.map(r => `
        <div class="review-card">
          <div class="stars" style="color:#d4af37;">${'★'.repeat(r.stars || 5)}</div>
          <p>"${r.text}"</p>
          <span style="color:#f7e7a9;">— ${r.author}</span>
        </div>
      `).join('');

      container.innerHTML = `
        <div class="reviews-ticker" id="ticker-wrapper" style="overflow:hidden;">
          <div class="ticker-track" id="ticker-track" style="display:flex; gap:15px;">
            ${html} ${html}
          </div>
        </div>
      `;
    } catch(e) {
      console.log('Error loading reviews:', e);
    }
  }

  loadReviews();
});