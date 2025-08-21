import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';
import NotificationSubscriptionService from './notificationSubscriptionService';

export interface RealtimeOrderUpdate {
  order_id: string;
  order_status: string;
  store_id?: string;
  store_name?: string;
  response_type?: string;
  customer_phone?: string;
  customer_name?: string;
  updated_at: string;
  message?: string;
}

export interface RealtimeNotificationUpdate {
  id: string;
  type: 'order_update' | 'store_response' | 'customer_action' | 'admin_notice';
  title: string;
  message: string;
  order_id?: string;
  store_id?: string;
  customer_phone?: string;
  data?: any;
  created_at: string;
}

interface RealtimeSubscriptionOptions {
  userType: 'admin' | 'store' | 'customer';
  userId?: string;
  storeId?: string;
  customerPhone?: string;
  onOrderUpdate?: (update: RealtimeOrderUpdate) => void;
  onNotification?: (notification: RealtimeNotificationUpdate) => void;
  onError?: (error: any) => void;
}

/**
 * خدمة الإشعارات المباشرة المحدثة
 * Enhanced Realtime Service
 */
export class EnhancedRealtimeService {
  private channels: Map<string, RealtimeChannel> = new Map();
  private isConnected = false;
  private options: RealtimeSubscriptionOptions | null = null;

  /**
   * تشغيل الاتصال المباشر
   * Start realtime connection
   */
  async connect(options: RealtimeSubscriptionOptions): Promise<boolean> {
    try {
      this.options = options;
      
      // تنظيف الاتصالات السابقة
      this.disconnect();

      // إنشاء قنوات مختلفة حسب نوع المستخدم
      await this.setupChannels();

      // تسجيل الاشتراك في قاعدة البيانات
      await this.registerSubscription();

      this.isConnected = true;
      console.log('✅ Realtime connection established for:', options.userType);
      
      return true;
    } catch (error) {
      console.error('خطأ ف�� تشغيل الاتصال المباشر:', error);
      if (options.onError) {
        options.onError(error);
      }
      return false;
    }
  }

  /**
   * إعداد القنوات حسب نوع المستخدم
   * Setup channels based on user type
   */
  private async setupChannels(): Promise<void> {
    if (!this.options) return;

    const { userType, storeId, customerPhone } = this.options;

    // قناة تحديثات الطلبات العامة
    await this.setupOrderUpdatesChannel();

    // قنوات خاصة حسب نوع المستخدم
    switch (userType) {
      case 'admin':
        await this.setupAdminChannels();
        break;
      case 'store':
        if (storeId) {
          await this.setupStoreChannels(storeId);
        }
        break;
      case 'customer':
        if (customerPhone) {
          await this.setupCustomerChannels(customerPhone);
        }
        break;
    }
  }

  /**
   * إعداد قناة تحديثات الطلبات العامة
   */
  private async setupOrderUpdatesChannel(): Promise<void> {
    const channel = supabase.channel('order_updates_global');
    
    channel
      .on('broadcast', { event: 'order_status_change' }, (payload) => {
        console.log('📦 Order Update:', payload);
        if (this.options?.onOrderUpdate) {
          this.options.onOrderUpdate(payload.payload as RealtimeOrderUpdate);
        }
      })
      .on('broadcast', { event: 'store_response' }, (payload) => {
        console.log('🏪 Store Response:', payload);
        if (this.options?.onOrderUpdate) {
          this.options.onOrderUpdate(payload.payload as RealtimeOrderUpdate);
        }
      })
      .subscribe((status) => {
        console.log('📡 Order updates channel status:', status);
      });

    this.channels.set('order_updates', channel);
  }

  /**
   * إعداد قنوات المدير
   */
  private async setupAdminChannels(): Promise<void> {
    // قناة إشعارات المدير
    const adminChannel = supabase.channel('admin_notifications');
    
    adminChannel
      .on('broadcast', { event: 'admin_notification' }, (payload) => {
        console.log('👑 Admin Notification:', payload);
        if (this.options?.onNotification) {
          this.options.onNotification(payload.payload as RealtimeNotificationUpdate);
        }
      })
      .on('broadcast', { event: 'system_alert' }, (payload) => {
        console.log('🚨 System Alert:', payload);
        if (this.options?.onNotification) {
          this.options.onNotification(payload.payload as RealtimeNotificationUpdate);
        }
      })
      .subscribe();

    this.channels.set('admin', adminChannel);
  }

