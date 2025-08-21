import { useState, useEffect } from 'react';
import { enableNotifications, disableNotifications, getNotificationPermission, isServiceWorkerSupported, isPushSupported } from '@/services/pushNotificationService';
import { setupRealtimeChannels } from '@/services/getOrderService';

export interface NotificationState {
  isEnabled: boolean;
  permission: NotificationPermission;
  isSupported: boolean;
  isLoading: boolean;
}

export function useNotifications(userId?: string, userType?: 'admin' | 'store' | 'customer') {
  const [state, setState] = useState<NotificationState>({
    isEnabled: false,
    permission: 'default',
    isSupported: false,
    isLoading: false
  });

  // التحقق من الدعم والصلاحيات عند تحميل الكومبوننت
  useEffect(() => {
    setState(prev => ({
      ...prev,
      permission: getNotificationPermission(),
      isSupported: isServiceWorkerSupported() && isPushSupported(),
      isEnabled: getNotificationPermission() === 'granted'
    }));
  }, []);

  // تفعيل الإشعارات
  const enable = async (): Promise<boolean> => {
    if (!userId || !userType) {
      console.error('userId and userType are required');
      return false;
    }

    setState(prev => ({ ...prev, isLoading: true }));
    
    try {
      const success = await enableNotifications(userId, userType);
      setState(prev => ({
        ...prev,
        isEnabled: success,
        permission: getNotificationPermission(),
        isLoading: false
      }));
      return success;
    } catch (error) {
      setState(prev => ({ ...prev, isLoading: false }));
      return false;
    }
  };

  // إلغاء تفعيل الإشعارات
  const disable = async (): Promise<boolean> => {
    if (!userId) {
      console.error('userId is required');
      return false;
    }

    setState(prev => ({ ...prev, isLoading: true }));
    
    try {
      const success = await disableNotifications(userId);
      setState(prev => ({
        ...prev,
        isEnabled: !success,
        isLoading: false
      }));
      return success;
    } catch (error) {
      setState(prev => ({ ...prev, isLoading: false }));
      return false;
    }
  };

  return {
    ...state,
    enable,
    disable
  };
}

// Hook للاستماع إلى الإشعارات Realtime
export function useRealtimeNotifications(
  onOrderUpdate?: (payload: any) => void,
  onNotificationUpdate?: (payload: any) => void
) {
  useEffect(() => {
    const cleanup = setupRealtimeChannels(onOrderUpdate, onNotificationUpdate);
    return cleanup;
  }, [onOrderUpdate, onNotificationUpdate]);
}
