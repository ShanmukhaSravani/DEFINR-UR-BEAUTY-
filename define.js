/* UR Beauty — frontend logic
   Features:
   - product listing with brand/category
   - search & filters
   - add to cart (qty, remove)
   - promo codes and totals with tax
   - cart persisted in localStorage
*/

const products = [
  { id:1, name:"Hydrating Face Serum", brand:"GlowWorks", category:"Skincare", price:699, image:"https://images-static.nykaa.com/uploads/463b338f-b18b-412a-a2f6-4735b566f1f3.jpg?tr=cm-pad_resize,w-300"},
  { id:2, name:"Velvet Matte Lipstick", brand:"LuxeLips", category:"Makeup", price:499, image:"https://images-static.nykaa.com/uploads/6dab596f-bea4-4e89-9753-bfd695c341e4.jpg?tr=cm-pad_resize,w-300"},
  { id:3, name:"Nourish Shampoo", brand:"HairCareCo", category:"Haircare", price:349, image:"https://images-static.nykaa.com/uploads/1abeccda-e5d8-4ce0-927d-6abb44977587.jpg?tr=cm-pad_resize,w-300"},
  { id:4, name:"Floral Body Mist", brand:"Scentify", category:"Fragrance", price:299, image:"https://images-static.nykaa.com/uploads/313137e6-4a7b-4990-92ab-a5d845abf562.jpg?tr=cm-pad_resize,w-300"},
  { id:5, name:"Glow Highlighter", brand:"LuxeLips", category:"Makeup", price:599, image:"https://images-static.nykaa.com/uploads/7f403364-7852-4006-ab6b-468530ebf6fd.gif?tr=cm-pad_resize,w-300"},
  { id:6, name:"SPF Daily Sunscreen", brand:"GlowWorks", category:"Skincare", price:449, image:"https://images-static.nykaa.com/uploads/e052d789-54e4-4b78-9205-865c67ed6fb5.gif?tr=cm-pad_resize,w-300"}
];

// promo codes: code -> {type: 'percent'|'fixed', value}
const promos = {
  "BEAUTY10": {type:'percent', value:10},
  "URBEAUTY50": {type:'fixed', value:50}
};

const TAX_RATE = 0.18; // 18% tax

// state
let cart = JSON.parse(localStorage.getItem('urbeauty_cart') || '{}'); // {productId: qty}
let appliedPromo = null;

// elements
const productsGrid = document.getElementById('productsGrid');
const searchEl = document.getElementById('search');
const brandFilter = document.getElementById('brandFilter');
const categoryFilter = document.getElementById('categoryFilter');
const cartBtn = document.getElementById('cartBtn');
const cartCountEl = document.getElementById('cartCount');
const cartModal = document.getElementById('cartModal');
const closeCart = document.getElementById('closeCart');
const cartItemsEl = document.getElementById('cartItems');
const subtotalEl = document.getElementById('subtotal');
const discountEl = document.getElementById('discountAmount');
const taxEl = document.getElementById('tax');
const grandEl = document.getElementById('grandTotal');
const promoInput = document.getElementById('promoInput');
const applyPromoBtn = document.getElementById('applyPromo');
const promoMsg = document.getElementById('promoMsg');
const clearCartBtn = document.getElementById('clearCart');
const checkoutBtn = document.getElementById('checkout');
const yearEl = document.getElementById('year');
yearEl.textContent = new Date().getFullYear();

// init filters (brands & categories)
function initFilters(){
  const brands = Array.from(new Set(products.map(p=>p.brand))).sort();
  brands.forEach(b=>{
    const opt = document.createElement('option'); opt.value = b; opt.textContent = b;
    brandFilter.appendChild(opt);
  });
  const cats = Array.from(new Set(products.map(p=>p.category))).sort();
  cats.forEach(c=>{
    const opt = document.createElement('option'); opt.value = c; opt.textContent = c;
    categoryFilter.appendChild(opt);
  });
}

// render products (with current filters/search)
function renderProducts(){
  const q = searchEl.value.trim().toLowerCase();
  const brand = brandFilter.value;
  const cat = categoryFilter.value;
  productsGrid.innerHTML = '';
  const filtered = products.filter(p=>{
    if(brand !== 'all' && p.brand !== brand) return false;
    if(cat !== 'all' && p.category !== cat) return false;
    if(q && !(p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q))) return false;
    return true;
  });

  if(filtered.length === 0){
    productsGrid.innerHTML = '<div style="grid-column:1/-1; text-align:center; color:#999">No products found</div>';
    return;
  }

  filtered.forEach(p=>{
    const card = document.createElement('div'); card.className='card';
    card.innerHTML = `
      <div class="imgwrap"><img src="${p.image}" alt="${p.name}" /></div>
      <h3>${p.name}</h3>
      <div class="meta">${p.brand} · ${p.category}</div>
      <div class="price-row">
        <div class="price">₹${p.price.toFixed(2)}</div>
        <div class="btn-row">
          <button class="btn details" data-id="${p.id}">Details</button>
          <button class="btn add" data-id="${p.id}">Add</button>
        </div>
      </div>
    `;
    productsGrid.appendChild(card);
  });

  // attach add listeners
  document.querySelectorAll('.btn.add').forEach(btn=>{
    btn.addEventListener('click', (e)=>{
      addToCart(parseInt(e.currentTarget.dataset.id,10));
    });
  });
}

function addToCart(productId, qty = 1){
  cart[productId] = (cart[productId] || 0) + qty;
  saveCart();
  renderCartCount();
  flashCartButton();
}

