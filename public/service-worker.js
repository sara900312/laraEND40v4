/* Enhanced Service Worker - إصدار محدث للإشعارات */

// استقبال الإشعار من السيرفر - محدث
self.addEventListener("push", (event) => {
  console.log("📨 تم استقبال إشعار push محدث:", event);

  if (!event.data) {
    console.warn("⚠️ لا توجد بيانات في الإشعار");
    return;
  }

  try {
    const data = event.data.json();
    console.log("📄 بيانات الإشعار المحدثة:", data);

    const title = data.title || "إشعار جديد من التطبيق";
    const options = {
      body: data.message || data.body || "",
      icon: data.icon || "/favicon.ico",
      badge: data.badge || "/favicon.ico",
      image: data.image || null,
      tag: data.tag || `notification-${data.type || 'general'}-${Date.now()}`,
      renotify: true,
      requireInteraction: data.requireInteraction || false,
      vibrate: data.vibrate || [200, 100, 200],
      silent: data.silent || false,
      actions: getNotificationActions(data.type),
      data: {
        ...data,
        url: data.url || "/",
        order_id: data.order_id || data.orderId || null,
        store_id: data.store_id || null,
        customer_phone: data.customer_phone || null,
        notification_type: data.type || 'general',
        timestamp: Date.now(),
        trackClick: true,
        trackClose: true
      }
    };

    console.log("🔔 عرض الإشعار المحدث:", title, options);

    event.waitUntil(
      self.registration.showNotification(title, options)
    );
  } catch (error) {
    console.error("❌ خطأ في معالجة بيانات الإشعار:", error);

    // عرض إشعار افتراضي في حالة الخطأ
    event.waitUntil(
      self.registration.showNotification("إشعار جديد", {
        body: "وصل إشعار جديد من التطبيق",
        icon: "/favicon.ico",
        tag: `error-notification-${Date.now()}`,
        data: { url: "/", timestamp: Date.now() }
      })
    );
  }
});

// دالة لتحديد أزرار ال��شعار حسب النوع
function getNotificationActions(type) {
  switch (type) {
    case 'order_update':
    case 'order_status_change':
      return [
        {
          action: 'view_order',
          title: '📦 عرض الطلب',
          icon: '/favicon.ico'
        },
        {
          action: 'close',
          title: '❌ إغلاق',
          icon: '/favicon.ico'
        }
      ];
    case 'store_response':
    case 'store_order_assignment':
      return [
        {
          action: 'view_store',
          title: '🏪 عرض المتجر',
          icon: '/favicon.ico'
        },
        {
          action: 'view_order',
          title: '📦 عرض الطلب',
          icon: '/favicon.ico'
        }
      ];
    case 'customer_action':
    case 'customer_order_update':
      return [
        {
          action: 'view_order',
          title: '📱 عرض الطلب',
          icon: '/favicon.ico'
        },
        {
          action: 'close',
          title: '❌ إغلاق',
          icon: '/favicon.ico'
        }
      ];
    case 'admin_notice':
    case 'admin_notification':
      return [
        {
          action: 'view_admin',
          title: '👑 لوحة الإدارة',
          icon: '/favicon.ico'
        },
        {
          action: 'close',
          title: '❌ إغلاق',
          icon: '/favicon.ico'
        }
      ];
    case 'system_alert':
      return [
        {
          action: 'view_system',
          title: '⚙️ النظام',
          icon: '/favicon.ico'
        },
        {
          action: 'close',
          title: '❌ إغلاق',
          icon: '/favicon.ico'
        }
      ];
    default:
      return [
        {
          action: 'view',
          title: '👁️ عرض',
          icon: '/favicon.ico'
        },
        {
          action: 'close',
          title: '❌ إغلاق',
          icon: '/favicon.ico'
        }
      ];
  }
}

