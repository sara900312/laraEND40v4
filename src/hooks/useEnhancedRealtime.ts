import { useEffect, useState, useCallback, useRef } from 'react';
import { 
  realtimeService, 
  type RealtimeOrderUpdate, 
  type RealtimeNotificationUpdate 
} from '@/services/enhancedRealtimeService';
import { toast } from 'sonner';

interface UseEnhancedRealtimeOptions {
  userType: 'admin' | 'store' | 'customer';
  userId?: string;
  storeId?: string;
  customerPhone?: string;
  autoConnect?: boolean;
  showToastNotifications?: boolean;
  onOrderUpdate?: (update: RealtimeOrderUpdate) => void;
  onNotification?: (notification: RealtimeNotificationUpdate) => void;
}

interface RealtimeState {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  lastUpdate: RealtimeOrderUpdate | null;
  lastNotification: RealtimeNotificationUpdate | null;
  connectionInfo: {
    channelsCount: number;
    channels: string[];
  };
}

/**
 * Hook للإشعارات المباشرة المحدثة
 * Enhanced Realtime Hook
 */
export const useEnhancedRealtime = (options: UseEnhancedRealtimeOptions) => {
  const [state, setState] = useState<RealtimeState>({
    isConnected: false,
    isConnecting: false,
    error: null,
    lastUpdate: null,
    lastNotification: null,
    connectionInfo: {
      channelsCount: 0,
      channels: []
    }
  });

  const optionsRef = useRef(options);
  optionsRef.current = options;

  // معالج تحديثات الطلبات
  const handleOrderUpdate = useCallback((update: RealtimeOrderUpdate) => {
    console.log('🔄 Order update received:', update);
    
    setState(prev => ({ ...prev, lastUpdate: update }));
    
    // إشعار toast إذا كان مفعل
    if (optionsRef.current.showToastNotifications) {
      const message = getOrderUpdateMessage(update);
      toast.success(message, {
        description: `الطلب: ${update.order_id}`,
        duration: 5000
      });
    }
    
    // استدعاء callback إذا موجود
    if (optionsRef.current.onOrderUpdate) {
      optionsRef.current.onOrderUpdate(update);
    }
  }, []);

  // معالج الإشعارات
  const handleNotification = useCallback((notification: RealtimeNotificationUpdate) => {
    console.log('🔔 Notification received:', notification);
    
    setState(prev => ({ ...prev, lastNotification: notification }));
    
    // إشعار toast إذا كان مفعل
    if (optionsRef.current.showToastNotifications) {
      const toastType = getNotificationToastType(notification.type);
      toast[toastType](notification.title, {
        description: notification.message,
        duration: 7000
      });
    }
    
    // استدعاء callback إذا موجود
    if (optionsRef.current.onNotification) {
      optionsRef.current.onNotification(notification);
    }
  }, []);

  // معالج الأخطاء
  const handleError = useCallback((error: any) => {
    console.error('❌ Realtime error:', error);
    setState(prev => ({ 
      ...prev, 
      error: error.message || 'حدث خطأ في الاتصال المباشر',
      isConnecting: false
    }));
    
    if (optionsRef.current.showToastNotifications) {
      toast.error('خطأ في الاتصال المباشر', {
        description: 'سيتم إعادة المحاولة تلقائياً',
        duration: 5000
      });
    }
  }, []);

  // تشغيل الاتصال
  const connect = useCallback(async () => {
    if (state.isConnected || state.isConnecting) {
      return;
    }

    setState(prev => ({ 
      ...prev, 
      isConnecting: true, 
      error: null 
    }));

    try {
      const success = await realtimeService.connect({
        userType: optionsRef.current.userType,
        userId: optionsRef.current.userId,
        storeId: optionsRef.current.storeId,
        customerPhone: optionsRef.current.customerPhone,
        onOrderUpdate: handleOrderUpdate,
        onNotification: handleNotification,
        onError: handleError
      });

      if (success) {
        const connectionInfo = realtimeService.getConnectionInfo();
        setState(prev => ({
          ...prev,
          isConnected: true,
          isConnecting: false,
          connectionInfo: {
            channelsCount: connectionInfo.channelsCount,
            channels: connectionInfo.channels
          }
        }));

        if (optionsRef.current.showToastNotifications) {
          toast.success('تم الاتصال بنظام الإشعارات المباشرة', {
            description: `عدد القنوات: ${connectionInfo.channelsCount}`,
            duration: 3000
          });
        }
      } else {
        throw new Error('فشل في تشغيل الاتصال المباشر');
      }
    } catch (error) {
      handleError(error);
    }
  }, [state.isConnected, state.isConnecting, handleOrderUpdate, handleNotification, handleError]);

  // قطع الاتصال
  const disconnect = useCallback(() => {
    realtimeService.disconnect();
    setState(prev => ({
      ...prev,
      isConnected: false,
      isConnecting: false,
      error: null,
      connectionInfo: {
        channelsCount: 0,
        channels: []
      }
    }));

    if (optionsRef.current.showToastNotifications) {
      toast.info('تم قطع الاتصال بنظام الإشعارات المباشرة');
    }
  }, []);

  // إعادة الاتصال
  const reconnect = useCallback(async () => {
    disconnect();
    await new Promise(resolve => setTimeout(resolve, 1000)); // انتظار ثانية
    await connect();
  }, [disconnect, connect]);

  // إرسال تحديث طلب
  const sendOrderUpdate = useCallback(async (update: RealtimeOrderUpdate) => {
    if (!state.isConnected) {
      console.warn('غير متصل - لا يمكن إرسال التحديث');
      return false;
    }

    return await realtimeService.sendOrderUpdate(update);
  }, [state.isConnected]);

  // إرسال إشعار
  const sendNotification = useCallback(async (notification: RealtimeNotificationUpdate) => {
    if (!state.isConnected) {
      console.warn('غير متصل - لا يمكن إرسال الإشعار');
      return false;
    }

    return await realtimeService.sendNotification(notification);
  }, [state.isConnected]);

  // تشغيل تلقائي عند التحميل
  useEffect(() => {
    if (options.autoConnect !== false) {
      connect();
    }

    // تنظيف عند إلغاء التحميل
    return () => {
      disconnect();
    };
  }, [options.autoConnect, connect, disconnect]);

  // مراقبة تغيير المعاملات
  useEffect(() => {
    if (state.isConnected && 
        (optionsRef.current.userType !== options.userType ||
         optionsRef.current.storeId !== options.storeId ||
         optionsRef.current.customerPhone !== options.customerPhone)) {
      // إعادة الاتصال مع المعاملات الجديدة
      reconnect();
    }
  }, [options.userType, options.storeId, options.customerPhone, state.isConnected, reconnect]);

  return {
    // حالة الاتصال
    isConnected: state.isConnected,
    isConnecting: state.isConnecting,
    error: state.error,
    connectionInfo: state.connectionInfo,
    
    // البيانات المستلمة
    lastUpdate: state.lastUpdate,
    lastNotification: state.lastNotification,
    
    // ��ظائف التحكم
    connect,
    disconnect,
    reconnect,
    
    // وظائف الإرسال
    sendOrderUpdate,
    sendNotification,
    
    // معلومات إضافية
    isRealtimeSupported: 'BroadcastChannel' in window
  };
};

// وظائف مساعدة
function getOrderUpdateMessage(update: RealtimeOrderUpdate): string {
  switch (update.order_status) {
    case 'available':
      return `طلبك متاح من ${update.store_name || 'المتجر'}`;
    case 'unavailable':
      return `طلبك غير متاح من ${update.store_name || 'المتجر'}`;
    case 'ready':
      return `طلبك جاهز للتسليم من ${update.store_name || 'المتجر'}`;
    case 'partial':
      return `طلبك متاح جزئياً من ${update.store_name || 'المتجر'}`;
    case 'customer_rejected':
      return 'تم رفض الطلب من العميل';
    default:
      return 'تحديث جديد على طلبك';
  }
}

function getNotificationToastType(type: string): 'success' | 'error' | 'warning' | 'info' {
  switch (type) {
    case 'order_update':
    case 'store_response':
      return 'success';
    case 'customer_action':
      return 'warning';
    case 'admin_notice':
      return 'info';
    default:
      return 'info';
  }
}

export default useEnhancedRealtime;
