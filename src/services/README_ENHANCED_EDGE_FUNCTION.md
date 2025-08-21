# Enhanced Get Order Service 🚀

## كود الفرونت للتعامل مع الـ Edge Function الجديد بدون مشاكل CORS أو Authorization

هذه الخدمة المحسنة تحل جميع مشاكل CORS والترخيص في التعامل مع Edge Functions الخاصة بـ Supabase.

---

## 🎯 الميزات الجديدة

✅ **بدون مشاكل CORS** - يعمل مع جميع المتصفحات  
✅ **بدون مشاكل Authorization** - يستخدم المفتاح العمومي  
✅ **دعم كامل للـ GET و POST** - لجميع العمليات  
✅ **معالجة ذكية للأخطاء** - مع إعادة المحاولة التلقائية  
✅ **دعم ��لمدير والمتجر والعميل** - جميع أنواع المستخدمين  
✅ **استجابة سريعة** - مع قياس زمن الاستجابة  

---

## 📦 التثبيت والاستيراد

```typescript
// استيراد الخدمة كاملة
import EdgeFunctionService from '@/services/enhancedGetOrderService';

// أو استيراد دوال محددة
import {
  fetchOrder,
  respondOrder,
  getOrderWithErrorHandling,
  customerRejectOrder
} from '@/services/enhancedGetOrderService';
```

---

## 🔧 الاستخدام السريع

### 1️⃣ جلب تفاصيل الطلب

```typescript
// جلب الطلب كمتجر
const order = await fetchOrder('ORDER_ID_HERE', false, 'YOUR_STORE_ID');
console.log('Order details:', order);

// جلب الطلب كمدير
const adminOrder = await fetchOrder('ORDER_ID_HERE', true);
console.log('Admin order:', adminOrder);
```

### 2️⃣ رد المتجر على الطلب

```typescript
// تأكيد التوفر
const result = await respondOrder('ORDER_ID_HERE', 'available', 'YOUR_STORE_ID');
if (result.success) {
  console.log('✅ Store confirmed availability');
} else {
  console.error('❌ Error:', result.error);
}

// تأكيد عدم التوفر
const unavailableResult = await respondOrder('ORDER_ID_HERE', 'unavailable', 'YOUR_STORE_ID');
```

### 3️⃣ رفض العميل للطلب

```typescript
// رفض الطلب من العميل
const rejection = await customerRejectOrder(
  'ORDER_ID_HERE', 
  'CUSTOMER_PHONE', 
  'سبب الرفض'
);

if (rejection.success) {
  console.log('✅ Customer rejected successfully');
}
```

---

## 🛠️ الدوال المتقدمة

### 4️⃣ جلب آمن مع إعادة المحاولة

```typescript
// جلب مع إعادة المحاولة عند الفشل
const { order, error } = await getOrderWithErrorHandling('ORDER_ID_HERE', {
  storeId: 'YOUR_STORE_ID',
  adminMode: false,
  retryCount: 3 // عدد المحاولات
});

if (order) {
  console.log('Order fetched successfully:', order);
} else {
  console.error('Failed to fetch order:', error);
}
```

### 5️⃣ رد المتجر مع تفاصيل الأصناف

```typescript
// رد المتجر مع تفاصيل كل صنف
const storeResponse = await respondOrderWithItems(
  'ORDER_ID_HERE',
  'available', // أو 'partial'
  'YOUR_STORE_ID',
  [
    {
      product_id: 1,
      available_quantity: 5,
      price: 25.50,
      notes: 'متوفر بكميات محدودة'
    },
    {
      product_id: 2,
      available_quantity: 0, // غير متوفر
      notes: 'نفد المخزون'
    }
  ],
  {
    notes: 'ملاحظات إضافية من المتجر',
    estimated_delivery_time: '30 دقيقة'
  }
);
```

### 6️⃣ جلب طلبات المتجر

```typescript
// جلب جميع طلبات متجر معين
const storeOrders = await getStoreOrders('YOUR_STORE_ID');
console.log(`Store has ${storeOrders.length} orders`);

storeOrders.forEach(order => {
  console.log(`Order ${order.order_code}: ${order.order_status}`);
});
```

### 7️⃣ جلب جميع الطلبات للمدير

```typescript
// جلب جميع الطلبات للمدير
const adminOrders = await getAdminOrders();
console.log(`Total orders: ${adminOrders.length}`);
```

### 8️⃣ اختبار الاتصال

```typescript
// اختبار الاتصال بالـ Edge Function
const connectionTest = await testEdgeFunctionConnection();

if (connectionTest.success) {
  console.log(`✅ Connected in ${connectionTest.latency}ms`);
} else {
  console.error(`❌ Connection failed: ${connectionTest.message}`);
}
```

---

## 🎨 مثال شامل في React Component