// دالة تتبع تفاعلات الإشعارات
function trackNotificationInteraction(interaction, data) {
  try {
    const trackingData = {
      interaction: interaction, // 'click' or 'close'
      notification_type: data.notification_type,
      order_id: data.order_id,
      store_id: data.store_id,
      customer_phone: data.customer_phone,
      timestamp: Date.now(),
      user_agent: navigator.userAgent
    };

    // يمكن إرسال البيانات لخدمة التتبع هنا
    console.log("📊 تتبع تفاعل الإشعار:", trackingData);
    
    // مثال على إرسال البيانات (اختياري)
    // fetch('/api/notifications/track', {
    //   method: 'POST',
    //   body: JSON.stringify(trackingData),
    //   headers: { 'Content-Type': 'application/json' }
    // }).catch(console.error);
  } catch (error) {
    console.error("❌ خطأ في تتبع التفاعل:", error);
  }
}

// عند الضغط على الإشعار - محدث
self.addEventListener("notificationclick", (event) => {
  console.log("👆 تم الضغط على الإشعار المحدث:", event.notification);

  event.notification.close();

  const action = event.action;
  const data = event.notification.data || {};
  
  // تسجيل النقر لأغراض التتبع
  if (data.trackClick) {
    trackNotificationInteraction('click', data);
  }
  
  let urlToOpen = data.url || "/";
  
  // تحديد URL حسب نوع الإجراء والبيانات
  switch (action) {
    case 'view_order':
      if (data.order_id) {
        urlToOpen = `/orders/${data.order_id}`;
      } else {
        urlToOpen = '/orders';
      }
      break;
    case 'view_store':
      if (data.store_id) {
        urlToOpen = `/stores/${data.store_id}`;
      } else {
        urlToOpen = '/stores';
      }
      break;
    case 'view_customer':
      if (data.customer_phone) {
        urlToOpen = `/customers/${encodeURIComponent(data.customer_phone)}`;
      } else {
        urlToOpen = '/customers';
      }
      break;
    case 'view_admin':
      urlToOpen = '/admin';
      break;
    case 'view_system':
      urlToOpen = '/admin/system';
      break;
    case 'view':
      urlToOpen = data.url || '/';
      break;
    case 'close':
      // إغلاق الإشعار فقط
      console.log("❌ إغلاق الإشعار بناءً على طلب المستخدم");
      return;
    default:
      // النقر على الإشعار نفسه
      urlToOpen = data.url || '/';
      break;
  }

  console.log("🔗 فتح الرابط المحدث:", urlToOpen);

  // فتح/التركيز على النافذة
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // البحث عن نافذة مفتوحة بنفس الموقع
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && "focus" in client) {
          console.log("🔍 تم العثور على نافذة مفتوحة، التركيز عليها");
          return client.focus().then(() => {
            // إرسال رسالة للنافذة المفتوحة للانتقال للصفحة ��لمطلوبة
            return client.postMessage({
              type: 'NOTIFICATION_CLICK',
              action: action,
              url: urlToOpen,
              data: data,
              timestamp: Date.now()
            });
          });
        }
      }

      // فتح نافذة جديدة إذا لم توجد نافذة مفتوحة
      if (clients.openWindow) {
        console.log("🆕 فتح نافذة جديدة");
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

// معالجة إغلاق الإشعار - محدث
self.addEventListener("notificationclose", (event) => {
  console.log("❌ تم إغلاق الإشعار المحدث:", event.notification);
  
  const data = event.notification.data || {};
  
  // تسجيل الإغلاق لأغراض التتبع
  if (data.trackClose) {
    trackNotificationInteraction('close', data);
  }
});

// معالجة تثبيت Service Worker
self.addEventListener('install', (event) => {
  console.log('🔧 تثبيت Service Worker المحدث');
  // تخطي انتظار التفعيل
  self.skipWaiting();
});

// معالجة تفعيل Service Worker
self.addEventListener('activate', (event) => {
  console.log('✅ تفعيل Service Worker المحدث');
  // السيطرة على جميع العملاء فوراً
  event.waitUntil(clients.claim());
});

// معالجة الرسائل من التطبيق الرئيسي
self.addEventListener('message', (event) => {
  console.log('📬 رسالة مستلمة في Service Worker:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
