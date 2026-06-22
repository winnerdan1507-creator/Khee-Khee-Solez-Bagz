/* ==================== CONSTANTS ==================== */
const ADMIN_EMAIL = 'admin@kheekhee.com';
const ADMIN_PASS = 'Admin@2024';
const KEYS = { users:'kk_users', products:'kk_products', orders:'kk_orders', session:'kk_session', cart:'kk_cart', adminInit:'kk_admin_init', advert:'kk_advert' };

const COLOR_MAP = {
    'Black':'#111','White':'#F5F5F5','Red':'#E53935','Blue':'#1E88E5','Navy':'#1A237E',
    'Green':'#43A047','Yellow':'#FDD835','Orange':'#FB8C00','Pink':'#EC407A','Purple':'#8E24AA',
    'Brown':'#6D4C41','Gray':'#9E9E9E','Beige':'#D7CCC8','Maroon':'#880E4F','Cyan':'#00ACC1'
};

/* Shoe sizes vs Bag sizes based on category */
const SHOE_CATEGORIES = ['Sneakers','Boots','Sandals','Slippers','Formal','Sports','Loafers','Heels'];
const SHOE_SIZES = [36,37,38,39,40,41,42,43,44,45,46,47];
const BAG_SIZES = ['XS','S','M','L','XL','XXL','One Size'];

const CATEGORIES = ['All','Sneakers','Boots','Sandals','Slippers','Formal','Sports','Loafers','Heels','Bags','Crossbody Bags','Handbags','Backpacks','Clutches','Wallets'];
const ORDER_STATUSES = ['Pending','Processing','Shipped','Delivered','Cancelled'];

/* ==================== STATE ==================== */
let state = { user:null, cart:[], selectedColor:null, selectedSize:null, detailQty:1, currentCategory:'All', searchQuery:'', editingProductId:null, pendingVideoData:null, lastDataHash:'' };

/* ==================== UTILITIES ==================== */
function uid(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,8); }
function $(s){ return document.querySelector(s); }
function $$(s){ return document.querySelectorAll(s); }

function showToast(msg, type='info'){
    const c=$('#toast-container'), icons={success:'fa-circle-check',error:'fa-circle-xmark',info:'fa-circle-info'};
    const t=document.createElement('div'); t.className=`toast ${type}`;
    t.innerHTML=`<i class="fa-solid ${icons[type]||icons.info}"></i><span>${msg}</span>`;
    c.appendChild(t); setTimeout(()=>t.remove(),3000);
}