  /**
   * إعداد قنوات المتجر
   */
  private async setupStoreChannels(storeId: string): Promise<void> {
    // قناة خاصة بالمتجر
    const storeChannel = supabase.channel(`store_${storeId}`);
    
    storeChannel
      .on('broadcast', { event: 'store_order_assignment' }, (payload) => {
        console.log('🏪 Store Order Assignment:', payload);
        if (this.options?.onOrderUpdate) {
          this.options.onOrderUpdate(payload.payload as RealtimeOrderUpdate);
        }
      })
      .on('broadcast', { event: 'store_notification' }, (payload) => {
        console.log('🔔 Store Notification:', payload);
        if (this.options?.onNotification) {
          this.options.onNotification(payload.payload as RealtimeNotificationUpdate);
        }
      })
      .subscribe();

    this.channels.set('store', storeChannel);
  }

  /**
   * إعداد قنوات العميل
   */
  private async setupCustomerChannels(customerPhone: string): Promise<void> {
    // قناة خاصة بالعميل
    const customerChannel = supabase.channel(`customer_${customerPhone.replace(/\+/g, '')}`);
    
    customerChannel
      .on('broadcast', { event: 'customer_order_update' }, (payload) => {
        console.log('👤 Customer Order Update:', payload);
        if (this.options?.onOrderUpdate) {
          this.options.onOrderUpdate(payload.payload as RealtimeOrderUpdate);
        }
      })
      .on('broadcast', { event: 'customer_notification' }, (payload) => {
        console.log('📱 Customer Notification:', payload);
        if (this.options?.onNotification) {
          this.options.onNotification(payload.payload as RealtimeNotificationUpdate);
        }
      })
      .subscribe();

    this.channels.set('customer', customerChannel);
  }

  /**
   * تسجيل الاشتراك في قاعدة البيانات
   */
  private async registerSubscription(): Promise<void> {
    if (!this.options) return;

    const { userType, storeId, customerPhone, userId } = this.options;

    try {
      switch (userType) {
        case 'admin':
          if (userId) {
            await NotificationSubscriptionService.subscribeAdmin(userId);
          }
          break;
        case 'store':
          if (storeId) {
            await NotificationSubscriptionService.subscribeStore(storeId);
          }
          break;
        case 'customer':
          if (customerPhone) {
            await NotificationSubscriptionService.subscribeCustomer(customerPhone);
          }
          break;
      }
    } catch (error) {
      console.error('خطأ في تسجيل الاشتراك:', error);
    }
  }

  /**
   * إرسال تحديث طلب
   * Send order update
   */
  async sendOrderUpdate(update: RealtimeOrderUpdate): Promise<boolean> {
    try {
      const channel = this.channels.get('order_updates');
      if (!channel) {
        console.error('قناة تحديثات الطلبات غير متاحة');
        return false;
      }

      await channel.send({
        type: 'broadcast',
        event: 'order_status_change',
        payload: update
      });

      console.log('✅ Order update sent:', update);
      return true;
    } catch (error) {
      console.error('خطأ في إرسال تحديث الطلب:', error);
      return false;
    }
  }

  /**
   * إرسال إشعار
   * Send notification
   */
  async sendNotification(notification: RealtimeNotificationUpdate): Promise<boolean> {
    try {
      // تحديد القناة المناسبة حسب نوع الإشعار
      let channelName = 'order_updates';
      
      if (notification.type === 'admin_notice') {
        channelName = 'admin';
      } else if (notification.store_id) {
        channelName = 'store';
      } else if (notification.customer_phone) {
        channelName = 'customer';
      }

      const channel = this.channels.get(channelName);
      if (!channel) {
        console.error(`قناة ${channelName} غير متاحة`);
        return false;
      }

      await channel.send({
        type: 'broadcast',
        event: notification.type,
        payload: notification
      });

      console.log('✅ Notification sent:', notification);
      return true;
    } catch (error) {
      console.error('خطأ في إرسال الإشعار:', error);
      return false;
    }
  }

  /**
   * قطع الاتصال
   * Disconnect
   */
  disconnect(): void {
    // إلغاء جميع القنوات
    this.channels.forEach((channel, name) => {
      console.log(`🔌 Unsubscribing from channel: ${name}`);
      channel.unsubscribe();
    });
    
    this.channels.clear();
    this.isConnected = false;
    this.options = null;
    
    console.log('❌ Realtime connection disconnected');
  }

  /**
   * التحقق من حالة الاتصال
   * Check connection status
   */
  isConnectionActive(): boolean {
    return this.isConnected && this.channels.size > 0;
  }

  /**
   * الحصول على معلومات الاتصال
   * Get connection info
   */
  getConnectionInfo(): { 
    isConnected: boolean; 
    channelsCount: number; 
    userType?: string;
    channels: string[];
  } {
    return {
      isConnected: this.isConnected,
      channelsCount: this.channels.size,
      userType: this.options?.userType,
      channels: Array.from(this.channels.keys())
    };
  }
}

// إنشاء instance مشترك
export const realtimeService = new EnhancedRealtimeService();

export default realtimeService;
