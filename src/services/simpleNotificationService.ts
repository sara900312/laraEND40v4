/**
 * Simple Notification Service
 * خدمة إشعارات مبسطة للاختبار بدون قاعدة بيانات
 */

// 📌 مفتاح VAPID العام (من الـ Edge Function Secrets)
const VAPID_PUBLIC_KEY = "BAARJ2YdtoAD7pERCXC-Ej-LIarluaQMju-zhTbNQiyKRz_jpxUm5CXL4OlOdgw9am7FX1kstcYayuyQYq2YTA0";

// تحويل المفتاح من base64 إلى Uint8Array
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * إعداد الإشعارات البسيط (بدون قاعدة بيانات)
 * Simple notification setup without database
 */
export async function setupSimpleNotifications(): Promise<boolean> {
  try {
    console.log("🔔 بدء عملية إعداد الإشعارات البسيطة...");

    // 1. التحقق من دعم المتصفح
    if (!("serviceWorker" in navigator)) {
      console.error("❌ المتصفح لا يدعم Service Worker");
      return false;
    }

    if (!("Notification" in window)) {
      console.error("❌ المتصفح لا يدعم الإشعارات");
      return false;
    }

    if (!("PushManager" in window)) {
      console.error("❌ المتصفح لا يدعم Push API");
      return false;
    }

    // 2. طلب إذن من المستخدم
    console.log("📝 طلب إذن الإشعارات من المستخدم...");
    let permission = Notification.permission;
    
    if (permission === 'default') {
      permission = await Notification.requestPermission();
    }
    
    if (permission !== "granted") {
      console.error("❌ يجب السماح بالإشعارات لاستخدام هذه الميزة");
      return false;
    }
    
    console.log("✅ تم منح إذن الإشعارات");

    // 3. تسجيل Service Worker
    console.log("🔧 تسجيل Service Worker...");
    const registration = await navigator.serviceWorker.register("/service-worker.js");
    console.log("✅ تم تسجيل Service Worker بنجاح");

    // انتظار تفعيل Service Worker
    await registration.ready;
    console.log("✅ Service Worker جاهز للاستخدام");

    // 4. الاشتراك في Push API (اختياري للتجريب)
    try {
      console.log("📡 محاولة الاشتراك في Push API...");
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
      console.log("✅ تم إنشاء subscription بنجاح:", subscription);
    } catch (pushError) {
      console.warn("⚠️ فشل في إنشاء Push subscription، لكن الإشعارات المحلية ستعمل:", pushError);
    }

    console.log("✅ تم إعداد الإشعارات البسيطة بنجاح");
    return true;

  } catch (error) {
    console.error("❌ خطأ في إعداد الإشعارات:", error);
    return false;
  }
}

/**
 * إرسال إشعار محلي فوري
 * Send immediate local notification
 */
export async function sendLocalNotification(
  title: string = "إشعار تجريبي", 
  body: string = "هذا إشعار تجريبي من النظام",
  options?: NotificationOptions
): Promise<boolean> {
  try {
    if (!("Notification" in window)) {
      console.error("❌ المتصفح لا يدعم الإشعارات");
      return false;
    }

    if (Notification.permission !== 'granted') {
      console.error("❌ إذن الإشعارات غير ممنوح");
      return false;
    }

    const notification = new Notification(title, {
      body,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: `local-notification-${Date.now()}`,
      requireInteraction: false,
      ...options
    });

    console.log("📨 تم إرسال الإشعار المحلي:", title);

    // إغلاق الإشعار تلقائياً بعد 5 ثوانٍ
    setTimeout(() => {
      notification.close();
    }, 5000);

    return true;
  } catch (error) {
    console.error("❌ خطأ في إرسال الإشعار المحلي:", error);
    return false;
  }
}

/**
 * إرسال إشعار مؤجل
 * Send delayed notification
 */
export async function sendDelayedNotification(
  title: string,
  body: string,
  delayMs: number,
  options?: NotificationOptions
): Promise<boolean> {
  try {
    console.log(`⏱️ جدولة إشعار خلال ${delayMs}ms`);
    
    setTimeout(async () => {
      await sendLocalNotification(title, body, options);
    }, delayMs);

    return true;
  } catch (error) {
    console.error("❌ خطأ في جدولة الإشعار:", error);
    return false;
  }
}

/**
 * فحص حالة النظام
 * Check system status
 */
export function getSystemStatus() {
  return {
    serviceWorkerSupported: 'serviceWorker' in navigator,
    notificationSupported: 'Notification' in window,
    pushSupported: 'PushManager' in window,
    permission: 'Notification' in window ? Notification.permission : 'not_supported',
    isReady: (
      'serviceWorker' in navigator && 
      'Notification' in window && 
      Notification.permission === 'granted'
    )
  };
}

/**
 * فحص حالة Service Worker
 * Check Service Worker status
 */
export async function getServiceWorkerStatus() {
  try {
    if (!('serviceWorker' in navigator)) {
      return {
        supported: false,
        registered: false,
        active: false
      };
    }

    const registration = await navigator.serviceWorker.getRegistration();
    return {
      supported: true,
      registered: !!registration,
      active: !!(registration && registration.active),
      scope: registration?.scope
    };
  } catch (error) {
    console.error("خطأ في فحص Service Worker:", error);
    return {
      supported: true,
      registered: false,
      active: false,
      error: error.message
    };
  }
}

/**
 * اختبار شامل للنظام
 * Comprehensive system test
 */
export async function testNotificationSystem() {
  const systemStatus = getSystemStatus();
  const swStatus = await getServiceWorkerStatus();
  
  console.log("🔍 System Status:", systemStatus);
  console.log("🔧 Service Worker Status:", swStatus);
  
  const results = {
    systemCheck: systemStatus,
    serviceWorkerCheck: swStatus,
    overallStatus: systemStatus.isReady && swStatus.active ? 'ready' : 'not_ready'
  };

  return results;
}

/**
 * إعادة تعيين النظام
 * Reset system
 */
export async function resetNotificationSystem() {
  try {
    console.log("🔄 إعادة تعيين نظام الإشعارات...");

    // إلغاء تسجيل Service Workers
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        await registration.unregister();
        console.log("🗑️ تم إلغاء تسجيل Service Worker");
      }
    }

    console.log("✅ تم إعادة تعيين النظام بنجاح");
    return true;
  } catch (error) {
    console.error("❌ خطأ في إعادة التعيين:", error);
    return false;
  }
}

// دوال مساعدة لسهولة الاستخدام
export {
  setupSimpleNotifications as enableNotifications,
  sendLocalNotification as testNotification
};

export default {
  setup: setupSimpleNotifications,
  sendLocal: sendLocalNotification,
  sendDelayed: sendDelayedNotification,
  getStatus: getSystemStatus,
  getServiceWorkerStatus,
  test: testNotificationSystem,
  reset: resetNotificationSystem
};