function formatPrice(n){ return '₦'+Number(n).toLocaleString('en-NG',{minimumFractionDigits:0,maximumFractionDigits:0}); }
function formatDate(ts){ return new Date(ts).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'}); }
function escapeHtml(s){ const d=document.createElement('div'); d.textContent=s; return d.innerHTML; }

function isShoeCategory(cat){ return SHOE_CATEGORIES.includes(cat); }

function getSizesForCategory(cat){
    if(!cat || isShoeCategory(cat)) return SHOE_SIZES;
    return BAG_SIZES;
}

function resizeImage(file, maxW=600, quality=0.75){
    return new Promise((res,rej)=>{
        const r=new FileReader(); r.onerror=rej;
        r.onload=e=>{ const img=new Image(); img.onerror=rej; img.onload=()=>{
            const c=document.createElement('canvas'), ratio=Math.min(maxW/img.width,1);
            c.width=img.width*ratio; c.height=img.height*ratio;
            c.getContext('2d').drawImage(img,0,0,c.width,c.height);
            res(c.toDataURL('image/jpeg',quality));
        }; img.src=e.target.result; };
        r.readAsDataURL(file);
    });
}

function getPasswordStrength(pw){
    let s=0;
    if(pw.length>=8)s++; if(pw.length>=12)s++; if(/[A-Z]/.test(pw))s++;
    if(/[a-z]/.test(pw))s++; if(/[0-9]/.test(pw))s++; if(/[^A-Za-z0-9]/.test(pw))s++;
    if(s<=2)return{label:'Weak',color:'#FF3D57',pct:33};
    if(s<=4)return{label:'Fair',color:'#FFB300',pct:66};
    return{label:'Strong',color:'#00C853',pct:100};
}

function updatePasswordStrength(v){
    const b=$('#strength-bar'),t=$('#strength-text');
    if(!v){b.style.width='0%';t.textContent='';return;}
    const s=getPasswordStrength(v); b.style.width=s.pct+'%'; b.style.background=s.color; t.textContent=s.label; t.style.color=s.color;
}

/* ==================== STORAGE ==================== */
function getData(k){try{return JSON.parse(localStorage.getItem(k))||null}catch{return null}}
function setData(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{showToast('Storage full!','error')}}
function getUsers(){return getData(KEYS.users)||[]}
function saveUsers(u){setData(KEYS.users,u)}
function getProducts(){return getData(KEYS.products)||[]}
function saveProducts(p){setData(KEYS.products,p)}
function getOrders(){return getData(KEYS.orders)||[]}
function saveOrders(o){setData(KEYS.orders,o)}
function getCart(){return getData(KEYS.cart)||[]}
function saveCart(c){setData(KEYS.cart,c)}
function getAdvert(){return getData(KEYS.advert)||null}
function saveAdvert(a){setData(KEYS.advert,a)}
function removeAdvert(){localStorage.removeItem(KEYS.advert)}

/* Simple hash to detect data changes for polling */
function dataHash(){
    return JSON.stringify(getProducts()).slice(0,200)+JSON.stringify(getOrders()).slice(0,200)+JSON.stringify(getAdvert()).slice(0,200);
}

/* ==================== AUTH ==================== */
function initAdmin(){
    if(!localStorage.getItem(KEYS.adminInit)){
        const u=getUsers();
        if(!u.find(x=>x.email===ADMIN_EMAIL)){
            u.push({id:'admin',name:'Khee$Khee Admin',email:ADMIN_EMAIL,phone:'+2348000000000',password:ADMIN_PASS,createdAt:Date.now()});
            saveUsers(u);
        }
        localStorage.setItem(KEYS.adminInit,'1');
    }
}

function handleSignup(e){
    e.preventDefault();
    const name=$('#signup-name').value.trim(), email=$('#signup-email').value.trim().toLowerCase(),
          phone=$('#signup-phone').value.trim(), pw=$('#signup-password').value, cf=$('#signup-confirm').value;
    if(pw!==cf){showToast('Passwords do not match','error');return;}
    if(getPasswordStrength(pw).pct<66){showToast('Password too weak. Use uppercase, lowercase, numbers & symbols.','error');return;}
    const users=getUsers();
    if(users.find(u=>u.email===email)){showToast('Email already registered','error');return;}
    const user={id:uid(),name,email,phone,password:pw,createdAt:Date.now()};
    users.push(user); saveUsers(users);
    state.user={id:user.id,name:user.name,email:user.email,phone:user.phone};
    setData(KEYS.session,state.user); saveCart([]);
    e.target.reset(); $('#strength-bar').style.width='0%'; $('#strength-text').textContent='';
    showToast('Account created!','success'); showBuyerPage(true);
}

function handleLogin(e){
    e.preventDefault();
    const email=$('#login-email').value.trim().toLowerCase(), pw=$('#login-password').value;
    if(email===ADMIN_EMAIL&&pw===ADMIN_PASS){
        state.user={id:'admin',name:'Khee$Khee Admin',email:ADMIN_EMAIL,phone:'+2348000000000',isAdmin:true};
        setData(KEYS.session,state.user); e.target.reset();
        showToast('Welcome back, Admin!','success'); showAdminPage(); return;
    }
    const user=getUsers().find(u=>u.email===email&&u.password===pw);
    if(!user){showToast('Invalid email or password','error');return;}
    state.user={id:user.id,name:user.name,email:user.email,phone:user.phone};
    setData(KEYS.session,state.user); state.cart=getCart(); e.target.reset();
    showToast(`Welcome back, ${user.name}!`,'success'); showBuyerPage(false);
}

function handleLogout(){
    state.user=null; state.cart=[];
    localStorage.removeItem(KEYS.session); localStorage.removeItem(KEYS.cart);
    stopPolling(); showAuthPage(); showToast('Logged out','info');
}

function checkAuth(){
    const s=getData(KEYS.session);
    if(!s){showAuthPage();return;}
    state.user=s;
    if(s.isAdmin){showAdminPage();}else{state.cart=getCart();showBuyerPage(false);}
}

/* ==================== TUTORIAL ==================== */
function showTutorial(){
    $('#tutorial-overlay').classList.remove('hidden');
}

function closeTutorial(){
    const dont=$('#skip-tutorial-check').checked;
    if(dont && state.user){
        /* Save that this user skipped tutorial */
        const users=getUsers();
        const u=users.find(x=>x.id===state.user.id);
        if(u){u.tutorialSeen=true;saveUsers(users);}
    }
    $('#tutorial-overlay').classList.add('hidden');
}

function shouldShowTutorial(){
    if(!state.user||state.user.isAdmin) return false;
    const user=getUsers().find(u=>u.id===state.user.id);
    return user ? !user.tutorialSeen : true;
}

/* ==================== PAGE NAVIGATION ==================== */
function showAuthPage(){ $$('.page').forEach(p=>p.classList.remove('active')); $('#auth-page').classList.add('active'); stopPolling(); }

function showBuyerPage(fromSignup){
    $$('.page').forEach(p=>p.classList.remove('active'));
    $('#buyer-page').classList.add('active');
    state.cart=getCart(); renderCategoryChips(); renderProducts(); updateCartBadge(); loadVideoAdvert();
    navigateTo('home'); startPolling();
    if(fromSignup && shouldShowTutorial()) setTimeout(showTutorial,400);
}

function showAdminPage(){
    $$('.page').forEach(p=>p.classList.remove('active'));
    $('#admin-page').classList.add('active');
    renderColorOptions(); renderSizeOptions(); loadAdminAdvertPreview();
    navigateAdmin('dashboard'); startPolling();
}

function navigateTo(page){
    $$('.buyer-sub').forEach(s=>s.classList.remove('active'));
    $$('.nav-item').forEach(n=>n.classList.remove('active'));
    switch(page){
        case 'home':$('#buyer-home').classList.add('active');break;
        case 'explore':renderExplorePage();$('#buyer-detail').classList.add('active');break;
        case 'cart':renderCart();$('#buyer-cart').classList.add('active');break;
        case 'checkout':renderCheckout();$('#buyer-checkout').classList.add('active');break;
        case 'orders':renderMyOrders();$('#buyer-orders').classList.add('active');break;
        case 'profile':renderProfile();$('#buyer-profile').classList.add('active');break;
        default:$('#buyer-home').classList.add('active');page='home';
    }
    const nb=document.querySelector(`.nav-item[data-nav="${page}"]`);
    if(nb)nb.classList.add('active');
    document.querySelector('.buyer-content').scrollTop=0;
}

function navigateAdmin(page){
    $$('.admin-sub').forEach(s=>s.classList.remove('active'));
    $$('.sidebar-item').forEach(n=>n.classList.remove('active'));
    switch(page){
        case 'dashboard':renderAdminDashboard();break;
        case 'add-product':resetProductForm();break;
        case 'products':renderAdminProducts();break;
        case 'orders':renderAdminOrders();break;
        case 'advert':loadAdminAdvertPreview();break;
    }
    const el=$(`#admin-${page}`); if(el)el.classList.add('active');
    const sb=document.querySelector(`.sidebar-item[data-admin="${page}"]`); if(sb)sb.classList.add('active');
    $('#admin-sidebar').classList.remove('open');
    const ov=$('#sidebar-overlay'); if(ov)ov.classList.remove('open');
}

function toggleSidebar(){ $('#admin-sidebar').classList.toggle('open'); $('#sidebar-overlay').classList.toggle('open'); }

document.addEventListener('click',e=>{
    if(e.target.classList.contains('auth-tab')){
        $$('.auth-tab').forEach(t=>t.classList.remove('active')); e.target.classList.add('active');
        const tab=e.target.dataset.tab;
        $('#login-form').style.display=tab==='login'?'block':'none';
        $('#signup-form').style.display=tab==='signup'?'block':'none';
    }
});

/* ==================== POLLING FOR CROSS-DEVICE SYNC ==================== */
let pollInterval = null;
function startPolling(){
    if(pollInterval) return;
    state.lastDataHash = dataHash();
    pollInterval = setInterval(()=>{
        const newHash = dataHash();
        if(newHash !== state.lastDataHash){
            state.lastDataHash = newHash;
            if(state.user && !state.user.isAdmin){
                renderProducts(); updateCartBadge(); loadVideoAdvert();
            }
            if(state.user && state.user.isAdmin){
                renderAdminDashboard(); renderAdminOrders(); renderAdminProducts();
            }
        }
    }, 3000); /* Check every 3 seconds */
}
function stopPolling(){ if(pollInterval){clearInterval(pollInterval);pollInterval=null;} }

/* Also listen for same-tab changes */
window.addEventListener('storage',e=>{
    if(!state.user) return;
    if(state.user.isAdmin){
        if(e.key===KEYS.orders||e.key===KEYS.products){renderAdminDashboard();renderAdminOrders();renderAdminProducts();}
    } else {
        if(e.key===KEYS.products) renderProducts();
        if(e.key===KEYS.advert) loadVideoAdvert();
    }
});

/* ==================== VIDEO ADVERT ==================== */
function loadVideoAdvert(){
    const a=getAdvert(), c=$('#video-advert');
    if(!a||!a.video){c.style.display='none';return;}
    const v=$('#advert-video'); v.src=a.video; v.load(); c.style.display='block';
    const ctrl=$('#video-controls'); ctrl.classList.remove('hidden');
    $('#video-play-btn').innerHTML='<i class="fa-solid fa-play"></i>'; v.pause();
}
function toggleAdvertVideo(){
    const v=$('#advert-video'),ctrl=$('#video-controls'),btn=$('#video-play-btn');
    if(v.paused){v.play();btn.innerHTML='<i class="fa-solid fa-pause"></i>';setTimeout(()=>ctrl.classList.add('hidden'),300);v.onpause=()=>{ctrl.classList.remove('hidden');btn.innerHTML='<i class="fa-solid fa-play"></i>';};}
    else{v.pause();ctrl.classList.remove('hidden');btn.innerHTML='<i class="fa-solid fa-play"></i>';}
}
function closeVideoAdvert(){ const v=$('#advert-video');v.pause();v.src='';$('#video-advert').style.display='none'; }

async function handleVideoUpload(e){
    const f=e.target.files[0]; if(!f)return;
    if(f.size>30*1024*1024){showToast('Video must be under 30MB','error');return;}
    showToast('Processing video...','info');
    try{
        const d=await new Promise((r,j)=>{const rd=new FileReader();rd.onload=()=>r(rd.result);rd.onerror=j;rd.readAsDataURL(f);});
        state.pendingVideoData=d;
        const p=$('#video-advert-preview'),ph=$('#video-upload-placeholder');
        p.src=d;p.style.display='block';ph.style.display='none';
        showToast('Video loaded! Click Save to publish.','success');
    }catch{showToast('Failed to process video','error');}
}
function saveVideoAdvert(){
    if(!state.pendingVideoData){showToast('Upload a video first','error');return;}
    saveAdvert({video:state.pendingVideoData,updatedAt:Date.now()});
    state.pendingVideoData=null; showToast('Video advert saved!','success'); loadAdminAdvertPreview();
}
function removeVideoAdvert(){
    if(!confirm('Remove this video advert?'))return;
    removeAdvert();state.pendingVideoData=null;
    const p=$('#video-advert-preview');p.style.display='none';p.src='';
    $('#video-upload-placeholder').style.display='block';
    $('#current-advert-section').style.display='none';$('#video-input').value='';
    showToast('Advert removed','info');
}
function loadAdminAdvertPreview(){
    const a=getAdvert(),s=$('#current-advert-section');
    if(!a||!a.video){s.style.display='none';return;}
    s.style.display='block';const p=$('#current-advert-player');p.src=a.video;p.load();
}
function previewCurrentAdvert(){const p=$('#current-advert-player');p.paused?p.play():p.pause();}

/* ==================== CATEGORY CHIPS ==================== */
function renderCategoryChips(){
    $('#category-chips').innerHTML=CATEGORIES.map(c=>`<button class="chip ${c===state.currentCategory?'active':''}" onclick="filterByCategory('${c}')">${c}</button>`).join('');
}
function filterByCategory(cat){ state.currentCategory=cat; renderCategoryChips(); renderProducts(); }
function handleSearch(q){ state.searchQuery=q.trim().toLowerCase(); renderProducts(); }

/* ==================== RENDER PRODUCTS ==================== */
function renderProducts(){
    let prods=getProducts();
    if(state.currentCategory!=='All') prods=prods.filter(p=>p.category===state.currentCategory);
    if(state.searchQuery) prods=prods.filter(p=>p.name.toLowerCase().includes(state.searchQuery)||p.category.toLowerCase().includes(state.searchQuery)||(p.colors||[]).some(c=>c.toLowerCase().includes(state.searchQuery)));
    $('#product-count').textContent=`${prods.length} item${prods.length!==1?'s':''}`;
    if(!prods.length){$('#product-grid').innerHTML='';$('#products-empty').style.display='block';return;}
    $('#products-empty').style.display='none';
    $('#product-grid').innerHTML=prods.map((p,i)=>{
        const hasDisc=p.originalPrice&&p.originalPrice>p.price, disc=hasDisc?Math.round((1-p.price/p.originalPrice)*100):0;
        const badge=p.sold>20?'badge-hot':(p.createdAt>Date.now()-86400000?'badge-new':(hasDisc?'badge-sale':''));
        const bText=p.sold>20?'Hot':(p.createdAt>Date.now()-86400000?'New':(hasDisc?`-${disc}%`:''));
        const cols=(p.colors||[]).slice(0,5).map(c=>`<span class="color-dot" style="background:${COLOR_MAP[c]||'#888'}"></span>`).join('');
        const stars=Array.from({length:5},(_,j)=>`<i class="fa-solid fa-star" style="opacity:${j<Math.round(p.rating||4)?1:.2}"></i>`).join('');
        return`<div class="product-card" style="animation-delay:${i*.05}s" onclick="showProductDetail('${p.id}')">
            <div class="product-card-img"><img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy">${badge?`<span class="product-badge ${badge}">${bText}</span>`:''}</div>
            <div class="product-card-info">
                <div class="product-card-rating">${stars}<span>${p.rating||'4.0'}</span></div>
                <div class="product-card-name">${escapeHtml(p.name)}</div>
                <div class="product-card-colors">${cols}</div>
                <div class="product-card-prices"><span class="current-price">${formatPrice(p.price)}</span>${hasDisc?`<span class="original-price">${formatPrice(p.originalPrice)}</span>`:''}</div>
                <div class="product-card-sold">${p.sold||0} sold</div>
            </div></div>`;
    }).join('');
}

/* ==================== EXPLORE ==================== */
function renderExplorePage(){
    const icons={'Sneakers':'fa-person-running','Boots':'fa-mountain','Sandals':'fa-umbrella-beach','Slippers':'fa-socks','Formal':'fa-user-tie','Sports':'fa-basketball','Loafers':'fa-socks','Heels':'fa-wand-magic-sparkles','Bags':'fa-bag-shopping','Crossbody Bags':'fa-bag-shopping','Handbags':'fa-handbag','Backpacks':'fa-backpack','Clutches':'fa-bag-shopping','Wallets':'fa-wallet'};
    const prods=getProducts();
    $('#buyer-detail').innerHTML=`<div class="page-header-bar"><button class="back-btn" onclick="navigateTo('home')"><i class="fa-solid fa-arrow-left"></i></button><h2>Explore Categories</h2></div>
        <div class="explore-grid">${CATEGORIES.filter(c=>c!=='All').map(cat=>{const n=prods.filter(p=>p.category===cat).length;return`<div class="explore-card" onclick="state.currentCategory='${cat}';navigateTo('home');renderCategoryChips();renderProducts();"><i class="fa-solid ${icons[cat]||'fa-box'}"></i><h4>${cat}</h4><span>${n} item${n!==1?'s':''}</span></div>`;}).join('')}</div>`;
}

/* ==================== PRODUCT DETAIL ==================== */
function showProductDetail(id){
    const p=getProducts().find(x=>x.id===id); if(!p){showToast('Not found','error');return;}
    state.selectedColor=(p.colors||[])[0]||null;
    state.selectedSize=(p.sizes||[])[0]||null;
    state.detailQty=1;
    const hasDisc=p.originalPrice&&p.originalPrice>p.price, disc=hasDisc?Math.round((1-p.price/p.originalPrice)*100):0;
    const stars=Array.from({length:5},(_,j)=>`<i class="fa-solid fa-star" style="opacity:${j<Math.round(p.rating||4)?1:.2}"></i>`).join('');
    const cols=(p.colors||[]).map(c=>`<button class="detail-color-btn ${c===state.selectedColor?'selected':''}" style="background:${COLOR_MAP[c]||'#888'}" data-name="${c}" onclick="selectDetailColor('${c}',this)"></button>`).join('');
    const sizes=(p.sizes||[]).map(s=>`<button class="detail-size-btn ${s===state.selectedSize?'selected':''}" onclick="selectDetailSize('${s}',this)">${s}</button>`).join('');
    const sc=p.stock>10?'in-stock':(p.stock>0?'low-stock':'');
    const shippingFee=p.shipping||0;

    $('#buyer-detail').innerHTML=`<div class="page-header-bar"><button class="back-btn" onclick="navigateTo('home')"><i class="fa-solid fa-arrow-left"></i></button><h2>Product Details</h2></div>
        <div class="detail-container">
            <div class="detail-image-wrap"><img src="${p.image}" alt="${escapeHtml(p.name)}"></div>
            <div class="detail-info">
                <h1>${escapeHtml(p.name)}</h1>
                <div class="detail-rating"><span class="stars">${stars}</span><span>${p.rating||'4.0'} rating</span><span>·</span><span>${p.sold||0} sold</span></div>
                <div class="detail-prices"><span class="detail-current-price">${formatPrice(p.price)}</span>${hasDisc?`<span class="detail-original-price">${formatPrice(p.originalPrice)}</span><span class="detail-discount">-${disc}%</span>`:''}</div>
                <div class="detail-shipping-info"><i class="fa-solid fa-truck"></i> Shipping: ${shippingFee>0?formatPrice(shippingFee):'FREE'}</div>
                ${(p.colors||[]).length?`<div class="detail-section"><h4>Color: <span id="selected-color-label">${state.selectedColor||''}</span></h4><div class="detail-colors">${cols}</div></div>`:''}
                ${(p.sizes||[]).length?`<div class="detail-section"><h4>${isShoeCategory(p.category)?'Shoe Size':'Size'}</h4><div class="detail-sizes">${sizes}</div></div>`:''}
                <div class="detail-section"><h4>Quantity</h4>
                    <div class="quantity-selector"><button onclick="changeDetailQty(-1)">−</button><span id="detail-qty">${state.detailQty}</span><button onclick="changeDetailQty(1)">+</button></div>
                    <p class="detail-stock ${sc}" id="detail-stock">${p.stock>0?`${p.stock<10?'Only '+p.stock+' left!':'In Stock ('+p.stock+')'}`:'Out of Stock'}</p>
                </div>
                ${p.description?`<div class="detail-section"><h4>Description</h4><p class="detail-desc">${escapeHtml(p.description)}</p></div>`:''}
                <div class="detail-actions"><button class="btn-secondary" onclick="addToCartFromDetail('${p.id}')"><i class="fa-solid fa-bag-shopping"></i> Add to Cart</button><button class="btn-primary" onclick="buyNowFromDetail('${p.id}')">Buy Now</button></div>
            </div></div>`;
    $$('.buyer-sub').forEach(s=>s.classList.remove('active'));
    $('#buyer-detail').classList.add('active');
    $$('.nav-item').forEach(n=>n.classList.remove('active'));
    document.querySelector('.buyer-content').scrollTop=0;
}

function selectDetailColor(c,btn){ state.selectedColor=c;$$('.detail-color-btn').forEach(b=>b.classList.remove('selected'));btn.classList.add('selected');const l=$('#selected-color-label');if(l)l.textContent=c; }
function selectDetailSize(s,btn){ state.selectedSize=s;$$('.detail-size-btn').forEach(b=>b.classList.remove('selected'));btn.classList.add('selected'); }
function changeDetailQty(d){
    const imgSrc=$('.detail-image-wrap img')?.src, p=getProducts().find(x=>x.image===imgSrc), mx=p?p.stock:99;
    state.detailQty=Math.max(1,Math.min(state.detailQty+d,mx)); const el=$('#detail-qty'); if(el)el.textContent=state.detailQty;
}
function addToCartFromDetail(id){
    const p=getProducts().find(x=>x.id===id); if(!p)return;
    if((p.sizes||[]).length&&!state.selectedSize){showToast('Please select a size','error');return;}
    if((p.colors||[]).length&&!state.selectedColor){showToast('Please select a color','error');return;}
    if(state.detailQty>p.stock){showToast('Not enough stock','error');return;}
    const key=`${id}-${state.selectedSize}-${state.selectedColor}`, cart=getCart(), ex=cart.find(c=>c.key===key);
    if(ex){if(ex.quantity+state.detailQty>p.stock){showToast('Not enough stock','error');return;}ex.quantity+=state.detailQty;}
    else{cart.push({key,productId:id,name:p.name,image:p.image,price:p.price,shipping:p.shipping||0,size:state.selectedSize,color:state.selectedColor,quantity:state.detailQty});}
    saveCart(cart);updateCartBadge();showToast('Added to cart!','success');
}
function buyNowFromDetail(id){addToCartFromDetail(id);navigateTo('cart');}

/* ==================== CART ==================== */
function updateCartBadge(){
    const b=$('#cart-badge');if(!b)return;
    const t=getCart().reduce((s,c)=>s+c.quantity,0);b.textContent=t;b.style.display=t>0?'flex':'none';
}
function renderCart(){
    state.cart=getCart();const items=$('#cart-items'),empty=$('#cart-empty'),sum=$('#cart-summary');
    if(!state.cart.length){items.innerHTML='';empty.style.display='block';sum.style.display='none';return;}
    empty.style.display='none';sum.style.display='block';
    items.innerHTML=state.cart.map((item,i)=>`<div class="cart-item">
        <div class="cart-item-img"><img src="${item.image}" alt="${escapeHtml(item.name)}" loading="lazy"></div>
        <div class="cart-item-info"><div class="cart-item-name">${escapeHtml(item.name)}</div>
            <div class="cart-item-meta">Size: ${item.size||'N/A'} · Color: ${item.color||'N/A'}</div>
            <div class="cart-item-bottom">
                <div class="quantity-selector" style="transform:scale(.85);transform-origin:left center;">
                    <button onclick="updateCartItemQty(${i},-1)">−</button><span>${item.quantity}</span><button onclick="updateCartItemQty(${i},1)">+</button></div>
                <div style="display:flex;align-items:center;gap:12px;">
                    <span class="cart-item-price">${formatPrice(item.price*item.quantity)}</span>
                    <button class="cart-item-remove" onclick="removeCartItem(${i})" aria-label="Remove"><i class="fa-solid fa-trash-can"></i></button></div></div></div></div>`).join('');
    const sub=state.cart.reduce((s,c)=>s+c.price*c.quantity,0);
    const ship=state.cart.reduce((s,c)=>s+(c.shipping||0)*c.quantity,0);
    $('#cart-subtotal').textContent=formatPrice(sub);
    $('#cart-shipping').textContent=ship>0?formatPrice(ship):'FREE';
    $('#cart-total').textContent=formatPrice(sub+ship);
}
function updateCartItemQty(i,d){
    state.cart=getCart();const item=state.cart[i];if(!item)return;
    const p=getProducts().find(x=>x.id===item.productId),mx=p?p.stock:99;
    item.quantity=Math.max(1,Math.min(item.quantity+d,mx));saveCart(state.cart);updateCartBadge();renderCart();
}
function removeCartItem(i){state.cart=getCart();state.cart.splice(i,1);saveCart(state.cart);updateCartBadge();renderCart();showToast('Item removed','info');}

/* ==================== CHECKOUT ==================== */
function renderCheckout(){
    state.cart=getCart();const c=$('#checkout-content');
    if(!state.cart.length){navigateTo('cart');return;}
    const sub=state.cart.reduce((s,i)=>s+i.price*i.quantity,0);
    const ship=state.cart.reduce((s,i)=>s+(i.shipping||0)*i.quantity,0);
    const total=sub+ship;
    const itemsHtml=state.cart.map(i=>`<div class="checkout-item-row">
        <div class="checkout-item-img"><img src="${i.image}" alt="${escapeHtml(i.name)}"></div>
        <div style="flex:1;min-width:0;"><div style="font-size:13px;font-weight:500;">${escapeHtml(i.name)}</div><div style="font-size:11px;color:var(--text-muted);">Size: ${i.size||'N/A'} · Color: ${i.color||'N/A'} · Qty: ${i.quantity}</div></div>
        <div style="font-weight:600;font-size:14px;white-space:nowrap;">${formatPrice(i.price*i.quantity)}</div></div>`).join('');
    c.innerHTML=`<div class="checkout-card"><h4><i class="fa-solid fa-truck-fast"></i> Delivery Info</h4>
        <div class="checkout-info-row"><span class="label">Name</span><span>${escapeHtml(state.user.name)}</span></div>
        <div class="checkout-info-row"><span class="label">Email</span><span>${escapeHtml(state.user.email)}</span></div>
        <div class="checkout-info-row"><span class="label">WhatsApp</span><span>${escapeHtml(state.user.phone)}</span></div></div>
        <div class="checkout-card"><h4><i class="fa-solid fa-bag-shopping"></i> Order Summary (${state.cart.length} item${state.cart.length>1?'s':''})</h4>
        ${itemsHtml}
        <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);">
            <div class="summary-row"><span>Subtotal</span><span>${formatPrice(sub)}</span></div>
            <div class="summary-row"><span>Shipping</span><span>${ship>0?formatPrice(ship):'<span class="free-shipping">FREE</span>'}</span></div>
            <div class="summary-row total"><span>Total</span><span>${formatPrice(total)}</span></div></div></div>
        <button class="btn-primary btn-full" onclick="placeOrder()" style="margin-bottom:20px;padding:16px;font-size:16px;"><i class="fa-solid fa-lock"></i> Place Order — ${formatPrice(total)}</button>`;
}
function placeOrder(){
    state.cart=getCart();if(!state.cart.length)return;
    const orders=getOrders();
    const sub=state.cart.reduce((s,c)=>s+c.price*c.quantity,0);
    const ship=state.cart.reduce((s,c)=>s+(c.shipping||0)*c.quantity,0);
    orders.push({id:uid().toUpperCase().slice(0,8),userId:state.user.id,userName:state.user.name,userEmail:state.user.email,userPhone:state.user.phone,
        items:state.cart.map(c=>({...c})),totalAmount:sub+ship,shippingAmount:ship,status:'Pending',createdAt:Date.now()});
    saveOrders(orders);
    const prods=getProducts();
    state.cart.forEach(ci=>{const p=prods.find(x=>x.id===ci.productId);if(p){p.sold=(p.sold||0)+ci.quantity;p.stock=Math.max(0,p.stock-ci.quantity);}});
    saveProducts(prods);state.cart=[];saveCart([]);updateCartBadge();
    showToast('Order placed successfully!','success');navigateTo('orders');
}

/* ==================== MY ORDERS ==================== */
function renderMyOrders(){
    const orders=getOrders().filter(o=>o.userId===state.user.id).sort((a,b)=>b.createdAt-a.createdAt);
    const c=$('#my-orders-list'),e=$('#orders-empty');
    if(!orders.length){c.innerHTML='';e.style.display='block';return;}e.style.display='none';
    c.innerHTML=orders.map(o=>{
        const sc=`status-${o.status.toLowerCase()}`;
        const items=o.items.map(i=>`<div class="order-card-item"><img src="${i.image}" alt="${escapeHtml(i.name)}" loading="lazy"><div class="order-card-item-info"><div class="order-card-item-name">${escapeHtml(i.name)}</div><div class="order-card-item-meta">Size: ${i.size||'N/A'} · Color: ${i.color||'N/A'} · Qty: ${i.quantity}</div></div><div style="font-weight:600;font-size:13px;white-space:nowrap;">${formatPrice(i.price*i.quantity)}</div></div>`).join('');
        return`<div class="order-card"><div class="order-card-header"><span class="order-id">Order #${o.id}</span><span class="order-status ${sc}">${o.status}</span></div><div class="order-card-items">${items}</div><div class="order-card-footer"><span class="order-date">${formatDate(o.createdAt)}</span><span class="order-total">${formatPrice(o.totalAmount)}</span></div></div>`;
    }).join('');
}

/* ==================== PROFILE ==================== */
function renderProfile(){
    const ini=state.user.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2);
    $('#profile-content').innerHTML=`<div class="profile-card"><div class="profile-avatar">${ini}</div><div class="profile-name">${escapeHtml(state.user.name)}</div><div class="profile-email"><i class="fa-solid fa-envelope"></i> ${escapeHtml(state.user.email)}</div><div class="profile-phone"><i class="fa-brands fa-whatsapp"></i> ${escapeHtml(state.user.phone)}</div></div>
        <div class="profile-menu">
            <div class="profile-menu-item" onclick="navigateTo('orders')"><i class="fa-solid fa-receipt"></i> My Orders</div>
            <div class="profile-menu-item" onclick="navigateTo('cart')"><i class="fa-solid fa-bag-shopping"></i> Shopping Cart</div>
            <div class="profile-menu-item danger" onclick="handleLogout()"><i class="fa-solid fa-right-from-bracket"></i> Logout</div></div>`;
}

