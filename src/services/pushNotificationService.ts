import { supabase } from '@/integrations/supabase/client';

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

// 📲 تفعيل الإشعارات (نسخة مبسطة بدون معاملات)
export async function enableNotifications(): Promise<boolean>;
export async function enableNotifications(userId?: string, userType?: 'admin' | 'store' | 'customer'): Promise<boolean>;
export async function enableNotifications(userId?: string, userType?: 'admin' | 'store' | 'customer'): Promise<boolean> {
  try {
    console.log("🔔 بدء عملية تفعيل الإشعارات...");

    // 1. التحقق من دعم Service Worker
    if (!("serviceWorker" in navigator)) {
      console.error("❌ المتصفح لا يدعم Service Worker");
      return false;
    }

    // 2. التحقق من دعم الإشعارات
    if (!("Notification" in window)) {
      console.error("❌ المتصفح لا يدعم الإشعارات");
      return false;
    }

    // 3. التحقق من دعم Push API
    if (!("PushManager" in window)) {
      console.error("❌ المتصفح لا يدعم Push API");
      return false;
    }

    // 4. طلب إذن من المستخدم
    console.log("📝 طلب إذن الإشعارات من المستخدم...");
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.error("❌ يجب السماح بالإشعارات");
      return false;
    }
    console.log("✅ تم منح إذن الإشعارات");

    // 5. تسجيل Service Worker
    console.log("🔧 تسجيل Service Worker...");
    const registration = await navigator.serviceWorker.register("/service-worker.js");
    console.log("✅ تم تسجيل Service Worker بنجاح");

    // انتظار تفعيل Service Worker
    await registration.ready;
    console.log("✅ Service Worker جاهز للاستخدام");

    // 6. الاشتراك في Push API
    console.log("📡 الاشتراك في Push API...");
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
    console.log("✅ تم إنشاء subscription بنجاح:", subscription);

    // 7. حفظ الاشتراك في قاعدة البيانات (اختياري)
    if (userId && userType) {
      console.log("💾 حفظ الاشتراك في قاعدة البيانات...");
      const { error } = await supabase.from("notification_subscriptions").upsert(
        {
          user_id: userId,
          user_type: userType,
          subscription: subscription.toJSON(),
          active: true,
        },
        {
          onConflict: 'user_id'
        }
      );

      if (error) {
        console.error("❌ خطأ أثناء حفظ الاشتراك:", error.message);
        console.warn("⚠️ سيتم المتابعة بدون حفظ في قاعدة البيانات");
      } else {
        console.log("✅ تم حفظ الاشتراك في قاعدة البيانات للمستخدم:", userId);
      }
    } else {
      console.log("ℹ️ لم يتم تحديد معرف المستخدم، تم تخطي حفظ قاعدة البيانات");
    }

    console.log("✅ تم تفعيل الإشعارات بنجاح");
    return true;

  } catch (error) {
    console.error("❌ خطأ في تفعيل الإشعارات:", error);
    return false;
  }
}

// إلغاء تفعيل الإشعارات
export async function disableNotifications(userId: string): Promise<boolean> {
  try {
    console.log("🔕 بدء عملية إلغاء تفعيل الإشعارات...");

    // 1. إلغاء الاشتراك من Push API
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        if (registration.pushManager) {
          const subscription = await registration.pushManager.getSubscription();
          if (subscription) {
            await subscription.unsubscribe();
            console.log("✅ تم إلغاء اشتراك Push API");
          }
        }
      }
    }

    // 2. إلغاء تفعيل الاشتراك في قاعدة البيانات
    console.log("💾 تحديث قاعدة البيانات...");
    const { error } = await supabase
      .from("notification_subscriptions")
      .update({ active: false })
      .eq("user_id", userId);

    if (error) {
      console.error("❌ خطأ في إلغاء تفعيل الإشعارات:", error.message);
      return false;
    }

    console.log("✅ تم إلغاء تفعيل الإشعارات بنجاح");
    return true;
  } catch (error) {
    console.error("❌ خطأ في إلغاء تفعيل الإشعارات:", error);
    return false;
  }
}

// التحقق من حالة الإشعارات
export function getNotificationPermission(): NotificationPermission {
  if (!("Notification" in window)) {
    return "denied";
  }
  return Notification.permission;
}

// التحقق من دعم Service Worker
export function isServiceWorkerSupported(): boolean {
  return "serviceWorker" in navigator;
}

// التحقق من دعم Push API
export function isPushSupported(): boolean {
  return "PushManager" in window;
}

// التحقق من حالة الاشتراك الحالي
export async function getSubscriptionStatus(userId: string): Promise<{
  isSubscribed: boolean;
  subscription: PushSubscription | null;
  dbRecord: any | null;
}> {
  try {
    // التحقق من الاشتراك في المتصفح
    let browserSubscription: PushSubscription | null = null;
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        if (registration.pushManager) {
          browserSubscription = await registration.pushManager.getSubscription();
          if (browserSubscription) break;
        }
      }
    }

    // التحقق من السجل في قاعدة البيانات
    const { data: dbRecord, error } = await supabase
      .from("notification_subscriptions")
      .select("*")
      .eq("user_id", userId)
      .eq("active", true)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error("خطأ في جلب حالة الاشتراك:", error);
    }

    return {
      isSubscribed: !!(browserSubscription && dbRecord),
      subscription: browserSubscription,
      dbRecord: dbRecord || null
    };
  } catch (error) {
    console.error("خطأ في فحص حالة الاشتراك:", error);
    return {
      isSubscribed: false,
      subscription: null,
      dbRecord: null
    };
  }
}

// اختبار الإشعار
export async function testNotification(title: string = "اختبار الإشعار", body: string = "هذا إشعار تجريبي"): Promise<boolean> {
  try {
    if (getNotificationPermission() === 'granted') {
      new Notification(title, {
        body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: `test-notification-${Date.now()}`,
        requireInteraction: false
      });
      console.log("📨 تم إرسال الإشعار التجريبي:", title);
      return true;
    } else {
      console.warn("⚠️ لا يمكن إرسال الإشعار - الإذن غير ممنوح");
      return false;
    }
  } catch (error) {
    console.error("❌ خطأ في إرسال الإشع��ر التجريبي:", error);
    return false;
  }
}