function removeFromCart(productId){
  delete cart[productId];
  saveCart();
  renderCart();
  renderCartCount();
}

function changeQty(productId, delta){
  cart[productId] = (cart[productId] || 0) + delta;
  if(cart[productId] <= 0) delete cart[productId];
  saveCart();
  renderCart();
  renderCartCount();
}

function saveCart(){
  localStorage.setItem('urbeauty_cart', JSON.stringify(cart));
}

function totalItems(){
  return Object.values(cart).reduce((a,b)=>a+b,0);
}

function renderCartCount(){
  cartCountEl.textContent = totalItems();
}

function renderCart(){
  cartItemsEl.innerHTML = '';
  const ids = Object.keys(cart).map(x=>parseInt(x,10));
  if(ids.length === 0){
    cartItemsEl.innerHTML = '<div style="text-align:center; color:#777; padding:30px;">Your cart is empty</div>';
    updateTotals();
    return;
  }

  ids.forEach(id=>{
    const product = products.find(p=>p.id===id);
    const qty = cart[id];
    const item = document.createElement('div'); item.className='cart-item';
    item.innerHTML = `
      <img src="${product.image}" alt="${product.name}" />
      <div style="flex:1; text-align:left">
        <div style="font-weight:700">${product.name}</div>
        <div style="font-size:13px;color:${'#666'}">${product.brand} · ${product.category}</div>
        <div style="margin-top:8px; display:flex; gap:8px; align-items:center">
          <div class="qty">
            <button data-id="${id}" class="qty-btn dec">-</button>
            <div style="padding:6px 10px; min-width:34px; text-align:center; border-radius:8px; border:1px solid #f0e6ef;">${qty}</div>
            <button data-id="${id}" class="qty-btn inc">+</button>
          </div>
          <div style="margin-left:auto; font-weight:700">₹${(product.price * qty).toFixed(2)}</div>
        </div>
      </div>
      <div>
        <button class="secondary" data-id="${id}">Remove</button>
      </div>
    `;
    cartItemsEl.appendChild(item);
  });

  // listeners for qty and remove
  document.querySelectorAll('.qty-btn.inc').forEach(b=>b.addEventListener('click', e=>changeQty(parseInt(e.currentTarget.dataset.id,10),1)));
  document.querySelectorAll('.qty-btn.dec').forEach(b=>b.addEventListener('click', e=>changeQty(parseInt(e.currentTarget.dataset.id,10),-1)));
  document.querySelectorAll('.cart-item .secondary').forEach(b=>b.addEventListener('click', e=>removeFromCart(parseInt(e.currentTarget.dataset.id,10))));

  updateTotals();
}

function updateTotals(){
  const ids = Object.keys(cart).map(x=>parseInt(x,10));
  let subtotal = 0;
  ids.forEach(id=>{
    const p = products.find(x=>x.id===id);
    subtotal += p.price * cart[id];
  });
  let discount = 0;
  if(appliedPromo){
    const promo = promos[appliedPromo];
    if(promo.type === 'percent') discount = Math.round(subtotal * (promo.value/100));
    else discount = promo.value;
  }
  const taxable = Math.max(subtotal - discount, 0);
  const tax = Math.round(taxable * TAX_RATE);
  const grand = taxable + tax;

  subtotalEl.textContent = subtotal.toFixed(2);
  discountEl.textContent = discount.toFixed(2);
  taxEl.textContent = tax.toFixed(2);
  grandEl.textContent = grand.toFixed(2);
}

// promo handling
applyPromoBtn.addEventListener('click', ()=>{
  const code = promoInput.value.trim().toUpperCase();
  if(!code) return;
  if(promos[code]){
    appliedPromo = code;
    promoMsg.textContent = `Applied ${code}`;
    updateTotals();
  } else {
    promoMsg.textContent = 'Invalid code';
    setTimeout(()=> promoMsg.textContent = '', 2000);
  }
});

// UI: open/close cart
cartBtn.addEventListener('click', ()=> {
  cartModal.setAttribute('aria-hidden','false');
  renderCart();
});
closeCart.addEventListener('click', ()=> cartModal.setAttribute('aria-hidden','true'));
cartModal.addEventListener('click', (e)=> { if(e.target === cartModal) cartModal.setAttribute('aria-hidden','true') });

// helpers
function flashCartButton(){
  cartBtn.animate([{ transform:'scale(1)' }, { transform:'scale(1.06)' }, { transform:'scale(1)' }], { duration:220 });
}

// clear & checkout
clearCartBtn.addEventListener('click', ()=> {
  cart = {}; appliedPromo = null; promoInput.value='';
  saveCart(); renderCart(); renderCartCount(); promoMsg.textContent=''; updateTotals();
});

checkoutBtn.addEventListener('click', ()=>{
  if(totalItems() === 0){
    alert('Cart is empty!');
    return;
  }
  // simple checkout demo
  alert(`Thanks! Your order total is ₹${grandEl.textContent}. (Demo checkout)`);
  cart = {}; appliedPromo = null; promoInput.value='';
  saveCart(); renderCart(); renderCartCount(); updateTotals();
});

// init
function init(){
  initFilters();
  renderProducts();
  renderCartCount();
  updateTotals();

  // events
  searchEl.addEventListener('input', renderProducts);
  brandFilter.addEventListener('change', renderProducts);
  categoryFilter.addEventListener('change', renderProducts);
  document.getElementById('shopAll').addEventListener('click', ()=> window.scrollTo({top: document.querySelector('.products-section').offsetTop, behavior:'smooth'}));
}

init();
