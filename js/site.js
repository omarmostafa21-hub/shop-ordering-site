// ============================================================
//  كوفات — سكربت الموقع
// ============================================================

// ------------------------------------------------------------
//  1) رابط استقبال الطلبات (Apps Script Web App)
//  حطّ الرابط هنا وبس. شكله كده:
//  https://script.google.com/macros/s/AKfycb..../exec
//  لحد ما تحطه، الزرار الأساسي بيقول إن الاستقبال مش متظبط،
//  وزر واتساب بيشتغل عادي.
// ------------------------------------------------------------
var ORDER_ENDPOINT = 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec';

// ------------------------------------------------------------
//  2) رقم واتساب المحل (بالصيغة الدولية، من غير + أو 00)
//  ‎+20 100 000 0000  =  201000000000
// ------------------------------------------------------------
var SHOP_WHATSAPP = '201000000000';

// رقم المحل للاتصال العادي
var SHOP_PHONE_DISPLAY = '01000000000';

// اسم المحل (بيظهر في رسالة الطلب)
var SHOP_NAME = 'كوفات';

// ------------------------------------------------------------
//  3) الأسعار بتيجي من شيت جوجل
//  نفس رابط استقبال الطلبات بيرجّع الأسعار كمان.
//  لو الشيت مش راضي يفتح، الموقع بيستعمل الأسعار المكتوبة في
//  js/products.js عادي، فالصفحة عمرها ما تبقى فاضية.
// ------------------------------------------------------------
var PRODUCTS_ENDPOINT = ORDER_ENDPOINT;

// شكل كل مجموعة: الاسم ده هو نفسه اللي في عمود group في الشيت
var GROUP_META = {
  'كوفات شاشات': { kind: 'tv', range: 'من 32 لـ 65 بوصة' },
  'كوفات مونيتور': { kind: 'monitor', range: 'من 24 لـ 27 بوصة' }
};

// شاشات بتترسم رأسية
var PRODUCT_SHAPES = {};

// ------------------------------------------------------------
//  من هنا لتحت مش محتاج تعدّل حاجة.
// ------------------------------------------------------------

