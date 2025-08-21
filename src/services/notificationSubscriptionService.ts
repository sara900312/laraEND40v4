import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type NotificationSubscription = Tables<'notification_subscriptions'>;

export interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

/**
 * خدمة إدارة اشتراكات الإشعارات
 * Notification Subscriptions Management Service
 */
export class NotificationSubscriptionService {
  
  /**
   * اشتراك متجر في الإشعارات
   * Subscribe a store to notifications
   */
  static async subscribeStore(
    storeId: string, 
    pushSubscription?: PushSubscriptionData
  ): Promise<boolean> {
    try {
      const subscriptionData = {
        user_type: 'store' as const,
        store_id: storeId,
        subscription_data: pushSubscription || null,
        push_endpoint: pushSubscription?.endpoint || null,
        push_keys: pushSubscription?.keys || null,
        is_active: true
      };

      const { error } = await supabase
        .from('notification_subscriptions')
        .upsert(subscriptionData, {
          onConflict: 'store_id,user_type'
        });

      if (error) {
        console.error('خطأ في اشتراك المتجر:', error);
        return false;
      }

      console.log('✅ تم اشتراك المتجر في الإشعارات:', storeId);
      return true;
    } catch (error) {
      console.error('خطأ في خدمة اشتراك المتجر:', error);
      return false;
    }
  }

  /**
   * اشتراك عميل في الإشعارات
   * Subscribe a customer to notifications
   */
  static async subscribeCustomer(
    customerPhone: string, 
    pushSubscription?: PushSubscriptionData
  ): Promise<boolean> {
    try {
      const subscriptionData = {
        user_type: 'customer' as const,
        customer_phone: customerPhone,
        subscription_data: pushSubscription || null,
        push_endpoint: pushSubscription?.endpoint || null,
        push_keys: pushSubscription?.keys || null,
        is_active: true
      };

      const { error } = await supabase
        .from('notification_subscriptions')
        .upsert(subscriptionData, {
          onConflict: 'customer_phone,user_type'
        });

      if (error) {
        console.error('خطأ في اشتراك العميل:', error);
        return false;
      }

      console.log('✅ تم اشتراك العميل في الإشعارات:', customerPhone);
      return true;
    } catch (error) {
      console.error('خطأ في خدمة اشتراك العميل:', error);
      return false;
    }
  }

  /**
   * اشتراك المدير في الإشعارات
   * Subscribe admin to notifications
   */
  static async subscribeAdmin(
    adminId: string, 
    pushSubscription?: PushSubscriptionData
  ): Promise<boolean> {
    try {
      const subscriptionData = {
        user_type: 'admin' as const,
        user_id: adminId,
        subscription_data: pushSubscription || null,
        push_endpoint: pushSubscription?.endpoint || null,
        push_keys: pushSubscription?.keys || null,
        is_active: true
      };

      const { error } = await supabase
        .from('notification_subscriptions')
        .upsert(subscriptionData, {
          onConflict: 'user_id,user_type'
        });

      if (error) {
        console.error('خطأ في اشتراك المدير:', error);
        return false;
      }

      console.log('✅ تم اشتراك المدير في الإشعارات:', adminId);
      return true;
    } catch (error) {
      console.error('خطأ في خدمة اشتراك المدير:', error);
      return false;
    }
  }

  /**
   * إلغاء اشتراك في الإشعارات
   * Unsubscribe from notifications
   */
  static async unsubscribe(subscriptionId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notification_subscriptions')
        .update({ is_active: false })
        .eq('id', subscriptionId);

      if (error) {
        console.error('خطأ في إلغاء الاشتراك:', error);
        return false;
      }

      console.log('✅ تم إلغاء الاشتراك:', subscriptionId);
      return true;
    } catch (error) {
      console.error('خطأ في خدمة إلغاء الاشتراك:', error);
      return false;
    }
  }

  /**
   * جلب جميع الاشتراكات النشطة
   * Get all active subscriptions
   */
  static async getActiveSubscriptions(): Promise<NotificationSubscription[]> {
    try {
      const { data, error } = await supabase
        .from('notification_subscriptions')
        .select('*')
        .eq('is_active', true);

      if (error) {
        console.error('خطأ في جلب الاشتراكات:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('خطأ في خدمة جلب الاشتراكات:', error);
      return [];
    }
  }

  /**
   * جلب اشتراكات متجر معين
   * Get subscriptions for a specific store
   */
  static async getStoreSubscriptions(storeId: string): Promise<NotificationSubscription[]> {
    try {
      const { data, error } = await supabase
        .from('notification_subscriptions')
        .select('*')
        .eq('store_id', storeId)
        .eq('is_active', true);

      if (error) {
        console.error('خطأ في جلب اشتراكات المتجر:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('خطأ في خدمة جلب اشتراكات المتجر:', error);
      return [];
    }
  }

  /**
   * جلب اشتراكات عميل معين
   * Get subscriptions for a specific customer
   */
  static async getCustomerSubscriptions(customerPhone: string): Promise<NotificationSubscription[]> {
    try {
      const { data, error } = await supabase
        .from('notification_subscriptions')
        .select('*')
        .eq('customer_phone', customerPhone)
        .eq('is_active', true);

      if (error) {
        console.error('خطأ في جلب اشتراكات العميل:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('خطأ في خدمة جلب اشتراكات العميل:', error);
      return [];
    }
  }

  /**
   * طلب أذونات الإشعارات من المتصفح
   * Request notification permissions from browser
   */
  static async requestNotificationPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.warn('This browser does not support notifications');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }

    return false;
  }

  /**
   * تسجيل Service Worker للإشعارات
   * Register service worker for notifications
   */
  static async registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
    if (!('serviceWorker' in navigator)) {
      console.warn('Service workers are not supported');
      return null;
    }

    try {
      const registration = await navigator.serviceWorker.register('/service-worker.js');
      console.log('✅ Service Worker registered:', registration);
      return registration;
    } catch (error) {
      console.error('خطأ في تسجيل Service Worker:', error);
      return null;
    }
  }

  /**
   * الحصول على اشتراك Push
   * Get push subscription
   */
  static async getPushSubscription(): Promise<PushSubscriptionData | null> {
    const registration = await this.registerServiceWorker();
    if (!registration) return null;

    try {
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(
          process.env.VITE_VAPID_PUBLIC_KEY || ''
        )
      });

      return {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: btoa(String.fromCharCode(...new Uint8Array(subscription.getKey('p256dh')!))),
          auth: btoa(String.fromCharCode(...new Uint8Array(subscription.getKey('auth')!)))
        }
      };
    } catch (error) {
      console.error('خطأ في الحصول على Push Subscription:', error);
      return null;
    }
  }

  /**
   * تحوي�� VAPID key إلى Uint8Array
   */
  private static urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }
}

export default NotificationSubscriptionService;