/* ==================== ADMIN - DASHBOARD ==================== */
function renderAdminDashboard(){
    const prods=getProducts(),orders=getOrders(),pending=orders.filter(o=>o.status==='Pending').length;
    const rev=orders.filter(o=>o.status!=='Cancelled').reduce((s,o)=>s+o.totalAmount,0);
    $('#stats-grid').innerHTML=`<div class="stat-card"><div class="stat-card-icon orange"><i class="fa-solid fa-boxes-stacked"></i></div><div class="stat-card-value">${prods.length}</div><div class="stat-card-label">Total Products</div></div>
        <div class="stat-card"><div class="stat-card-icon blue"><i class="fa-solid fa-clipboard-list"></i></div><div class="stat-card-value">${orders.length}</div><div class="stat-card-label">Total Orders</div></div>
        <div class="stat-card"><div class="stat-card-icon yellow"><i class="fa-solid fa-clock"></i></div><div class="stat-card-value">${pending}</div><div class="stat-card-label">Pending Orders</div></div>
        <div class="stat-card"><div class="stat-card-icon green"><i class="fa-solid fa-naira-sign"></i></div><div class="stat-card-value">${formatPrice(rev)}</div><div class="stat-card-label">Total Revenue</div></div>`;
    const recent=orders.sort((a,b)=>b.createdAt-a.createdAt).slice(0,5);
    $('#recent-orders').innerHTML=recent.length?recent.map(o=>{const sc=`status-${o.status.toLowerCase()}`;return`<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border);font-size:13px;"><div><strong>#${o.id}</strong> — ${escapeHtml(o.userName)}</div><div style="display:flex;align-items:center;gap:12px;"><span class="order-status ${sc}" style="font-size:11px;">${o.status}</span><span style="font-weight:600;">${formatPrice(o.totalAmount)}</span></div></div>`;}).join(''):'<p style="color:var(--text-muted);text-align:center;padding:20px;">No orders yet</p>';
}