```typescript
import React, { useState, useEffect } from 'react';
import { fetchOrder, respondOrder } from '@/services/enhancedGetOrderService';

export default function StoreOrderComponent({ orderId, storeId }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);

  // جلب تفاصيل الطلب عند تحميل المكون
  useEffect(() => {
    const loadOrder = async () => {
      setLoading(true);
      try {
        const orderData = await fetchOrder(orderId, false, storeId);
        setOrder(orderData);
      } catch (error) {
        console.error('Error loading order:', error);
      } finally {
        setLoading(false);
      }
    };

    if (orderId && storeId) {
      loadOrder();
    }
  }, [orderId, storeId]);

  // معالج تأكيد التوفر
  const handleConfirmAvailable = async () => {
    setLoading(true);
    try {
      const result = await respondOrder(orderId, 'available', storeId);
      if (result.success) {
        alert('تم تأكيد التوفر بنجاح!');
        // إعادة تحميل بيانات الطلب
        const updatedOrder = await fetchOrder(orderId, false, storeId);
        setOrder(updatedOrder);
      } else {
        alert('فشل في تأكيد التوفر: ' + result.error);
      }
    } catch (error) {
      alert('خطأ: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>جاري التحميل...</div>;
  if (!order) return <div>لم يتم العثور على الطلب</div>;

  return (
    <div className="order-details">
      <h2>طلب رقم: {order.order_code}</h2>
      <p>العميل: {order.customer_name}</p>
      <p>الهاتف: {order.customer_phone}</p>
      <p>الحالة: {order.order_status}</p>
      <p>المبلغ: {order.total_amount} ريال</p>
      
      {order.order_status === 'pending' && (
        <div className="actions">
          <button onClick={handleConfirmAvailable} disabled={loading}>
            {loading ? 'جاري التأكيد...' : 'تأكيد التوفر'}
          </button>
        </div>
      )}
    </div>
  );
}
```

---

## 🔒 الأمان والترخيص

### المفاتيح المستخدمة
```typescript
// المفتاح العمومي (آمن للاستخدام في الفرونت)
const publicKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Headers الأمان
const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${publicKey}`,
  'x-store-id': 'YOUR_STORE_ID', // للمتاجر
  'x-customer-phone': 'PHONE_NUMBER', // للعملاء
  'x-admin-mode': 'true' // للمدير
};
```

### قواعد الأمان
- ✅ **المفتاح العمومي آمن** - يمكن استخدامه في الفرونت
- ✅ **التحقق من الهوية** - يتم في الـ Edge Function
- ✅ **فلترة البيانات** - حسب نوع المستخدم
- ✅ **حماية من CORS** - مدمجة في الخدمة

---

## 🌟 نصائح للاستخدام الأمثل

### 1. معالجة الأخطاء
```typescript
try {
  const order = await fetchOrder(orderId, false, storeId);
  // معالجة النجاح
} catch (error) {
  // معالجة الخطأ
  console.error('Error:', error.message);
  // عرض رسالة للمستخدم
}
```

### 2. استخدام Loading States
```typescript
const [loading, setLoading] = useState(false);

const handleAction = async () => {
  setLoading(true);
  try {
    await someAsyncOperation();
  } finally {
    setLoading(false);
  }
};
```

### 3. إعادة المحاولة التلقائية
```typescript
// استخدم getOrderWithErrorHandling للحصول على إعادة المحاولة التلقائية
const { order, error } = await getOrderWithErrorHandling(orderId, {
  retryCount: 3 // عدد المحاولات
});
```

### 4. قياس الأداء
```typescript
const startTime = Date.now();
const order = await fetchOrder(orderId);
const duration = Date.now() - startTime;
console.log(`Order fetched in ${duration}ms`);
```

---

## 🐛 حل المشاكل الشائعة

### مشكلة CORS
❌ **المشكلة**: `Access to fetch at '...' from origin '...' has been blocked by CORS policy`  
✅ **الحل**: تأكد من استخدام الخدمة الجديدة مع الـ headers الصحيحة

### مشكلة Authorization  
❌ **المشكلة**: `Authorization header required`  
✅ **الحل**: تأكد من وجود `VITE_SUPABASE_ANON_KEY` في متغيرات البيئة

### مشكلة Store ID
❌ **المشكلة**: `Store not authorized for this order`  
✅ **الحل**: تأكد من إرسال `x-store-id` الصحيح في الـ headers

### مشكلة Network
❌ **المشكلة**: `Failed to fetch`  
✅ **الحل**: استخدم `testEdgeFunctionConnection()` للتحقق من الاتصال

---

## 📞 الدعم والمساعدة

إذا واجهت أي مشاكل:

1. **تحقق من الشبكة**: استخدم `testEdgeFunctionConnection()`
2. **تحقق من البيانات**: تأكد من صحة `orderId` و `storeId`
3. **راجع الـ Console**: ابحث عن رسائل الأخطاء في developer tools
4. **جرب الصفحة التجريبية**: `/enhanced-edge-function-example`

---

## 🚀 النسخة الم��اشرة

يمكنك تجربة جميع الميزات مباشرة في:
```
/enhanced-edge-function-example
```

هذه الصفحة تحتوي على جميع الأمثلة والاختبارات التفاعلية.

---

**✨ الآن يمكنك التعامل مع Edge Functions بدون أي مشاكل تقنية!**
