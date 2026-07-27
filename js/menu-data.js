// ==========================================================================
// تشيكن مان — محرك جلب المنيو المقسم حسب مجلد data/food/*.json
// ==========================================================================

window.menuData = {
  burger: [],
  snacks: [],
  brosted: [],
  saving: [],
  kids: [],
  fries: [],
  sauces: [],
  drinks: []
};

async function fetchCategoryJson(category) {
  try {
    let endpoint = `api.php?action=food/${category}&_t=${Date.now()}`;
    if (category === 'drinks') endpoint = `api.php?action=drinks&_t=${Date.now()}`;
    
    const response = await fetch(endpoint);
    if (response.ok) {
      const data = await response.json();
      return Array.isArray(data) ? data : [];
    }
  } catch (e) {
    console.error(`خطأ في جلب ملف ${category}.json:`, e);
  }
  return [];
}

async function loadAllMenuDataFromJSON() {
  const categories = ['burger', 'snacks', 'brosted', 'saving', 'kids', 'fries', 'sauces', 'drinks'];

  for (const cat of categories) {
    const rawItems = await fetchCategoryJson(cat);
    
    window.menuData[cat] = rawItems.map(item => {
      const hasMeal = Boolean(item.hasMeal || item.hasOptions === 1 || item.mealPrice > 0);
      return {
        id: item.id || (cat + '_' + Math.random().toString(36).substr(2, 6)),
        hasOptions: hasMeal ? 1 : 0,
        basePrice: parseFloat(item.basePrice || item.price || 0),
        mealPrice: parseFloat(item.mealPrice || 0),
        sandwichName: item.sandwichName || item.name || '',
        mealName: item.mealName || 0,
        sandwichDesc: item.sandwichDesc || item.desc || '',
        mealDesc: item.mealDesc || '',
        img: item.img || 'images/food/burger/b1.png'
      };
    });
  }

  // إعادة رسم واجهة المنيو فور اكتمال الجلب
  if (typeof renderAllMenuPanels === 'function') {
    renderAllMenuPanels();
  }
}

document.addEventListener('DOMContentLoaded', loadAllMenuDataFromJSON);