/* ==================== ADMIN - COLORS/SIZES ==================== */
function renderColorOptions(){
    $('#color-options').innerHTML=Object.entries(COLOR_MAP).map(([n,h])=>`<label class="color-option"><input type="checkbox" name="color" value="${n}"><span class="color-swatch" style="background:${h}"></span><span class="color-option-label">${n}</span></label>`).join('');
}
function renderSizeOptions(sizes){
    const arr=sizes||SHOE_SIZES;
    $('#size-options').innerHTML=arr.map(s=>`<div class="size-option"><input type="checkbox" name="size" value="${s}" id="sz-${String(s).replace(/\s/g,'')}"><label for="sz-${String(s).replace(/\s/g,'')}">${s}</label></div>`).join('');
}
function onCategoryChange(){
    const cat=$('#prod-category').value;
    const sizes=getSizesForCategory(cat);
    renderSizeOptions(sizes);
    $('#size-section-label').textContent=isShoeCategory(cat)?'Available Shoe Sizes':'Available Sizes';
}

/* ==================== ADMIN - IMAGE UPLOAD ==================== */
async function handleImageUpload(e){
    const f=e.target.files[0];if(!f)return;
    if(f.size>20*1024*1024){showToast('Image must be under 20MB','error');return;}
    try{
        const d=await resizeImage(f);
        const p=$('#image-preview'),ph=$('#upload-placeholder');
        p.src=d;p.style.display='block';ph.style.display='none';p.dataset.imageData=d;
    }catch{showToast('Failed to process image','error');}
}