(function () {
  'use strict';

  var MAX_QTY = 10;

  // أهم مواصفة واحدة بس: أول جزء من سطر المواصفات
  function topSpec(specs) {
    var first = String(specs || '').split('·')[0];
    return first.trim();
  }

  function money(n) {
    return Number(n).toLocaleString('en-US');
  }

  function digitsOf(value) {
    return String(value || '').replace(/[^0-9]/g, '');
  }

  function allProducts() {
    var out = [];
    (window.SHOP_GROUPS || []).forEach(function (group) {
      (group.items || []).forEach(function (item) {
        out.push(item);
      });
    });
    return out;
  }

  // عدد الموديلات بصيغة عربية صحيحة: 3 لـ 10 بياخدوا "موديلات"
  function modelsWord(n) {
    return n >= 3 && n <= 10 ? 'موديلات' : 'موديل';
  }

  function findProduct(id) {
    var list = allProducts();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  // رسم بديل بسيط للمنتج لما مفيش صورة
  function placeholder(kind) {
    var screen =
      '<rect x="14" y="16" width="92" height="58" rx="5" fill="none" stroke="#2c3a52" stroke-width="4"/>' +
      '<rect x="22" y="24" width="76" height="42" rx="2" fill="#2c3a52" opacity=".12"/>';
    if (kind === 'vertical') {
      return (
        '<svg viewBox="0 0 120 100" aria-hidden="true">' +
        '<rect x="44" y="6" width="32" height="78" rx="4" fill="none" stroke="#2c3a52" stroke-width="4"/>' +
        '<rect x="50" y="13" width="20" height="64" rx="2" fill="#2c3a52" opacity=".12"/>' +
        '<rect x="56" y="84" width="8" height="6" fill="#2c3a52" opacity=".5"/>' +
        '</svg>'
      );
    }
    if (kind === 'panel') {
      return (
        '<svg viewBox="0 0 120 100" aria-hidden="true">' +
        '<rect x="12" y="22" width="96" height="52" rx="4" fill="none" stroke="#2c3a52" stroke-width="4"/>' +
        '<rect x="19" y="29" width="82" height="38" rx="2" fill="#2c3a52" opacity=".12"/>' +
        '</svg>'
      );
    }
    if (kind === 'tv') {
      return (
        '<svg viewBox="0 0 120 100" aria-hidden="true">' +
        '<rect x="8" y="18" width="104" height="58" rx="4" fill="none" stroke="#2c3a52" stroke-width="4"/>' +
        '<rect x="16" y="26" width="88" height="42" rx="2" fill="#2c3a52" opacity=".12"/>' +
        '<rect x="26" y="80" width="7" height="12" rx="2" fill="#2c3a52" opacity=".45"/>' +
        '<rect x="87" y="80" width="7" height="12" rx="2" fill="#2c3a52" opacity=".45"/>' +
        '</svg>'
      );
    }
    return (
      '<svg viewBox="0 0 120 100" aria-hidden="true">' +
      screen +
      '<rect x="55" y="74" width="10" height="12" fill="#2c3a52" opacity=".5"/>' +
      '<rect x="38" y="86" width="44" height="5" rx="2.5" fill="#2c3a52" opacity=".5"/>' +
      '</svg>'
    );
  }

  // رابط صفحة المنتج: الضغط على الصورة أو الاسم بيفتحها
  function productHref(id) {
    return 'product.html?id=' + encodeURIComponent(id);
  }

  function mediaMarkup(product, kind) {
    var inner = product.image
      ? '<img src="' + product.image + '" alt="' + product.name + '" loading="lazy">'
      : placeholder(kind);
    return (
      '<a class="card-media" href="' + productHref(product.id) + '" aria-label="تفاصيل ' + product.name + '">' +
      inner +
      '</a>'
    );
  }

  // الرسالة اللي بتوصل للمحل (نفس النص في الواتساب وفي الإيميل)
  function orderMessage(order) {
    var lines = ['طلب جديد من موقع ' + SHOP_NAME, ''];
    var items = order.items || [];

    if (items.length) {
      items.forEach(function (item, i) {
        lines.push(i + 1 + ') ' + item.name + ' × ' + item.quantity + ' = ' + money(item.total) + ' ج.م');
      });
      lines.push('');
      lines.push('الإجمالي: ' + money(order.total) + ' ج.م');
    } else {
      lines.push('المنتج: ' + order.product_name);
      if (order.product_specs) lines.push('المواصفات: ' + order.product_specs);
      lines.push('سعر القطعة: ' + money(order.unit_price) + ' ج.م');
      lines.push('الكمية: ' + order.quantity);
      lines.push('الإجمالي: ' + money(order.total) + ' ج.م');
    }

    lines.push('');
    lines.push('الاسم: ' + order.customer_name);
    lines.push('الموبايل: ' + order.customer_phone);
    if (order.note) lines.push('ملاحظة: ' + order.note);
    return lines.join('\n');
  }

  function waLink(text) {
    return 'https://wa.me/' + digitsOf(SHOP_WHATSAPP) + '?text=' + encodeURIComponent(text);
  }

  // بتحوّل اللي جاي من الشيت لنفس شكل SHOP_GROUPS
  function groupsFromProducts(products) {
    var order = [];
    var byTitle = {};
    products.forEach(function (p) {
      var title = String(p.group || '').trim() || 'منتجات';
      if (!byTitle[title]) {
        var meta = GROUP_META[title] || {};
        byTitle[title] = {
          title: title,
          range: meta.range || '',
          kind: meta.kind || 'monitor',
          items: []
        };
        order.push(title);
      }
      var price = Number(p.price);
      byTitle[title].items.push({
        id: String(p.id),
        name: String(p.name || ''),
        specs: [String(p.size || '').trim(), String(p.specs || '').trim()]
          .filter(function (part) { return !!part; })
          .join(' · '),
        price: isFinite(price) ? price : 0,
        image: '',
        size: String(p.size || '').trim(),
        details: String(p.details || ''),
        available: p.available !== false,
        category: String(p.category || ''),
        shape: PRODUCT_SHAPES[p.id]
      });
    });
    return order.map(function (title) {
      return byTitle[title];
    });
  }

  // ==========================================================
  //  التصنيفات والتوفر
  // ==========================================================

  function categories() {
    var list = window.SHOP_CATEGORIES || [];
    return list.filter(function (c) { return c && c.id; });
  }

  function categoryName(id) {
    var list = categories();
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].id) === String(id)) return String(list[i].name || '');
    }
    return '';
  }

  function firstCategoryId() {
    var list = categories();
    return list.length ? String(list[0].id) : '';
  }

  function isAvailable(product) {
    return !product || product.available !== false;
  }

  function productBadges(product, extraClass) {
    var html = '';
    if (!isAvailable(product)) html += '<span class="badge badge-out">غير متوفر</span>';
    var catId = String((product && product.category) || '');
    var name = categoryName(catId);
    if (name && catId !== firstCategoryId()) {
      html += '<span class="badge badge-cat">' + name + '</span>';
    }
    if (!html) return '';
    return '<div class="card-badges' + (extraClass ? ' ' + extraClass : '') + '">' + html + '</div>';
  }

  var currentCategory = '';

  function categoryFromUrl() {
    try {
      var value = new URLSearchParams(window.location.search).get('cat') || '';
      return value || 'all';
    } catch (err) {
      return 'all';
    }
  }

  function catBarMarkup(active) {
    var list = categories();
    if (list.length < 2) return '';
    var html =
      '<div class="cat-bar">' +
      '<button type="button" class="chip' + (active === 'all' ? ' is-active' : '') +
      '" data-cat="all">كل المنتجات</button>';
    list.forEach(function (c) {
      html +=
        '<button type="button" class="chip' +
        (String(c.id) === String(active) ? ' is-active' : '') +
        '" data-cat="' + String(c.id) + '">' + String(c.name) + '</button>';
    });
    return html + '</div>';
  }

  // ==========================================================
  //  الكاش: آخر نسخة ناجحة من المنتجات بتتحفظ على جهاز العميل
  //  عشان الصفحة تفتح بيها على طول، وبعدين تتحدّث في الخلفية.
  // ==========================================================

  var CACHE_KEY = 'demo_catalog_v1';

  function readCache() {
    try {
      var raw = window.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !data.products || !data.products.length) return null;
      return data;
    } catch (err) {
      return null;
    }
  }

  function writeCache(products, categories) {
    try {
      window.localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ t: Date.now(), products: products, categories: categories || [] })
      );
    } catch (err) {}
  }

  function primeFromCache() {
    var cached = readCache();
    if (!cached) return null;
    if (cached.categories && cached.categories.length) {
      window.SHOP_CATEGORIES = cached.categories;
    }
    window.SHOP_GROUPS = groupsFromProducts(cached.products);
    return cached;
  }

  function sameCatalogue(a, b) {
    try {
      return JSON.stringify(a) === JSON.stringify(b);
    } catch (err) {
      return false;
    }
  }

  // هيكل عظمي أول زيارة بس — بياخد نفس مساحة الكروت الحقيقية
  function renderSkeleton(root) {
    var cards = '';
    for (var i = 0; i < 6; i++) {
      cards +=
        '<article class="card sk-card" aria-hidden="true">' +
        '<div class="sk-media"></div>' +
        '<div class="card-body">' +
        '<div class="sk-line"></div>' +
        '<div class="sk-line sk-short"></div>' +
        '<div class="card-foot">' +
        '<div class="sk-price"></div>' +
        '<div class="sk-btn"></div>' +
        '</div>' +
        '</div>' +
        '</article>';
    }
    root.innerHTML =
      '<section class="group">' +
      '<div class="group-head"><div class="sk-line sk-title"></div></div>' +
      '<div class="grid">' + cards + '</div>' +
      '</section>';
  }

  // بترجّع وعد: مصفوفة المنتجات من الشيت، أو null لو محصلش
  function loadProducts() {
    if (!PRODUCTS_ENDPOINT) return Promise.resolve(null);
    var url =
      PRODUCTS_ENDPOINT +
      (PRODUCTS_ENDPOINT.indexOf('?') >= 0 ? '&' : '?') +
      't=' +
      Date.now();
    var slow = new Promise(function (resolve) {
      setTimeout(function () {
        resolve(null);
      }, 6000);
    });
    var request = fetch(url, { cache: 'no-store' })
      .then(function (response) {
        return response.ok ? response.json() : null;
      })
      .then(function (data) {
        if (!data || data.ok === false) return null;
        if (!data.products || !data.products.length) return null;
        if (data.categories && data.categories.length) window.SHOP_CATEGORIES = data.categories;
        writeCache(data.products, data.categories || window.SHOP_CATEGORIES || []);
        return data.products;
      })
      .catch(function () {
        return null;
      });
    return Promise.race([request, slow]);
  }


  // ==========================================================
  //  السلة: بتتحفظ في المتصفح، والأسعار بتتحسب من نفس
  //  المنتجات اللي جاية من السيرفر وقت العرض.
  // ==========================================================

  var CART_KEY = 'demo_cart_v1';
  var MAX_LINES = 20;

  function readCart() {
    try {
      var raw = window.localStorage.getItem(CART_KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return [];
      return list
        .filter(function (it) {
          return it && it.id && Number(it.qty) > 0;
        })
        .map(function (it) {
          return { id: String(it.id), qty: Math.min(MAX_QTY, Math.max(1, parseInt(it.qty, 10) || 1)) };
        });
    } catch (err) {
      return [];
    }
  }

  function writeCart(list) {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(list));
    } catch (err) {
      // التخزين مقفول: السلة بتشتغل في الصفحة بس
    }
    updateCartBadge();
  }

  function cartCount(list) {
    return (list || readCart()).reduce(function (sum, it) {
      return sum + it.qty;
    }, 0);
  }

  function addToCart(id, qty) {
    var target = findProduct(id);
    if (target && !isAvailable(target)) return readCart();
    var list = readCart();
    var found = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) found = list[i];
    }
    if (found) {
      found.qty = Math.min(MAX_QTY, found.qty + (qty || 1));
    } else {
      if (list.length >= MAX_LINES) return list;
      list.push({ id: id, qty: Math.min(MAX_QTY, qty || 1) });
    }
    writeCart(list);
    return list;
  }

  function changeQty(id, delta) {
    var list = readCart();
    list.forEach(function (it) {
      if (it.id !== id) return;
      it.qty = Math.min(MAX_QTY, Math.max(0, it.qty + delta));
    });
    writeCart(
      list.filter(function (it) {
        return it.qty > 0;
      })
    );
  }

  function removeFromCart(id) {
    writeCart(
      readCart().filter(function (it) {
        return it.id !== id;
      })
    );
  }

  // سطور السلة بالأسعار الحالية
  var DROPPED = [];

  function cartLines() {
    var out = [];
    DROPPED = [];
    readCart().forEach(function (it) {
      var product = findProduct(it.id);
      if (!product) return;
      if (!isAvailable(product)) {
        DROPPED.push(product.name);
        return;
      }
      out.push({
        id: product.id,
        name: product.name,
        specs: product.specs,
        price: Number(product.price) || 0,
        qty: it.qty
      });
    });
    return out;
  }

  function cartTotal(lines) {
    return (lines || []).reduce(function (sum, line) {
      return sum + line.price * line.qty;
    }, 0);
  }

  function updateCartBadge() {
    var n = cartCount();
    var badges = document.querySelectorAll('[data-cart-count]');
    for (var i = 0; i < badges.length; i++) {
      badges[i].textContent = n > 99 ? '99+' : String(n);
      if (n > 0) badges[i].removeAttribute('hidden');
      else badges[i].setAttribute('hidden', '');
    }
  }

  // ==========================================================
  //  الصفحة الرئيسية: عرض المنتجات
  // ==========================================================


  // ----------------------------------------------------------
  //  بيانات منظمة للبحث: بتتبني من نفس المنتجات المعروضة،
  //  فلو الأسعار اتغيرت من صفحة الأسعار بتروح معاها على طول.
  // ----------------------------------------------------------
  function updateItemListJsonLd() {
    var groups = window.SHOP_GROUPS || [];
    var items = [];
    var origin = window.location.origin;

    groups.forEach(function (group) {
      (group.items || []).forEach(function (p) {
        var price = Number(p.price);
        if (!isFinite(price) || price <= 0) return;
        var product = {
          '@type': 'Product',
          name: p.name,
          brand: { '@type': 'Brand', name: 'متجر الكوفات' },
          offers: {
            '@type': 'Offer',
            price: String(price),
            priceCurrency: 'EGP',
            availability: 'https://schema.org/InStock',
            url: origin + '/order?id=' + encodeURIComponent(p.id),
            seller: { '@id': origin + '/#store' }
          }
        };
        var spec = topSpec(p.specs);
        if (spec) product.description = spec;
        items.push({ '@type': 'ListItem', position: items.length + 1, item: product });
      });
    });

    if (!items.length) return;

    var data = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'كوفات شاشات ومونيتورات',
      numberOfItems: items.length,
      itemListElement: items
    };

    var el = document.querySelector('script[data-shop-jsonld="itemlist"]');
    if (!el) {
      el = document.createElement('script');
      el.type = 'application/ld+json';
      el.setAttribute('data-shop-jsonld', 'itemlist');
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify(data).replace(/<\//g, '<\\/');
  }

  // ----------------------------------------------------------
  //  الحركة: الكروت تظهر وهي بتدخل الشاشة، مرة واحدة بس
  // ----------------------------------------------------------
  function setupReveal(root, instant) {
    if (!window.IntersectionObserver) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    root.classList.add('js-reveal');
    var items = [].slice.call(root.querySelectorAll('.card, .group-head'));
    items.forEach(function (el) { el.classList.add('reveal'); });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
        setTimeout(function () { entry.target.style.transitionDelay = ''; }, 900);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });

    var viewport = window.innerHeight || 800;
    items.forEach(function (el, i) {
      // بعد ما الأسعار توصل، اللي على الشاشة يظهر فورًا من غير حركة
      if (instant && el.getBoundingClientRect().top < viewport) {
        el.classList.add('in');
        return;
      }
      el.style.transitionDelay = (Math.min(i % 5, 4) * 70) + 'ms';
      io.observe(el);
    });
  }

  // الهيدر بيصغر وبياخد ظل خفيف مع النزول
  function setupHeader() {
    var top = document.querySelector('.top');
    if (!top) return;
    var update = function () {
      top.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  function renderShop(root, animate) {
    if (!currentCategory) currentCategory = categoryFromUrl();
    var active = currentCategory;
    var html = catBarMarkup(active);
    var shown = 0;

    (window.SHOP_GROUPS || []).forEach(function (group) {
      var items = (group.items || []).filter(function (product) {
        if (active === 'all') return true;
        return String(product.category || firstCategoryId()) === String(active);
      });
      if (!items.length) return;
      shown += items.length;
      html += '<section class="group">';
      html += '<div class="group-head"><h2>' + group.title + '</h2></div>';
      html += '<div class="grid">';
      items.forEach(function (product) {
        var out = !isAvailable(product);
        html +=
          '<article class="card' + (out ? ' is-out' : '') + '">' +
          mediaMarkup(product, product.shape || group.kind) +
          '<div class="card-body">' +
          productBadges(product) +
          '<h3 class="card-name"><a href="' + productHref(product.id) + '">' + product.name + '</a></h3>' +
          '<p class="card-specs">' + topSpec(product.specs) + '</p>' +
          '<div class="card-foot">' +
          '<span class="price">' + money(product.price) + ' <small>ج.م</small></span>' +
          (out
            ? '<button type="button" class="btn btn-quiet btn-sm" disabled>غير متوفر</button>'
            : '<button type="button" class="btn btn-primary btn-sm" data-add="' + encodeURIComponent(product.id) + '">أضف للسلة</button>') +
          '</div>' +
          '</div>' +
          '</article>';
      });
      html += '</div></section>';
    });

    if (!shown) {
      html += '<p class="lead">مفيش منتجات في التصنيف ده لسه.</p>';
    }

    root.innerHTML = html;
    if (animate) setupReveal(root);
    else setupReveal(root, true);
    updateItemListJsonLd();
    updateCartBadge();
  }

  // ==========================================================
  //  صفحة الطلب
  // ==========================================================

  // ==========================================================
  //  صفحة السلة والتأكيد
  // ==========================================================

  function cartLineMarkup(line) {
    return (
      '<div class="cart-line" data-line="' + line.id + '">' +
      '<div class="cart-line-top">' +
      '<p class="cart-line-name">' + line.name + '</p>' +
      '<span class="cart-line-price">' + money(line.price * line.qty) + ' <small>ج.م</small></span>' +
      '</div>' +
      '<p class="cart-line-spec">' + line.specs + '</p>' +
      '<div class="cart-line-bottom">' +
      '<div class="qty qty-sm">' +
      '<button type="button" data-cart-act="minus" data-id="' + line.id + '" aria-label="قلل الكمية">−</button>' +
      '<output aria-live="polite">' + line.qty + '</output>' +
      '<button type="button" data-cart-act="plus" data-id="' + line.id + '" aria-label="زود الكمية">+</button>' +
      '</div>' +
      '<button type="button" class="cart-remove" data-cart-act="remove" data-id="' + line.id + '">حذف</button>' +
      '</div>' +
      '</div>'
    );
  }

  function renderCart(root) {
    var lines = cartLines();
    var dropped = DROPPED.slice();
    var droppedNote = dropped.length
      ? '<p class="msg show msg-warn">المنتجات دي مش متوفرة دلوقتي فشيلناها من السلة: ' +
        dropped.join('، ') + '</p>'
      : '';
    updateCartBadge();

    if (!lines.length) {
      root.innerHTML =
        '<a class="back" href="index.html">← كل الكوفات</a>' +
        '<h1>السلة</h1>' +
        droppedNote +
        '<p class="lead">السلة فاضية. اختار مقاس الكوفا اللي يناسبك وارجع هنا.</p>' +
        '<div class="actions">' +
        '<a class="btn btn-primary btn-block" href="index.html">شوف الكوفات</a>' +
        '</div>';
      return;
    }

    var total = cartTotal(lines);
    var pieces = lines.reduce(function (sum, line) {
      return sum + line.qty;
    }, 0);

    root.innerHTML =
      '<a class="back" href="index.html">← كل الكوفات</a>' +
      '<h1>السلة</h1>' +
      '<p class="lead">' + pieces + ' قطعة في السلة. عدّل الكميات، وبعدين أكّد الطلب مرة واحدة.</p>' +
      droppedNote +
      '<div class="cart-lines">' +
      lines.map(cartLineMarkup).join('') +
      '</div>' +
      '<form class="panel" id="order-form" novalidate>' +
      '<h2>بياناتك</h2>' +
      '<div class="field">' +
      '<label for="name">الاسم</label>' +
      '<input id="name" name="name" type="text" autocomplete="name" placeholder="اسمك" required>' +
      '</div>' +
      '<div class="field">' +
      '<label for="phone">رقم الموبايل</label>' +
      '<input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx" required>' +
      '<p class="hint">هنكلمك على الرقم ده عشان نأكد الطلب.</p>' +
      '</div>' +
      '<div class="field">' +
      '<label for="note">ملاحظة (اختياري)</label>' +
      '<textarea id="note" name="note" placeholder="مثال: محتاج أعرف موعد التوصيل"></textarea>' +
      '</div>' +
      '<div class="total"><span>الإجمالي</span><strong id="total">' + money(total) + ' ج.م</strong></div>' +
      '<div class="actions">' +
      '<button type="submit" class="btn btn-primary btn-block" id="send">أكّد الطلب</button>' +
      '<a class="btn btn-secondary btn-block" id="wa" href="#" rel="noopener">أو ابعتها واتساب</a>' +
      '<p class="note">الطلب بيوصل للمحل على طول. مفيش دفع على الموقع.</p>' +
      '</div>' +
      '<p class="msg msg-error" id="err" role="alert"></p>' +
      '</form>';

    var form = document.getElementById('order-form');
    var nameEl = document.getElementById('name');
    var phoneEl = document.getElementById('phone');
    var noteEl = document.getElementById('note');
    var waEl = document.getElementById('wa');
    var errEl = document.getElementById('err');
    var sendEl = document.getElementById('send');
    var busy = false;

    function buildOrder() {
      return {
        items: lines.map(function (line) {
          return {
            id: line.id,
            name: line.name,
            specs: line.specs,
            price: line.price,
            quantity: line.qty,
            total: line.price * line.qty
          };
        }),
        item_count: lines.length,
        pieces: pieces,
        total: total,
        customer_name: nameEl.value.trim(),
        customer_phone: phoneEl.value.trim(),
        note: noteEl.value.trim(),
        page: window.location.href
      };
    }

    function refreshWa() {
      var preview = buildOrder();
      preview.customer_name = preview.customer_name || 'غير مكتوب';
      preview.customer_phone = preview.customer_phone || 'غير مكتوب';
      waEl.href = waLink(orderMessage(preview));
    }

    function showError(text) {
      errEl.textContent = text;
      errEl.classList.add('show');
    }

    function clearError() {
      errEl.textContent = '';
      errEl.classList.remove('show');
    }

    nameEl.addEventListener('input', function () {
      clearError();
      refreshWa();
    });
    phoneEl.addEventListener('input', function () {
      clearError();
      refreshWa();
    });
    noteEl.addEventListener('input', refreshWa);

    refreshWa();

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (busy) return;
      clearError();

      var name = nameEl.value.trim();
      var phone = phoneEl.value.trim();
      var phoneDigits = digitsOf(phone);

      if (!name && !phone) return showError('اكتب اسمك ورقم موبايلك قبل ما تكمل.');
      if (!name) return showError('اكتب اسمك قبل ما تكمل.');
      if (!phone) return showError('اكتب رقم موبايلك قبل ما تكمل.');
      if (phoneDigits.length < 8) return showError('رقم الموبايل ناقص، اكتبه كامل.');
      if (!lines.length) return showError('السلة فاضية.');

      var order = buildOrder();

      if (!ORDER_ENDPOINT) {
        return showError(
          'الاستقبال التلقائي لسه مش متظبط. اضغط "أو ابعتها واتساب" تحت عشان الطلب يوصلك.'
        );
      }

      busy = true;
      sendEl.disabled = true;
      sendEl.textContent = 'بنراجع السعر...';

      // الأسعار بتتراجع لحظة الإرسال. لو اتغيرت بنعرض الجديد
      // ومبنبعتش غير بعد ما العميل يوافق عليه.
      var typed = { name: nameEl.value, phone: phoneEl.value, note: noteEl.value };

      loadProducts()
        .then(function (fresh) {
          if (!fresh) throw new Error('no-fresh');

          var byId = {};
          fresh.forEach(function (item) {
            byId[String(item.id)] = item;
          });

          var changed = [];
          var gone = [];
          lines.forEach(function (line) {
            var now = byId[String(line.id)];
            if (!now || now.available === false) {
              gone.push(line.name);
              return;
            }
            if (Number(now.price) !== Number(line.price)) changed.push(line.name);
          });

          if (!changed.length && !gone.length) return 'same';

          window.SHOP_GROUPS = groupsFromProducts(fresh);
          renderCart(root);

          var nameField = document.getElementById('name');
          var phoneField = document.getElementById('phone');
          var noteField = document.getElementById('note');
          if (nameField) nameField.value = typed.name;
          if (phoneField) phoneField.value = typed.phone;
          if (noteField) noteField.value = typed.note;

          var errBox = document.getElementById('err');
          var text = gone.length
            ? 'المنتجات دي مش متوفرة دلوقتي: ' + gone.join('، ') + '. شيلناها من السلة، راجع الطلب وبعدين ابعت تاني.'
            : 'السعر اتغير. الإجمالي اللي فوق هو السعر الحالي — راجعه، وبعدين اضغط أكّد الطلب تاني.';
          if (errBox) {
            errBox.textContent = text;
            errBox.classList.add('show');
          }
          return 'stale';
        })
        .then(function (result) {
          if (result !== 'same') return;
          return sendOrder(order).then(function (sent) {
            writeCart([]);
            if (sent === 'ok') {
              showDone(root, order, 'تم إرسال الطلب');
            } else {
              showDone(
                root,
                order,
                'الطلب اتبعت، بس مش متأكدين إنه وصل',
                'الاتصال بالسيرفر اتقطع قبل ما نتأكد. لو مفيش رد من المحل خلال نص ساعة، ابعتها واتساب من الزرار تحت.'
              );
            }
          });
        })
        .catch(function (error) {
          if (error && error.message === 'no-fresh') {
            busy = false;
            sendEl.disabled = false;
            sendEl.textContent = 'أكّد الطلب';
            showError('مش قادرين نتأكد من السعر دلوقتي. جرّب تاني بعد لحظة، أو ابعته واتساب من الزرار تحت.');
            return;
          }
          busy = false;
          sendEl.disabled = false;
          sendEl.textContent = 'أكّد الطلب';
          showError('الطلب موصلش. جرّب تاني، أو ابعته واتساب من الزرار تحت.');
        });
    });
  }

  // بيبعت الطلب على Apps Script.
  // بنبعت Content-Type: text/plain عشان المتصفح ميعملش preflight
  // وApps Script ميرفضهاش. النص نفسه JSON.
  function sendOrder(order) {
    return fetch(ORDER_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(order)
    }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response
        .json()
        .then(function (data) {
          if (data && data.ok === false) throw new Error('rejected');
          return 'ok';
        })
        .catch(function (parseError) {
          // رد مش JSON: الطلب غالبًا وصل، بس مش قادرين نتأكد
          if (parseError && parseError.message === 'rejected') throw parseError;
          return 'unknown';
        });
    });
  }

  function showDone(root, order, title, note) {
    var message = orderMessage(order);
    var rows = (order.items || [])
      .map(function (item) {
        return (
          '<div><dt>' + item.name + ' × ' + item.quantity + '</dt><dd>' +
          money(item.total) + ' ج.م</dd></div>'
        );
      })
      .join('');

    root.innerHTML =
      '<div class="done">' +
      '<div class="tick">✓</div>' +
      '<h1>' + title + '</h1>' +
      '<p>' + (note || 'هنكلمك على ' + order.customer_phone + ' عشان نأكد الطلب.') + '</p>' +
      '<dl class="summary">' +
      rows +
      '<div><dt>الإجمالي</dt><dd>' + money(order.total) + ' ج.م</dd></div>' +
      '<div><dt>الاسم</dt><dd>' + order.customer_name + '</dd></div>' +
      '<div><dt>الموبايل</dt><dd>' + order.customer_phone + '</dd></div>' +
      '</dl>' +
      '<div class="actions">' +
      '<a class="btn btn-secondary btn-block" href="' + waLink(message) + '" rel="noopener">ابعت نسخة واتساب كمان</a>' +
      '<a class="btn btn-quiet btn-block" href="index.html">ارجع للكوفات</a>' +
      '</div>' +
      '</div>';
    window.scrollTo(0, 0);
    updateCartBadge();
  }


  // ==========================================================
  //  تقييمات العملاء
  //  بتقرا من نفس رابط الاستقبال (?action=reviews) اللي بيرجّع
  //  التقييمات الموافق عليها بس. التعليق بيتحط كنص عادي،
  //  مش HTML، عشان محدش يقدر يحقن حاجة في الصفحة.
  // ==========================================================

  var REVIEWS_KEY = 'demo_review_at';
  var REVIEW_COOLDOWN = 5 * 60 * 1000;

  function loadReviews() {
    if (!ORDER_ENDPOINT) return Promise.resolve(null);
    var url =
      ORDER_ENDPOINT +
      (ORDER_ENDPOINT.indexOf('?') >= 0 ? '&' : '?') +
      'action=reviews&t=' +
      Date.now();

    var slow = new Promise(function (resolve) {
      setTimeout(function () {
        resolve(null);
      }, 6000);
    });

    var request = fetch(url, { cache: 'no-store' })
      .then(function (response) {
        return response.ok ? response.json() : null;
      })
      .then(function (data) {
        return data && data.ok ? data : null;
      })
      .catch(function () {
        return null;
      });

    return Promise.race([request, slow]);
  }

  function starsMarkup(stars) {
    var n = Math.max(0, Math.min(5, Math.round(Number(stars) || 0)));
    var out = '';
    for (var i = 1; i <= 5; i++) {
      out += '<span class="star' + (i <= n ? ' on' : '') + '">★</span>';
    }
    return out;
  }

  function reviewDate(value) {
    if (!value) return '';
    var d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    var mm = ('0' + (d.getMonth() + 1)).slice(-2);
    var dd = ('0' + d.getDate()).slice(-2);
    return dd + '/' + mm + '/' + d.getFullYear();
  }

  function reviewCard(review) {
    var card = document.createElement('article');
    card.className = 'review';

    var top = document.createElement('div');
    top.className = 'review-top';

    var stars = document.createElement('span');
    stars.className = 'stars';
    stars.setAttribute('aria-label', review.stars + ' من 5');
    stars.innerHTML = starsMarkup(review.stars);

    var name = document.createElement('span');
    name.className = 'review-name';
    name.textContent = review.name;

    top.appendChild(name);
    top.appendChild(stars);

    var body = document.createElement('p');
    body.className = 'review-text';
    body.textContent = review.comment;

    card.appendChild(top);
    card.appendChild(body);

    if (review.date) {
      var date = document.createElement('p');
      date.className = 'review-date';
      date.textContent = reviewDate(review.date);
      card.appendChild(date);
    }

    return card;
  }

  function renderReviews(root) {
    root.innerHTML = '';

    var head = document.createElement('div');
    head.className = 'reviews-head';

    var title = document.createElement('h2');
    title.textContent = 'تقييمات العملاء';
    head.appendChild(title);

    var score = document.createElement('div');
    score.className = 'reviews-score';
    head.appendChild(score);

    var list = document.createElement('div');
    list.className = 'review-list';

    var form = document.createElement('form');
    form.className = 'panel review-form';
    form.setAttribute('novalidate', '');
    form.innerHTML =
      '<h2>قيّم كوفات</h2>' +
      '<div class="field">' +
      '<label for="rv-name">اسمك</label>' +
      '<input id="rv-name" name="rv-name" type="text" maxlength="40" autocomplete="name" placeholder="اسمك الأول" required>' +
      '</div>' +
      '<div class="field">' +
      '<label>تقييمك</label>' +
      '<div class="star-pick" id="rv-stars" role="radiogroup" aria-label="تقييمك من 5">' +
      '<button type="button" class="star-btn" data-star="1" role="radio" aria-checked="false" aria-label="نجمة">★</button>' +
      '<button type="button" class="star-btn" data-star="2" role="radio" aria-checked="false" aria-label="نجمتين">★</button>' +
      '<button type="button" class="star-btn" data-star="3" role="radio" aria-checked="false" aria-label="3 نجوم">★</button>' +
      '<button type="button" class="star-btn" data-star="4" role="radio" aria-checked="false" aria-label="4 نجوم">★</button>' +
      '<button type="button" class="star-btn" data-star="5" role="radio" aria-checked="false" aria-label="5 نجوم">★</button>' +
      '</div>' +
      '</div>' +
      '<div class="field">' +
      '<label for="rv-text">تعليقك</label>' +
      '<textarea id="rv-text" name="rv-text" maxlength="500" placeholder="إيه رأيك في الكوفا؟" required></textarea>' +
      '<p class="hint" dir="ltr"><span id="rv-count">0</span> / 500</p>' +
      '</div>' +
      '<div class="actions">' +
      '<button type="submit" class="btn btn-primary btn-block" id="rv-send">ابعت التقييم</button>' +
      '</div>' +
      '<p class="msg" id="rv-msg" role="status" aria-live="polite"></p>';

    root.appendChild(head);
    root.appendChild(list);
    root.appendChild(form);

    var scoreEl = score;
    var listEl = list;
    var msgEl = form.querySelector('#rv-msg');
    var nameEl = form.querySelector('#rv-name');
    var textEl = form.querySelector('#rv-text');
    var countEl = form.querySelector('#rv-count');
    var sendEl = form.querySelector('#rv-send');
    var starsWrap = form.querySelector('#rv-stars');
    var rating = 0;
    var busy = false;

    function say(text, kind) {
      msgEl.textContent = text;
      msgEl.className = 'msg show ' + (kind || 'msg-ok');
    }

    function clearSay() {
      msgEl.textContent = '';
      msgEl.className = 'msg';
    }

    function paintStars() {
      var buttons = starsWrap.querySelectorAll('.star-btn');
      for (var i = 0; i < buttons.length; i++) {
        var value = Number(buttons[i].getAttribute('data-star'));
        buttons[i].classList.toggle('on', value <= rating);
        buttons[i].setAttribute('aria-checked', value === rating ? 'true' : 'false');
      }
    }

    starsWrap.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('.star-btn') : null;
      if (!btn) return;
      rating = Number(btn.getAttribute('data-star')) || 0;
      paintStars();
      clearSay();
    });

    textEl.addEventListener('input', function () {
      countEl.textContent = String(textEl.value.length);
      clearSay();
    });
    nameEl.addEventListener('input', clearSay);

    function cooldownLeft() {
      try {
        var at = Number(window.localStorage.getItem(REVIEWS_KEY) || 0);
        if (!at) return 0;
        var left = REVIEW_COOLDOWN - (Date.now() - at);
        return left > 0 ? left : 0;
      } catch (err) {
        return 0;
      }
    }

    function showCooldown() {
      var left = cooldownLeft();
      if (!left) return false;
      var mins = Math.ceil(left / 60000);
      say('وصلنا تقييمك. تقدر تضيف تاني بعد ' + mins + ' دقيقة.', 'msg-warn');
      sendEl.disabled = true;
      return true;
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (busy) return;
      clearSay();

      var name = nameEl.value.trim();
      var comment = textEl.value.trim();

      if (!name) return say('اكتب اسمك.', 'msg-error');
      if (!rating) return say('اختار من 1 لـ 5 نجوم.', 'msg-error');
      if (!comment) return say('اكتب تعليقك.', 'msg-error');
      if (comment.length > 500) return say('التعليق أطول من 500 حرف.', 'msg-error');
      if (showCooldown()) return;

      busy = true;
      sendEl.disabled = true;
      sendEl.textContent = 'بيتبعت...';

      fetch(ORDER_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'add-review',
          name: name,
          stars: rating,
          comment: comment
        })
      })
        .then(function (response) {
          return response.ok ? response.json() : null;
        })
        .then(function (data) {
          busy = false;
          sendEl.disabled = false;
          sendEl.textContent = 'ابعت التقييم';

          if (!data || data.ok === false) {
            say((data && data.error) || 'التقييم موصلش. جرّب تاني.', 'msg-error');
            return;
          }

          try {
            window.localStorage.setItem(REVIEWS_KEY, String(Date.now()));
          } catch (err) {
            // مفيش تخزين: مش مشكلة
          }

          nameEl.value = '';
          textEl.value = '';
          countEl.textContent = '0';
          rating = 0;
          paintStars();
          say('شكرًا! تقييمك ظهر على الموقع.', 'msg-ok');
          sendEl.disabled = true;
          refreshReviews();
        })
        .catch(function () {
          busy = false;
          sendEl.disabled = false;
          sendEl.textContent = 'ابعت التقييم';
          say('التقييم موصلش. جرّب تاني.', 'msg-error');
        });
    });

    paintStars();
    showCooldown();

    function refreshReviews() {
      scoreEl.innerHTML = '';
      scoreEl.className = 'reviews-score';
      listEl.innerHTML = '';

      loadReviews().then(function (data) {
      var reviews = (data && data.reviews) || [];

      if (reviews.length) {
        var avg = document.createElement('span');
        avg.className = 'reviews-avg';
        avg.textContent = String(data.average).replace('.0', '');

        var stars = document.createElement('span');
        stars.className = 'stars';
        stars.innerHTML = starsMarkup(Math.round(data.average));

        var count = document.createElement('span');
        count.className = 'reviews-count';
        count.textContent =
          data.count + ' ' + (data.count === 1 ? 'تقييم' : 'تقييمات');

        scoreEl.appendChild(avg);
        scoreEl.appendChild(stars);
        scoreEl.appendChild(count);

        reviews.forEach(function (review) {
          listEl.appendChild(reviewCard(review));
        });
        return;
      }

      scoreEl.className = 'reviews-empty';
      scoreEl.textContent = 'لسه مفيش تقييمات. كن أول واحد يقول رأيه في كوفات.';
      });
    }

    refreshReviews();
  }

  // ==========================================================
  //  صفحة المنتج: التفاصيل والكمية
  //  بتفتح من ضغطة على صورة المنتج أو اسمه في الصفحة الرئيسية
  // ==========================================================

  function groupOf(id) {
    var groups = window.SHOP_GROUPS || [];
    for (var g = 0; g < groups.length; g++) {
      var items = groups[g].items || [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === id) return groups[g];
      }
    }
    return null;
  }

  // سطر المواصفات ممكن يكون أكتر من جزء، مفصولين بـ ·
  function specParts(product) {
    return String(product.specs || '')
      .split('·')
      .map(function (part) { return part.trim(); })
      .filter(function (part) { return !!part; });
  }

  // المقاس: من خانة المقاس، أو من الاسم زي "كوفات شاشة 43 بوصة"
  function sizeLabel(product) {
    if (product.size) return String(product.size).trim();
    var match = String(product.name || '').match(/(\d+(?:\.\d+)?)\s*(بوصة|إنش|انش)/);
    return match ? match[1] + ' ' + match[2] : '';
  }

  function cartQtyOf(id) {
    var list = readCart();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i].qty;
    }
    return 0;
  }

  function readIdFromUrl() {
    try {
      return new URLSearchParams(window.location.search).get('id') || '';
    } catch (err) {
      return '';
    }
  }

  function renderProductDetail(root, state) {
    var product = findProduct(state.id);
    var group = groupOf(state.id);
    state.product = product;

    if (!product) {
      root.innerHTML =
        '<a class="back" href="index.html">← كل الكوفات</a>' +
        '<h1>المنتج مش موجود</h1>' +
        '<p class="lead">يمكن المقاس ده اتشال من الموقع. شوف باقي المقاسات من هنا.</p>' +
        '<div class="actions"><a class="btn btn-primary btn-block" href="index.html">شوف الكوفات</a></div>';
      return;
    }

    document.title = product.name + ' · متجر الكوفات';

    var kind = product.shape || (group && group.kind) || 'monitor';
    var size = sizeLabel(product);
    var specs = specParts(product).filter(function (part) {
      return !size || part.replace(/\s+/g, ' ') !== size;
    });

    var rows = '';
    if (size) {
      rows += '<div class="spec-row"><dt>المقاس</dt><dd>' + size + '</dd></div>';
    }
    if (group) {
      rows += '<div class="spec-row"><dt>النوع</dt><dd>' + group.title + '</dd></div>';
    }
    rows += '<div class="spec-row"><dt>التوفر</dt><dd>' +
      (isAvailable(product) ? 'متوفر' : 'غير متوفر دلوقتي') + '</dd></div>';
    if (specs.length) {
      rows +=
        '<div class="spec-row"><dt>المواصفات</dt><dd><ul class="spec-list">' +
        specs.map(function (part) { return '<li>' + part + '</li>'; }).join('') +
        '</ul></dd></div>';
    }

    var details = String(product.details || '')
      .split('\n')
      .map(function (line) { return line.replace(/^\s*[-•*]\s*/, '').trim(); })
      .filter(function (line) { return !!line; });

    var detailsHtml = details.length
      ? '<div class="detail-more">' +
        '<h2>تفاصيل</h2>' +
        '<ul class="spec-list">' +
        details.map(function (line) { return '<li>' + line + '</li>'; }).join('') +
        '</ul></div>'
      : '';

    var siblings = group
      ? (group.items || []).filter(function (item) { return item.id !== product.id; })
      : [];
    var others = siblings.length
      ? '<section class="detail-others">' +
        '<h2>مقاسات تانية</h2>' +
        '<div class="chips">' +
        siblings.map(function (item) {
          return (
            '<a class="chip" href="' + productHref(item.id) + '">' +
            String(item.name).replace('كوفات ', '') +
            ' · ' + money(item.price) + ' ج.م</a>'
          );
        }).join('') +
        '</div></section>'
      : '';

    var media = product.image
      ? '<img src="' + product.image + '" alt="' + product.name + '">'
      : placeholder(kind);

    root.innerHTML =
      '<a class="back" href="index.html">← كل الكوفات</a>' +
      '<article class="detail">' +
      '<div class="detail-media">' + media + '</div>' +
      '<div class="detail-body">' +
      (group ? '<p class="detail-group">' + group.title + '</p>' : '') +
      productBadges(product, 'detail-badges') +
      '<h1 class="detail-name">' + product.name + '</h1>' +
      '<p class="detail-price">' + money(product.price) + ' <small>ج.م</small></p>' +
      '<dl class="spec-table">' + rows + '</dl>' +
      detailsHtml +
      '<div class="qty-field">' +
      '<span class="qty-label">الكمية</span>' +
      '<div class="qty">' +
      '<button type="button" data-qty="-1" aria-label="قلل الكمية">−</button>' +
      '<output id="detail-qty" aria-live="polite">' + state.qty + '</output>' +
      '<button type="button" data-qty="1" aria-label="زود الكمية">+</button>' +
      '</div>' +
      '<span class="qty-total" id="detail-total">' + money(product.price * state.qty) + ' ج.م</span>' +
      '</div>' +
      '<div class="actions">' +
      (isAvailable(product)
        ? '<button type="button" class="btn btn-primary btn-block" data-detail-act="add">أضف للسلة</button>' +
          '<button type="button" class="btn btn-secondary btn-block" data-detail-act="buy">اطلب على طول</button>' +
          '<a class="btn btn-quiet btn-block" id="detail-wa" href="#" rel="noopener">اسأل عن التفاصيل على واتساب</a>'
        : '<button type="button" class="btn btn-quiet btn-block" disabled>غير متوفر دلوقتي</button>' +
          '<a class="btn btn-secondary btn-block" id="detail-wa" href="#" rel="noopener">اسأل عنه على واتساب</a>') +
      '</div>' +
      '<p class="note">' +
      (isAvailable(product)
        ? 'الطلب بيوصل للمحل على طول. مفيش دفع على الموقع.'
        : 'المنتج مش متوفر دلوقتي، فمش ممكن يتحط في السلة. كلّمنا على واتساب ونقولك امتى يرجع.') +
      '</p>' +
      '<p class="msg" id="detail-msg" role="status" aria-live="polite"></p>' +
      '</div>' +
      '</article>' +
      others;

    paintDetailWa(root, product, specs);
    updateCartBadge();
  }

  function paintDetailWa(root, product, specs) {
    var waEl = root.querySelector('#detail-wa');
    if (!waEl) return;
    var text =
      'استفسار عن ' + product.name +
      (specs && specs.length ? ' (' + specs.join(' · ') + ')' : '') +
      ' من موقع ' + SHOP_NAME;
    waEl.href = waLink(text);
  }

  function handleDetailClick(event, root, state) {
    var product = state.product;
    if (!product) return;
    var target = event.target;

    var stepBtn = target.closest ? target.closest('[data-qty]') : null;
    if (stepBtn) {
      state.qty = Math.min(MAX_QTY, Math.max(1, state.qty + Number(stepBtn.getAttribute('data-qty'))));
      var qtyEl = root.querySelector('#detail-qty');
      var totalEl = root.querySelector('#detail-total');
      if (qtyEl) qtyEl.textContent = String(state.qty);
      if (totalEl) totalEl.textContent = money(product.price * state.qty) + ' ج.م';
      return;
    }

    var actBtn = target.closest ? target.closest('[data-detail-act]') : null;
    if (!actBtn) return;
    if (!isAvailable(product)) return;

    var what = actBtn.getAttribute('data-detail-act');
    var before = cartQtyOf(product.id);
    addToCart(product.id, state.qty);
    var after = cartQtyOf(product.id);

    if (what === 'buy') {
      window.location.href = 'cart';
      return;
    }

    var msgEl = root.querySelector('#detail-msg');
    if (!msgEl) return;

    if (after > before) {
      msgEl.className = 'msg show msg-ok';
      msgEl.innerHTML =
        'اتضافت للسلة (' + (after - before) + '). <a href="cart.html">افتح السلة ←</a>';
      actBtn.textContent = 'اتضافت ✓';
      clearTimeout(actBtn._addedTimer);
      actBtn._addedTimer = setTimeout(function () {
        actBtn.textContent = 'أضف للسلة';
      }, 1600);
    } else if (before >= MAX_QTY) {
      msgEl.className = 'msg show msg-warn';
      msgEl.innerHTML = 'أقصى كمية للمنتج ده ' + MAX_QTY + ' قطع. <a href="cart.html">شوف السلة ←</a>';
    } else {
      msgEl.className = 'msg show msg-warn';
      msgEl.innerHTML = 'السلة مليانة بأنواع مختلفة. <a href="cart.html">شيل حاجة من السلة ←</a>';
    }
  }

  // ==========================================================
  //  التشغيل
  // ==========================================================

  document.addEventListener('DOMContentLoaded', function () {
    var shop = document.getElementById('shop');
    if (shop) {
      shop.addEventListener('click', function (event) {
        var chip = event.target.closest ? event.target.closest('[data-cat]') : null;
        if (chip) {
          currentCategory = chip.getAttribute('data-cat') || 'all';
          renderShop(shop, false);
          return;
        }
        var btn = event.target.closest ? event.target.closest('[data-add]') : null;
        if (!btn) return;
        addToCart(btn.getAttribute('data-add'), 1);
        if (!btn.getAttribute('data-label')) btn.setAttribute('data-label', btn.textContent);
        btn.textContent = 'اتضافت ✓';
        btn.classList.add('is-added');
        clearTimeout(btn._addedTimer);
        btn._addedTimer = setTimeout(function () {
          btn.textContent = btn.getAttribute('data-label');
          btn.classList.remove('is-added');
        }, 1400);
      });

      var cached = readCache();
      if (cached) {
        if (cached.categories && cached.categories.length) {
          window.SHOP_CATEGORIES = cached.categories;
        }
        window.SHOP_GROUPS = groupsFromProducts(cached.products);
        renderShop(shop, false);
      } else {
        renderSkeleton(shop);
      }

      loadProducts().then(function (products) {
        if (!products) {
          if (!cached) renderShop(shop, false);
          return;
        }
        if (cached && sameCatalogue(cached.products, products)) return;
        window.SHOP_GROUPS = groupsFromProducts(products);
        renderShop(shop, false);
      });
    }

    var cart = document.getElementById('cart');
    if (cart) {
      primeFromCache();
      renderCart(cart);

      cart.addEventListener('click', function (event) {
        var btn = event.target.closest ? event.target.closest('[data-cart-act]') : null;
        if (!btn) return;
        var id = btn.getAttribute('data-id');
        var act = btn.getAttribute('data-cart-act');
        if (act === 'plus') changeQty(id, 1);
        else if (act === 'minus') changeQty(id, -1);
        else if (act === 'remove') removeFromCart(id);
        renderCart(cart);
      });

      loadProducts().then(function (products) {
        if (!products) return;
        var nameEl = document.getElementById('name');
        var phoneEl = document.getElementById('phone');
        var noteEl = document.getElementById('note');
        if (nameEl && (nameEl.value || phoneEl.value || noteEl.value)) return;
        window.SHOP_GROUPS = groupsFromProducts(products);
        renderCart(cart);
      });
    }

    var detail = document.getElementById('product');
    if (detail) {
      primeFromCache();
      var detailState = { id: readIdFromUrl(), qty: 1, product: null };
      var detailTouched = false;
      detail.addEventListener('click', function (event) {
        detailTouched = true;
        handleDetailClick(event, detail, detailState);
      });
      renderProductDetail(detail, detailState);
      loadProducts().then(function (products) {
        if (!products || detailTouched) return;
        window.SHOP_GROUPS = groupsFromProducts(products);
        renderProductDetail(detail, detailState);
      });
    }

    setupHeader();

    updateCartBadge();

    var reviews = document.getElementById('reviews');
    if (reviews) renderReviews(reviews);

    var phone = document.getElementById('shop-phone');
    if (phone) phone.textContent = SHOP_PHONE_DISPLAY;
  });
})();
