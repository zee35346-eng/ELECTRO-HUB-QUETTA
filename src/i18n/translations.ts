import { Language, OrderStatus, PaymentMethod, PaymentStatus, ProductCategory } from '../types/store';

export const CATEGORY_LABELS: Record<ProductCategory | 'all', { en: string; ur: string }> = {
  all: { en: 'All Appliances', ur: 'تمام کچن اپلائنسز' },
  juicers_blenders: { en: 'Juicers & Blenders', ur: 'جوسر اور بلینڈر' },
  kitchen_cooking: { en: 'Air Fryers & Cooking', ur: 'ایئر فرائر اور کوکنگ' },
  hot_beverages: { en: 'Kettles & Chai Makers', ur: 'کیتلیاں اور چائے میکر' },
  food_prep: { en: 'Choppers & Mixers', ur: 'چوپر اور مکسر' },
  home_care: { en: 'Irons & Home Care', ur: 'استری اور ہوم کیئر' },
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, { en: string; ur: string }> = {
  pending: { en: 'Order Received', ur: 'آرڈر موصول ہو گیا' },
  confirmed: { en: 'Confirmed for Today', ur: 'آج کے لیے تصدیق شدہ' },
  packed: { en: 'Packed at Quetta Hub', ur: 'کوئٹہ ہب میں پیک' },
  out_for_delivery: { en: 'Out for Same-Day Delivery', ur: 'سیم ڈے ڈیلیوری کے لیے روانہ' },
  delivered: { en: 'Delivered & Checked', ur: 'ڈیلیور اور چیک مکمل' },
  cancelled: { en: 'Returned / Cancelled', ur: 'واپس / منسوخ' },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, { en: string; ur: string }> = {
  cod: { en: 'Cash on Delivery (Open & Check First)', ur: 'کیش آن ڈیلیوری (پہلے کھول کر چیک کریں)' },
  jazzcash: { en: 'JazzCash', ur: 'جاز کیش' },
  easypaisa: { en: 'EasyPaisa', ur: 'ایزی پیسہ' },
  bank_transfer: { en: 'Bank Transfer', ur: 'بینک ٹرانسفر' },
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, { en: string; ur: string }> = {
  unpaid: { en: 'Pay Cash After Checking Parcel', ur: 'پارسل چیک کرنے کے بعد نقد ادائیگی' },
  pending_verification: { en: 'Awaiting Verification', ur: 'تصدیق باقی ہے' },
  paid: { en: 'Paid & Settled', ur: 'ادائیگی مکمل' },
  refunded: { en: 'Refunded', ur: 'واپس کر دی گئی' },
};

export const UI_COPY: Record<Language, {
  brandName: string;
  tagline: string;
  navCatalog: string;
  navCategories: string;
  navOpenParcel: string;
  navTrack: string;
  bag: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  statSameDay: string;
  statSameDaySub: string;
  statFlatFee: string;
  statFlatFeeSub: string;
  statOpenParcel: string;
  statOpenParcelSub: string;
  statReturnPolicy: string;
  statReturnPolicySub: string;
  searchPlaceholder: string;
  sortFeatured: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  inStockOnly: string;
  signInGoogle: string;
  signOut: string;
  myOrders: string;
  addToBag: string;
  outOfStock: string;
  lowStockLabel: string;
  inStockLabel: string;
  offLabel: string;
  warrantyLabel: string;
  skuLabel: string;
  specsTitle: string;
  selectVariant: string;
  quantityLabel: string;
  collectionTitle: string;
  collectionSubtitle: string;
  openParcelTitle: string;
  openParcelSubtitle: string;
  emptyCatalog: string;
  bagTitle: string;
  bagEmpty: string;
  subtotalLabel: string;
  deliveryLabel: string;
  flatDeliveryHint: string;
  totalPayable: string;
  proceedCheckout: string;
  checkoutTitle: string;
  customerName: string;
  customerPhone: string;
  deliveryCity: string;
  deliveryZone: string;
  deliveryAddress: string;
  deliveryNotes: string;
  codPolicyBanner: string;
  placeOrder: string;
  signInToOrder: string;
  orderSuccessTitle: string;
  orderSuccessBody: string;
  trackTitle: string;
  trackSubtitle: string;
  noOrdersYet: string;
  cancelOrder: string;
  footerAddress: string;
  footerHours: string;
}> = {
  en: {
    brandName: 'ElectroHub Quetta',
    tagline: 'Your Electronics Shopping Destination',
    navCatalog: 'Appliances',
    navCategories: 'Categories',
    navOpenParcel: 'Open-Box COD',
    navTrack: 'My Orders',
    bag: 'Bag',
    heroEyebrow: 'Same-Day Quetta Delivery · Flat PKR 350 · Open Parcel Before Paying',
    heroHeadline: 'Kitchen & home appliances delivered today — check the parcel before you pay.',
    heroSubheadline:
      'Shop heavy-duty juicers, glass blenders, digital air fryers, electric kettles, choppers, and steam irons across Quetta. Pay only PKR 350 flat delivery and inspect your parcel at the doorstep first.',
    heroPrimaryCta: 'Shop Kitchen Appliances',
    heroSecondaryCta: 'How Open-Parcel COD Works',
    statSameDay: 'Same-Day Quetta Delivery',
    statSameDaySub: 'Fast dispatch to your doorstep today',
    statFlatFee: 'Flat PKR 350 City-Wide',
    statFlatFeeSub: 'One fixed courier charge across Quetta',
    statOpenParcel: 'Open & Check First',
    statOpenParcelSub: 'Inspect quality before paying cash',
    statReturnPolicy: 'Easy Doorstep Return',
    statReturnPolicySub: 'Not satisfied? Pay only PKR 350 delivery',
    searchPlaceholder: 'Search juicers, blenders, air fryers, choppers, kettles...',
    sortFeatured: 'Sort: Popular',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    inStockOnly: 'In Stock Only',
    signInGoogle: 'Customer Sign In',
    signOut: 'Sign Out',
    myOrders: 'My Orders',
    addToBag: 'Order on COD',
    outOfStock: 'Out of Stock',
    lowStockLabel: 'Few Left',
    inStockLabel: 'Ready for Same-Day Dispatch',
    offLabel: 'Save',
    warrantyLabel: 'Warranty',
    skuLabel: 'Model',
    specsTitle: 'Key Specifications',
    selectVariant: 'Option',
    quantityLabel: 'Quantity',
    collectionTitle: 'Quetta Best-Selling Kitchen & Home Appliances',
    collectionSubtitle:
      'Open-box Cash on Delivery · Same-day Quetta courier for a flat PKR 350 fee.',
    openParcelTitle: 'Zero-Risk Shopping Across Quetta',
    openParcelSubtitle:
      'Open the parcel in front of our rider, verify the appliance, and pay only if you love it.',
    emptyCatalog: 'No matching kitchen appliances found. Reset filters to view all items.',
    bagTitle: 'Your Order Bag',
    bagEmpty: 'Your bag is empty. Pick a juicer, blender, or kitchen appliance to order on COD.',
    subtotalLabel: 'Appliances Subtotal',
    deliveryLabel: 'Flat Quetta Delivery',
    flatDeliveryHint: 'Same-day Quetta delivery at a flat rate of PKR 350. Open parcel before paying.',
    totalPayable: 'Cash on Delivery Total',
    proceedCheckout: 'Checkout with Cash on Delivery',
    checkoutTitle: 'Same-Day Quetta COD Checkout',
    customerName: 'Full Name',
    customerPhone: 'Mobile / WhatsApp Number',
    deliveryCity: 'City',
    deliveryZone: 'Quetta Area / Sector',
    deliveryAddress: 'Complete Street Address & Nearby Landmark',
    deliveryNotes: 'Delivery Timing / Rider Note (Optional)',
    codPolicyBanner:
      'Open-Parcel COD Policy: Open and inspect your appliance when our rider arrives. If you like it, pay the total in cash. If not satisfied, return it immediately by paying only the PKR 350 delivery fee.',
    placeOrder: 'Confirm Cash on Delivery Order',
    signInToOrder: 'Sign in with Google as Customer to Confirm Order',
    orderSuccessTitle: 'Order Booked for Same-Day Quetta Dispatch',
    orderSuccessBody:
      'No advance payment needed. Our rider will bring your parcel so you can open and check it before paying.',
    trackTitle: 'My Orders & Same-Day Tracking',
    trackSubtitle: 'Track your Quetta COD parcel from packing to doorstep inspection.',
    noOrdersYet: 'You have not placed any orders yet.',
    cancelOrder: 'Cancel Order',
    footerAddress: 'Al-Rehman Tech & Home Arcade, Jinnah Road, Quetta, Balochistan',
    footerHours: 'Same-Day Dispatch Daily · 10:00 AM – 9:30 PM PKT',
  },
  ur: {
    brandName: 'الیکٹرو ہب کوئٹہ',
    tagline: 'آپ کے کچن اور ہوم اپلائنسز کی منزل',
    navCatalog: 'اپلائنسز',
    navCategories: 'اقسام',
    navOpenParcel: 'اوپن پارسل COD',
    navTrack: 'میرے آرڈرز',
    bag: 'بیگ',
    heroEyebrow: 'کوئٹہ میں سیم ڈے ڈیلیوری · صرف 350 روپے کرایہ · پہلے پارسل چیک کریں',
    heroHeadline: 'جوسر، بلینڈر اور کچن اپلائنسز آج ہی گھر منگوائیں — پہلے چیک کریں پھر ادائیگی کریں۔',
    heroSubheadline:
      'ہیوی ڈیوٹی جوسر، گلاس بلینڈر، ایئر فرائر، الیکٹرک کیتلی، چوپر اور استری پورے کوئٹہ میں صرف 350 روپے فکس ڈیلیوری چارجز کے ساتھ۔',
    heroPrimaryCta: 'خریداری شروع کریں',
    heroSecondaryCta: 'اوپن پارسل پالیسی دیکھیں',
    statSameDay: 'اسی دن ڈیلیوری',
    statSameDaySub: 'آج آرڈر کریں، آج ہی کوئٹہ میں حاصل کریں',
    statFlatFee: 'صرف 350 روپے ڈیلیوری',
    statFlatFeeSub: 'پورے کوئٹہ کے لیے ایک ہی فکس ریٹ',
    statOpenParcel: 'پہلے پارسل کھول کر چیک کریں',
    statOpenParcelSub: 'تسلی کے بعد کیش آن ڈیلیوری ادائیگی',
    statReturnPolicy: 'آسان واپسی کی سہولت',
    statReturnPolicySub: 'پسند نہ آئے تو صرف 350 روپے ڈیلیوری دے کر واپس کریں',
    searchPlaceholder: 'جوسر، بلینڈر، ایئر فرائر، چوپر، کیتلی تلاش کریں...',
    sortFeatured: 'ترتیب: مقبول ترین',
    sortPriceAsc: 'قیمت: کم سے زیادہ',
    sortPriceDesc: 'قیمت: زیادہ سے کم',
    inStockOnly: 'صرف دستیاب اسٹاک',
    signInGoogle: 'کسٹمر سائن ان',
    signOut: 'سائن آؤٹ',
    myOrders: 'میرے آرڈرز',
    addToBag: 'کیش آن ڈیلیوری آرڈر کریں',
    outOfStock: 'اسٹاک ختم',
    lowStockLabel: 'چند باقی',
    inStockLabel: 'سیم ڈے ڈیلیوری کے لیے تیار',
    offLabel: 'بچت',
    warrantyLabel: 'وارنٹی',
    skuLabel: 'ماڈل',
    specsTitle: 'اہم خصوصیات',
    selectVariant: 'انتخاب',
    quantityLabel: 'تعداد',
    collectionTitle: 'کوئٹہ کے بہترین کچن اور ہوم اپلائنسز',
    collectionSubtitle:
      'اوپن پارسل کیش آن ڈیلیوری · پورے کوئٹہ میں صرف 350 روپے میں اسی دن ترسیل۔',
    openParcelTitle: 'کوئٹہ بھر میں بے فکر خریداری',
    openParcelSubtitle:
      'رائیڈر کے سامنے پارسل کھول کر تسلی کریں، پسند آئے تو رقم ادا کریں۔',
    emptyCatalog: 'کوئی پروڈکٹ نہیں ملی۔ تمام اپلائنسز دیکھنے کے لیے فلٹر صاف کریں۔',
    bagTitle: 'آپ کا آرڈر بیگ',
    bagEmpty: 'آپ کا بیگ خالی ہے۔ کیش آن ڈیلیوری پر آرڈر کے لیے کوئی پروڈکٹ منتخب کریں۔',
    subtotalLabel: 'سامان کی قیمت',
    deliveryLabel: 'کوئٹہ فکس ڈیلیوری',
    flatDeliveryHint: 'پورے کوئٹہ میں صرف 350 روپے میں سیم ڈے ڈیلیوری۔ ادائیگی سے پہلے پارسل چیک کریں۔',
    totalPayable: 'کیش آن ڈیلیوری کل رقم',
    proceedCheckout: 'کیش آن ڈیلیوری چیک آؤٹ',
    checkoutTitle: 'سیم ڈے کوئٹہ COD آرڈر فارم',
    customerName: 'مکمل نام',
    customerPhone: 'موبائل / واٹس ایپ نمبر',
    deliveryCity: 'شہر',
    deliveryZone: 'کوئٹہ علاقہ / زون',
    deliveryAddress: 'مکمل پتہ اور قریبی مشہور جگہ',
    deliveryNotes: 'ڈیلیوری وقت یا رائیڈر کے لیے ہدایت (اختیاری)',
    codPolicyBanner:
      'اوپن پارسل پالیسی: رائیڈر کے آنے پر پہلے پارسل کھول کر چیک کریں۔ پسند آئے تو پوری رقم ادا کریں، ورنہ صرف 350 روپے ڈیلیوری چارجز ادا کر کے واپس کر دیں۔',
    placeOrder: 'کیش آن ڈیلیوری آرڈر کنفرم کریں',
    signInToOrder: 'آرڈر کنفرم کرنے کے لیے کسٹمر گوگل سائن ان کریں',
    orderSuccessTitle: 'آپ کا آرڈر سیم ڈے ڈیلیوری کے لیے بک ہو گیا',
    orderSuccessBody:
      'کوئی ایڈوانس ادائیگی نہیں۔ رائیڈر پارسل لے کر آئے گا، پہلے کھول کر چیک کریں پھر ادائیگی کریں۔',
    trackTitle: 'میرے آرڈرز اور ڈیلیوری اسٹیٹس',
    trackSubtitle: 'کوئٹہ ہب سے گھر کی دہلیز تک اپنے پارسل کو لائیو ٹریک کریں۔',
    noOrdersYet: 'آپ نے ابھی تک کوئی آرڈر نہیں دیا۔',
    cancelOrder: 'آرڈر منسوخ کریں',
    footerAddress: 'الرحمان ٹیک اینڈ ہوم آرکیڈ، جناح روڈ، کوئٹہ، بلوچستان',
    footerHours: 'روزانہ سیم ڈے ڈیلیوری · صبح 10:00 تا رات 9:30',
  },
};
