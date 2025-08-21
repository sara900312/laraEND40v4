import { useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { OrderUpdateMessage, NotificationUpdateMessage } from '@/types/order';

interface UseRealtimeUpdatesProps {
  onOrderUpdate?: (message: OrderUpdateMessage) => void;
  onNotificationUpdate?: (message: NotificationUpdateMessage) => void;
  userId?: string;
  storeId?: string;
}

export function useRealtimeUpdates({
  onOrderUpdate,
  onNotificationUpdate,
  userId,
  storeId
}: UseRealtimeUpdatesProps) {
  
  const handleOrderUpdate = useCallback((payload: any) => {
    console.log('📡 تحديث طلب مباشر:', payload);
    
    if (onOrderUpdate) {
      const message: OrderUpdateMessage = {
        type: 'order_update',
        payload: {
          order_id: payload.order_id,
          order_status: payload.order_status,
          store_response_status: payload.store_response_status,
          canCustomerReject: payload.canCustomerReject,
          stores: payload.stores,
          updated_at: payload.updated_at || new Date().toISOString()
        }
      };
      onOrderUpdate(message);
    }
  }, [onOrderUpdate]);

  const handleNotificationUpdate = useCallback((payload: any) => {
    console.log('📡 إشعار مباشر:', payload);
    
    if (onNotificationUpdate) {
      const message: NotificationUpdateMessage = {
        type: 'notification_update',
        payload: {
          id: payload.id,
          title: payload.title,
          message: payload.message,
          type: payload.type,
          target_id: payload.target_id,
          order_id: payload.order_id,
          created_at: payload.created_at || new Date().toISOString()
        }
      };
      onNotificationUpdate(message);
    }
  }, [onNotificationUpdate]);

  useEffect(() => {
    console.log('🔗 الاشتراك في القنوات المباشرة...');

    // الاشتراك في قناة تحديثات الطلبات
    const ordersChannel = supabase
      .channel('orders_channel')
      .on('broadcast', { event: 'order_update' }, ({ payload }) => {
        handleOrderUpdate(payload);
      })
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'orders' 
      }, (payload) => {
        handleOrderUpdate({
          order_id: payload.new?.id || payload.old?.id,
          order_status: payload.new?.order_status,
          store_response_status: payload.new?.store_response_status,
          canCustomerReject: payload.new?.canCustomerReject,
          stores: payload.new?.stores,
          updated_at: payload.new?.updated_at
        });
      })
      .subscribe((status) => {
        console.log('🔗 حالة الاشتراك في orders_channel:', status);
      });

    // الاشتراك في قناة الإشعارات
    const notificationsChannel = supabase
      .channel('notifications_channel')
      .on('broadcast', { event: 'notification_update' }, ({ payload }) => {
        handleNotificationUpdate(payload);
      })
      .subscribe((status) => {
        console.log('🔗 حالة الاشتراك في notifications_channel:', status);
      });

    // تنظيف الاشتراكات عند إلغاء تحميل المكون
    return () => {
      console.log('🔌 إلغاء الاشتراك في القنوات المباشرة');
      supabase.removeChannel(ordersChannel);
      supabase.removeChannel(notificationsChannel);
    };
  }, [handleOrderUpdate, handleNotificationUpdate, userId, storeId]);

  // دالة لإرسال تحديث طلب
  const broadcastOrderUpdate = useCallback(async (orderUpdate: OrderUpdateMessage['payload']) => {
    console.log('📤 إرسال تحديث طلب:', orderUpdate);
    
    const { error } = await supabase
      .channel('orders_channel')
      .send({
        type: 'broadcast',
        event: 'order_update',
        payload: orderUpdate
      });

    if (error) {
      console.error('❌ خطأ في إرسال تحديث الطلب:', error);
    }
  }, []);

  // دالة لإرسال إشعار
  const broadcastNotification = useCallback(async (notification: NotificationUpdateMessage['payload']) => {
    console.log('📤 إرسال إشعار:', notification);
    
    const { error } = await supabase
      .channel('notifications_channel')
      .send({
        type: 'broadcast',
        event: 'notification_update',
        payload: notification
      });

    if (error) {
      console.error('❌ خطأ في إرسال الإشعار:', error);
    }
  }, []);

  return {
    broadcastOrderUpdate,
    broadcastNotification
  };
}
