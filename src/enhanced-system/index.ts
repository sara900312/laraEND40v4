/**
 * النظام المحدث للإشعارات والطلبات
 * Enhanced Notification and Order System
 * 
 * هذا الملف يجمع جميع الميزات الجديدة في مكان واحد لسهولة الاستخدام
 */

// خدمات الإشعارات
export { default as NotificationSubscriptionService } from '@/services/notificationSubscriptionService';
export { default as realtimeService, EnhancedRealtimeService } from '@/services/enhancedRealtimeService';

// خدمات الطلبات المحدثة
export {
  getOrderDetails,
  getStoreOrders,
  getCustomerOrders,
  getAdminOrders,
  submitStoreResponse,
  submitCustomerRejection,
  type OrderDetails,
  type StoreResponse,
  type OrderItem,
  type OrderResponse,
  type StoreResponseRequest
} from '@/services/getOrderService';

// Hooks
export { useEnhancedRealtime } from '@/hooks/useEnhancedRealtime';

// مكونات UI محدثة
export { EnhancedOrderDetails } from '@/components/orders/EnhancedOrderDetails';

// صفحات محدثة
export { EnhancedOrderPage } from '@/pages/EnhancedOrderPage';
export { EnhancedStoreDashboard } from '@/pages/EnhancedStoreDashboard';
export { EnhancedSystemTest } from '@/pages/EnhancedSystemTest';

// أنواع البيانات للإشعارات المباشرة
export type {
  RealtimeOrderUpdate,
  RealtimeNotificationUpdate
} from '@/services/enhancedRealtimeService';

export type {
  PushSubscriptionData,
  NotificationSubscription
} from '@/services/notificationSubscriptionService';

/**
 * دالة مساعدة لتشغيل النظام الجديد
 * Helper function to initialize the enhanced system
 */
export const initializeEnhancedSystem = async (options: {
  userType: 'admin' | 'store' | 'customer';
  userId?: string;
  storeId?: string;
  customerPhone?: string;
  enableNotifications?: boolean;
}) => {
  const { userType, userId, storeId, customerPhone, enableNotifications = true } = options;
  
  console.log('🚀 تشغيل النظام المحدث...', options);
  
  const results = {
    realtimeConnected: false,
    notificationsEnabled: false,
    pushSubscriptionActive: false,
    errors: [] as string[]
  };

  try {
    // تفعيل الإشعارات إذا كان مطلوباً
    if (enableNotifications) {
      try {
        const permissionGranted = await NotificationSubscriptionService.requestNotificationPermission();
        
        if (permissionGranted) {
          results.notificationsEnabled = true;
          
          // تسجيل Service Worker
          await NotificationSubscriptionService.registerServiceWorker();
          
          // الحصول على Push Subscription
          const pushSubscription = await NotificationSubscriptionService.getPushSubscription();
          
          if (pushSubscription) {
            // تسجيل الاشتراك حسب نوع المستخدم
            let subscriptionSuccess = false;
            
            switch (userType) {
              case 'admin':
                if (userId) {
                  subscriptionSuccess = await NotificationSubscriptionService.subscribeAdmin(userId, pushSubscription);
                }
                break;
              case 'store':
                if (storeId) {
                  subscriptionSuccess = await NotificationSubscriptionService.subscribeStore(storeId, pushSubscription);
                }
                break;
              case 'customer':
                if (customerPhone) {
                  subscriptionSuccess = await NotificationSubscriptionService.subscribeCustomer(customerPhone, pushSubscription);
                }
                break;
            }
            
            if (subscriptionSuccess) {
              results.pushSubscriptionActive = true;
            } else {
              results.errors.push('فشل في تسجيل اشتراك الإشعارات');
            }
          } else {
            results.errors.push('فشل في إنشاء Push Subscription');
          }
        } else {
          results.errors.push('لم يتم منح أذونات الإشعارات');
        }
      } catch (error: any) {
        results.errors.push(`خطأ في تفعيل الإشعارات: ${error.message}`);
      }
    }

    // تشغيل الاتصال المباشر
    try {
      const connected = await realtimeService.connect({
        userType,
        userId,
        storeId,
        customerPhone,
        onOrderUpdate: (update) => {
          console.log('📦 تحديث طلب:', update);
        },
        onNotification: (notification) => {
          console.log('🔔 إشعار جديد:', notification);
        },
        onError: (error) => {
          console.error('❌ خطأ في الاتصال المباشر:', error);
        }
      });
      
      results.realtimeConnected = connected;
      
      if (!connected) {
        results.errors.push('فشل في تشغيل الاتصال المباشر');
      }
    } catch (error: any) {
      results.errors.push(`خطأ في الاتصال المباشر: ${error.message}`);
    }

    console.log('✅ تم تشغيل النظام المحدث:', results);
    return results;
    
  } catch (error: any) {
    console.error('❌ فشل في تشغيل النظام المحدث:', error);
    results.errors.push(`خطأ عام: ${error.message}`);
    return results;
  }
};

/**
 * دالة لإيقاف النظام
 * Function to shutdown the system
 */
export const shutdownEnhancedSystem = () => {
  console.log('🛑 إيقاف النظام المحدث...');
  
  try {
    // قطع الاتصال المباشر
    realtimeService.disconnect();
    
    console.log('✅ تم إيقاف النظام بنجاح');
  } catch (error) {
    console.error('❌ خطأ في إيقاف النظام:', error);
  }
};

/**
 * معلومات النظام
 * System information
 */
export const ENHANCED_SYSTEM_INFO = {
  version: '1.0.0',
  features: [
    'notification_subscriptions - إدارة اشتراكات الإشعارات',
    'enhanced_edge_functions - Edge Functions محدثة مع Headers',
    'realtime_notifications - إشعارات مباشرة متقدمة',
    'push_notifications - إشعارات المتصفح مع Service Worker',
    'enhanced_ui_components - مكونات UI محدثة',
    'comprehensive_testing - نظام اختبار شامل'
  ],
  compatibility: {
    browsers: ['Chrome 90+', 'Firefox 88+', 'Safari 14+', 'Edge 90+'],
    platforms: ['Web', 'PWA'],
    notifications: ['Push API', 'Service Workers', 'Supabase Realtime']
  },
  documentation: {
    'النظام الأساسي': 'يدعم الإشعارات المباشرة والـ Push Notifications',
    'قاعدة البيانات': 'جدول notification_subscriptions للاشتراكات',
    'Edge Functions': 'دعم Headers جديدة (x-store-id, adminMode)',
    'الواجهات': 'مكونات UI محدثة مع إدارة الحالة المتقدمة',
    'الاختبار': 'نظام اختبار شامل لجميع الميزات'
  }
};

export default {
  initialize: initializeEnhancedSystem,
  shutdown: shutdownEnhancedSystem,
  info: ENHANCED_SYSTEM_INFO
};