/* ==================== ADMIN - ADD/EDIT PRODUCT ==================== */
function handleProductSubmit(e){
    e.preventDefault();
    const imgData=$('#image-preview').dataset.imageData;
    if(!imgData){showToast('Upload a product image','error');return;}
    const name=$('#prod-name').value.trim(),cat=$('#prod-category').value,
          price=parseFloat($('#prod-price').value),origPrice=parseFloat($('#prod-original-price').value)||null,
          shipping=parseFloat($('#prod-shipping').value)||0,stock=parseInt($('#prod-stock').value),
          rating=parseFloat($('#prod-rating').value)||4.5,desc=$('#prod-desc').value.trim();
    const colors=Array.from($$('input[name="color"]:checked')).map(c=>c.value);
    const sizes=Array.from($$('input[name="size"]:checked')).map(c=>c.value);
    if(!colors.length){showToast('Select at least one color','error');return;}
    if(!sizes.length){showToast('Select at least one size','error');return;}
    const prods=getProducts();
    if(state.editingProductId){
        const idx=prods.findIndex(p=>p.id===state.editingProductId);
        if(idx!==-1){prods[idx]={...prods[idx],name,category:cat,price,originalPrice:origPrice,shipping,image:imgData,colors,sizes,stock,rating,description:desc};saveProducts(prods);showToast('Product updated!','success');}
    }else{
        prods.push({id:uid(),name,category:cat,price,originalPrice:origPrice,shipping,image:imgData,colors,sizes,stock,rating,description:desc,sold:0,createdAt:Date.now()});
        saveProducts(prods);showToast('Product added!','success');
    }
    resetProductForm();navigateAdmin('products');
}
function resetProductForm(){
    state.editingProductId=null;$('#product-form').reset();$('#edit-product-id').value='';
    $('#product-form-title').textContent='Add New Product';$('#product-submit-btn').textContent='Add Product';
    $('#image-preview').style.display='none';$('#image-preview').dataset.imageData='';$('#upload-placeholder').style.display='block';
    $$('.color-option input, .size-option input').forEach(c=>c.checked=false);$('#prod-rating').value='4.5';$('#prod-shipping').value='0';
    renderSizeOptions(SHOE_SIZES);$('#size-section-label').textContent='Available Sizes';
}
function editProduct(id){
    const p=getProducts().find(x=>x.id===id);if(!p)return;
    state.editingProductId=id;navigateAdmin('add-product');
    $('#product-form-title').textContent='Edit Product';$('#product-submit-btn').textContent='Update Product';$('#edit-product-id').value=id;
    $('#prod-name').value=p.name;$('#prod-category').value=p.category;$('#prod-price').value=p.price;
    $('#prod-original-price').value=p.originalPrice||'';$('#prod-shipping').value=p.shipping||0;
    $('#prod-stock').value=p.stock;$('#prod-rating').value=p.rating||4.5;$('#prod-desc').value=p.description||'';
    if(p.image){const pr=$('#image-preview');pr.src=p.image;pr.style.display='block';pr.dataset.imageData=p.image;$('#upload-placeholder').style.display='none';}
    $$('.color-option input').forEach(cb=>{cb.checked=(p.colors||[]).includes(cb.value);});
    onCategoryChange();
    $$('.size-option input').forEach(cb=>{cb.checked=(p.sizes||[]).includes(cb.value);});
}
function deleteProduct(id){
    if(!confirm('Delete this product permanently?'))return;
    saveProducts(getProducts().filter(p=>p.id!==id));renderAdminProducts();showToast('Product deleted','info');
}

