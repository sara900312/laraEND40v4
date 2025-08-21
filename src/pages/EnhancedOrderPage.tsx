import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArabicText } from '@/components/ui/arabic-text';
import { EnhancedOrderDetails } from '@/components/orders/EnhancedOrderDetails';
import { 
  Bell, 
  BellRing, 
  Settings, 
  AlertCircle, 
  CheckCircle, 
  RefreshCw,
  Wifi,
  WifiOff
} from 'lucide-react';
import { 
  type OrderDetails, 
  getOrderDetails,
  getStoreOrders,
  getCustomerOrders,
  getAdminOrders
} from '@/services/getOrderService';
import { useEnhancedRealtime } from '@/hooks/useEnhancedRealtime';
import NotificationSubscriptionService from '@/services/notificationSubscriptionService';
import { toast } from 'sonner';

interface EnhancedOrderPageProps {
  userType?: 'admin' | 'store' | 'customer';
  userId?: string;
  storeId?: string;
  customerPhone?: string;
}

export const EnhancedOrderPage: React.FC<EnhancedOrderPageProps> = ({
  userType = 'customer',
  userId,
  storeId,
  customerPhone
}) => {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  
  // استخراج معاملات إضافية من URL
  const urlUserType = searchParams.get('userType') as 'admin' | 'store' | 'customer' || userType;
  const urlStoreId = searchParams.get('storeId') || storeId;
  const urlCustomerPhone = searchParams.get('customerPhone') || customerPhone;

  const [currentOrder, setCurrentOrder] = useState<OrderDetails | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [pushSubscriptionActive, setPushSubscriptionActive] = useState(false);
  const [lastUpdateTime, setLastUpdateTime] = useState<string>('');

  // نظام الإشعارات المباشرة
  const {
    isConnected: realtimeConnected,
    isConnecting: realtimeConnecting,
    error: realtimeError,
    lastUpdate,
    lastNotification,
    connect: connectRealtime,
    disconnect: disconnectRealtime,
    reconnect: reconnectRealtime
  } = useEnhancedRealtime({
    userType: urlUserType,
    userId,
    storeId: urlStoreId,
    customerPhone: urlCustomerPhone,
    autoConnect: true,
    showToastNotifications: true,
    onOrderUpdate: handleOrderUpdate,
    onNotification: handleNotification
  });

  // معالج تحديثات الطلبات
  function handleOrderUpdate(update: any) {
    console.log('📦 Order update received on page:', update);
    
    // تحديث الطلب إذا كان هو نفس الطلب المعروض
    if (update.order_id === orderId) {
      loadOrderData();
    }
    
    setLastUpdateTime(new Date().toLocaleTimeString('ar-IQ'));
  }

  // معالج الإشعارات
  function handleNotification(notification: any) {
    console.log('🔔 Notification received on page:', notification);
    
    // يمكن إضافة منطق إضافي هنا حسب نوع الإشعار
    if (notification.order_id === orderId) {
      loadOrderData();
    }
  }

  // تحميل بيانات الطلب
  const loadOrderData = useCallback(async () => {
    if (!orderId) return;

    try {
      const options = {
        adminMode: urlUserType === 'admin',
        storeId: urlUserType === 'store' ? urlStoreId : undefined,
        customerPhone: urlUserType === 'customer' ? urlCustomerPhone : undefined
      };

      const orderData = await getOrderDetails(orderId, options);
      
      if (orderData) {
        setCurrentOrder(orderData);
        console.log('✅ Order data loaded:', orderData);
      } else {
        toast.error('لم يتم العثور على الطلب أو ليس لديك صلاحية لعرضه');
      }
    } catch (error) {
      console.error('خطأ في تحميل بيانات الطلب:', error);
      toast.error('حدث خطأ في تحميل بيانات الطلب');
    }
  }, [orderId, urlUserType, urlStoreId, urlCustomerPhone]);

  // تفعيل إشعارات المتصفح
  const enableNotifications = async () => {
    try {
      const permissionGranted = await NotificationSubscriptionService.requestNotificationPermission();
      
      if (permissionGranted) {
        setNotificationsEnabled(true);
        
        // تسجيل خدمة الإشعارات
        const pushSubscription = await NotificationSubscriptionService.getPushSubscription();
        
        if (pushSubscription) {
          // تسجيل الاشتراك حسب نوع المستخدم
          let subscriptionSuccess = false;
          
          switch (urlUserType) {
            case 'admin':
              if (userId) {
                subscriptionSuccess = await NotificationSubscriptionService.subscribeAdmin(userId, pushSubscription);
              }
              break;
            case 'store':
              if (urlStoreId) {
                subscriptionSuccess = await NotificationSubscriptionService.subscribeStore(urlStoreId, pushSubscription);
              }
              break;
            case 'customer':
              if (urlCustomerPhone) {
                subscriptionSuccess = await NotificationSubscriptionService.subscribeCustomer(urlCustomerPhone, pushSubscription);
              }
              break;
          }
          
          if (subscriptionSuccess) {
            setPushSubscriptionActive(true);
            toast.success('تم تفعيل الإشعارات بنجاح');
          } else {
            toast.error('فشل في تسجيل اشتراك الإشعارات');
          }
        }
      } else {
        toast.error('تم رفض أذونات الإشعارات');
      }
    } catch (error) {
      console.error('خطأ في تفعيل الإشعارات:', error);
      toast.error('حدث خطأ في تفعيل الإش��ارات');
    }
  };

  // تحميل البيانات عند التحميل الأولي
  useEffect(() => {
    loadOrderData();
  }, [loadOrderData]);

  // التحقق من حالة الإشعارات
  useEffect(() => {
    if ('Notification' in window) {
      setNotificationsEnabled(Notification.permission === 'granted');
    }
  }, []);

  const getConnectionStatusBadge = () => {
    if (realtimeConnecting) {
      return (
        <Badge variant="secondary" className="gap-1">
          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current"></div>
          <ArabicText>جاري الاتصال...</ArabicText>
        </Badge>
      );
    }
    
    if (realtimeConnected) {
      return (
        <Badge className="bg-green-100 text-green-800 gap-1">
          <Wifi className="w-3 h-3" />
          <ArabicText>متصل</ArabicText>
        </Badge>
      );
    }
    
    return (
      <Badge variant="destructive" className="gap-1">
        <WifiOff className="w-3 h-3" />
        <ArabicText>غير متصل</ArabicText>
      </Badge>
    );
  };

  if (!orderId) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <Card className="max-w-md mx-auto">
          <CardContent className="p-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
            <ArabicText className="text-red-800 font-medium">
              رقم الطلب غير محدد
            </ArabicText>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* شريط الحالة العلوي */}
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <CardTitle className="text-blue-800">
                  <ArabicText>صفحة الطلب المحدثة</ArabicText>
                </CardTitle>
                <Badge variant="outline">
                  {urlUserType === 'admin' ? 'مدير' : 
                   urlUserType === 'store' ? 'متجر' : 'عميل'}
                </Badge>
              </div>
              
              <div className="flex items-center gap-2">
                {/* حالة الاتصال المباشر */}
                {getConnectionStatusBadge()}
                
                {/* زر الإشعارات */}
                {!notificationsEnabled ? (
                  <Button 
                    onClick={enableNotifications}
                    variant="outline" 
                    size="sm"
                    className="gap-1"
                  >
                    <Bell className="w-4 h-4" />
                    <ArabicText>تفعيل الإشعارات</ArabicText>
                  </Button>
                ) : (
                  <Badge className="bg-green-100 text-green-800 gap-1">
                    <BellRing className="w-3 h-3" />
                    <ArabicText>الإشعارات مفعلة</ArabicText>
                  </Badge>
                )}
                
                {/* زر إعادة الاتصال */}
                <Button 
                  onClick={reconnectRealtime}
                  variant="outline" 
                  size="sm"
                  className="gap-1"
                >
                  <RefreshCw className="w-4 h-4" />
                  <ArabicText>إعادة الاتصال</ArabicText>
                </Button>
              </div>
            </div>
          </CardHeader>
          
          {/* معلومات إضافية */}
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <ArabicText className="font-medium text-blue-700">رقم الطلب:</ArabicText>
                <p className="text-blue-600">{orderId}</p>
              </div>
              
              {lastUpdateTime && (
                <div>
                  <ArabicText className="font-medium text-blue-700">آخر تحديث:</ArabicText>
                  <p className="text-blue-600">{lastUpdateTime}</p>
                </div>
              )}
              
              {realtimeError && (
                <div>
                  <ArabicText className="font-medium text-red-700">خطأ الاتصال:</ArabicText>
                  <p className="text-red-600 text-xs">{realtimeError}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* تفاصيل الطلب */}
        <EnhancedOrderDetails
          orderId={orderId}
          userType={urlUserType}
          storeId={urlStoreId}
          customerPhone={urlCustomerPhone}
          onOrderUpdate={(order) => {
            setCurrentOrder(order);
            setLastUpdateTime(new Date().toLocaleTimeString('ar-IQ'));
          }}
        />

        {/* تحديثات الوقت الفعلي */}
        {(lastUpdate || lastNotification) && (
          <Card className="border-green-200 bg-green-50">
            <CardHeader>
              <CardTitle className="text-green-800 flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                <ArabicText>آخر التحديثات المباشرة</ArabicText>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {lastUpdate && (
                <div className="bg-white p-3 rounded border">
                  <ArabicText className="font-medium text-sm text-green-700">
                    تحديث الطلب:
                  </ArabicText>
                  <p className="text-xs text-gray-600 mt-1">
                    {lastUpdate.message || `تم تحديث الطلب ${lastUpdate.order_id}`}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(lastUpdate.updated_at).toLocaleString('ar-IQ')}
                  </p>
                </div>
              )}
              
              {lastNotification && (
                <div className="bg-white p-3 rounded border">
                  <ArabicText className="font-medium text-sm text-green-700">
                    إشعار:
                  </ArabicText>
                  <p className="text-xs text-gray-600 mt-1">
                    {lastNotification.message}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(lastNotification.created_at).toLocaleString('ar-IQ')}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* إرشادات للمستخدم */}
        <Alert>
          <Settings className="h-4 w-4" />
          <AlertDescription>
            <ArabicText>
              هذه صفحة محدثة تدعم الإشعارات المباشرة. ستحصل على تحديثات فورية عند تغيير حالة طلبك.
              {!notificationsEnabled && ' يرجى تفعيل الإشعارات للحصول على تحديثات حتى عند إغلاق المتصفح.'}
            </ArabicText>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
};

export default EnhancedOrderPage;