/* ==================== ADMIN - MANAGE PRODUCTS ==================== */
function renderAdminProducts(){
    const prods=getProducts(),c=$('#admin-products-list');
    if(!prods.length){c.innerHTML='<div class="empty-state"><i class="fa-solid fa-box-open"></i><p>No products yet.</p></div>';return;}
    c.innerHTML=prods.sort((a,b)=>b.createdAt-a.createdAt).map(p=>`<div class="admin-product-card">
        <div class="admin-product-card-top">
            <div class="admin-product-img"><img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy"></div>
            <div class="admin-product-info"><div class="admin-product-name">${escapeHtml(p.name)}</div>
                <div class="admin-product-meta"><span>${p.category}</span><span>Stock: ${p.stock}</span><span>Sold: ${p.sold||0}</span><span>Ship: ${formatPrice(p.shipping||0)}</span></div></div>
            <div class="admin-product-price">${formatPrice(p.price)}</div></div>
        <div class="admin-product-actions">
            <button onclick="editProduct('${p.id}')"><i class="fa-solid fa-pen"></i> Edit</button>
            <button onclick="deleteProduct('${p.id}')"><i class="fa-solid fa-trash"></i> Delete</button>
        </div></div>`).join('');
}

/* ==================== ADMIN - ORDERS ==================== */
function renderAdminOrders(){
    const orders=getOrders().sort((a,b)=>b.createdAt-a.createdAt),c=$('#admin-orders-list');
    if(!orders.length){c.innerHTML='<div class="empty-state"><i class="fa-solid fa-clipboard-list"></i><p>No orders yet</p></div>';return;}
    c.innerHTML=orders.map(o=>{
        const sc=`status-${o.status.toLowerCase()}`;
        const opts=ORDER_STATUSES.map(s=>`<option value="${s}" ${s===o.status?'selected':''}>${s}</option>`).join('');
        const items=o.items.map(i=>`<div class="admin-order-item"><img src="${i.image}" alt="${escapeHtml(i.name)}" loading="lazy"><div class="admin-order-item-info"><div class="admin-order-item-name">${escapeHtml(i.name)}</div><div class="admin-order-item-meta">Size: ${i.size||'N/A'} · Color: ${i.color||'N/A'} · Qty: ${i.quantity} × ${formatPrice(i.price)}</div></div><div style="font-weight:600;white-space:nowrap;">${formatPrice(i.price*i.quantity)}</div></div>`).join('');
        return`<div class="admin-order-card">
            <div class="admin-order-header"><div><div style="font-weight:600;">Order #${o.id}</div><div style="font-size:12px;color:var(--text-muted);">${formatDate(o.createdAt)}</div></div><span class="order-status ${sc}">${o.status}</span></div>
            <div class="admin-order-customer"><h4>${escapeHtml(o.userName)}</h4><div class="admin-order-contact"><span><i class="fa-solid fa-envelope"></i> ${escapeHtml(o.userEmail)}</span><span><i class="fa-brands fa-whatsapp" style="color:#25D366;"></i> ${escapeHtml(o.userPhone)}</span></div></div>
            <div class="admin-order-items">${items}</div>
            <div class="admin-order-footer"><div style="display:flex;align-items:center;gap:12px;"><span class="admin-order-total">${formatPrice(o.totalAmount)}</span><select class="status-select" onchange="updateOrderStatus('${o.id}',this.value)">${opts}</select></div></div></div>`;
    }).join('');
}
function updateOrderStatus(id,s){const orders=getOrders(),o=orders.find(x=>x.id===id);if(!o)return;o.status=s;saveOrders(orders);showToast(`Order #${id} → "${s}"`,'success');}

/* ==================== INIT ==================== */
function init(){initAdmin();checkAuth();}
document.addEventListener('DOMContentLoaded',init);