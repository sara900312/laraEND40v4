import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArabicText } from '@/components/ui/arabic-text';
import { EnhancedOrderDetails } from '@/components/orders/EnhancedOrderDetails';
import {
  Store,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  Bell,
  BellRing,
  Wifi,
  WifiOff,
  LogOut,
  RefreshCw,
  Plus,
  Settings
} from 'lucide-react';
import { 
  getStoreOrders,
  submitStoreResponse,
  type OrderDetails,
  type StoreResponseRequest 
} from '@/services/getOrderService';
import { useEnhancedRealtime } from '@/hooks/useEnhancedRealtime';
import NotificationSubscriptionService from '@/services/notificationSubscriptionService';
import { toast } from 'sonner';

interface EnhancedStoreDashboardProps {
  storeId: string;
  storeName?: string;
}

export const EnhancedStoreDashboard: React.FC<EnhancedStoreDashboardProps> = ({
  storeId,
  storeName = 'المتجر'
}) => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderDetails[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [pushSubscriptionActive, setPushSubscriptionActive] = useState(false);
  const [responding, setResponding] = useState<string | null>(null);

  // إحصائيات سريعة
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    available: 0,
    unavailable: 0,
    ready: 0
  });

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
    userType: 'store',
    storeId,
    autoConnect: true,
    showToastNotifications: true,
    onOrderUpdate: handleOrderUpdate,
    onNotification: handleNotification
  });

  // معالج تحديثات الطلبات
  function handleOrderUpdate(update: any) {
    console.log('📦 Store order update:', update);
    
    // تحديث قائمة الطلبات
    loadOrders();
    
    // تحديث الطلب المحدد إذا كان هو نفسه
    if (selectedOrder && selectedOrder.order_id === update.order_id) {
      // إعادة تحميل تفاصيل الطلب المحدد
      setSelectedOrder(prev => prev ? { ...prev, order_status: update.order_status } : null);
    }
  }

  // معالج الإشعارات
  function handleNotification(notification: any) {
    console.log('🔔 Store notification:', notification);
    
    // تحديث البيانات عند وصول إشعار متعلق بالمتجر
    if (notification.store_id === storeId) {
      loadOrders();
    }
  }

  // تحميل طلبات المتجر
  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const storeOrders = await getStoreOrders(storeId);
      setOrders(storeOrders);
      
      // حساب الإحصائيات
      const newStats = {
        total: storeOrders.length,
        pending: storeOrders.filter(o => o.order_status === 'pending').length,
        available: storeOrders.filter(o => o.order_status === 'available').length,
        unavailable: storeOrders.filter(o => o.order_status === 'unavailable').length,
        ready: storeOrders.filter(o => o.order_status === 'ready').length
      };
      setStats(newStats);
      
      console.log('✅ Store orders loaded:', storeOrders.length);
    } catch (error) {
      console.error('خطأ في تحميل طلبات المتجر:', error);
      toast.error('حدث خطأ في تحميل الطلبات');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  // تفعيل إشعارات المتصفح
  const enableNotifications = async () => {
    try {
      const permissionGranted = await NotificationSubscriptionService.requestNotificationPermission();
      
      if (permissionGranted) {
        setNotificationsEnabled(true);
        
        // تسجيل اشتراك المتجر
        const pushSubscription = await NotificationSubscriptionService.getPushSubscription();
        
        if (pushSubscription) {
          const subscriptionSuccess = await NotificationSubscriptionService.subscribeStore(storeId, pushSubscription);
          
          if (subscriptionSuccess) {
            setPushSubscriptionActive(true);
            toast.success('تم تفعيل إشعارات المتجر بنجاح');
          } else {
            toast.error('فشل في تسجيل اشتراك الإشعارات');
          }
        }
      } else {
        toast.error('تم رفض أذونات الإشعارات');
      }
    } catch (error) {
      console.error('خطأ في تفعيل الإشعارات:', error);
      toast.error('حدث خطأ في تفعيل الإشعارات');
    }
  };

  // رد المتجر على طلب
  const handleStoreResponse = async (
    orderId: string, 
    responseType: 'available' | 'unavailable' | 'ready' | 'partial'
  ) => {
    setResponding(orderId);
    
    try {
      const request: StoreResponseRequest = {
        order_id: orderId,
        store_id: storeId,
        response_type: responseType,
        notes: `رد المتجر: ${responseType}`,
        estimated_delivery_time: responseType === 'ready' ? 
          new Date(Date.now() + 30 * 60 * 1000).toISOString() : // 30 دقيقة من الآن
          undefined
      };

      const success = await submitStoreResponse(request);
      
      if (success) {
        toast.success(`تم تسجيل الرد: ${getResponseLabel(responseType)}`);
        loadOrders(); // إعادة تحميل الطلبات
      } else {
        toast.error('فشل في تسجيل الرد');
      }
    } catch (error) {
      console.error('خطأ في رد المتجر:', error);
      toast.error('حدث خطأ في تسجيل الرد');
    } finally {
      setResponding(null);
    }
  };

  // الحصول على تسمية الرد
  const getResponseLabel = (responseType: string): string => {
    switch (responseType) {
      case 'available': return 'متاح';
      case 'unavailable': return 'غير متاح';
      case 'ready': return 'جاهز للتسليم';
      case 'partial': return 'متاح جزئياً';
      default: return responseType;
    }
  };

  // الحصول على أيقونة الحالة
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'available':
      case 'ready':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'unavailable':
        return <XCircle className="w-4 h-4 text-red-600" />;
      case 'partial':
        return <Clock className="w-4 h-4 text-yellow-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  // تحميل البيانات عند التحميل الأولي
  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // التحقق من حالة الإشعارات
  useEffect(() => {
    if ('Notification' in window) {
      setNotificationsEnabled(Notification.permission === 'granted');
    }
  }, []);

  // تسجيل الخروج
  const handleLogout = () => {
    disconnectRealtime();
    localStorage.removeItem('store_session');
    navigate('/store-login');
  };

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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* الهيدر */}
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Store className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold">
                  <ArabicText>لوحة تحكم {storeName}</ArabicText>
                </h1>
                <p className="text-sm text-gray-600">
                  <ArabicText>إدارة الطلبات والإشعارات</ArabicText>
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {/* حالة الاتصال */}
              {getConnectionStatusBadge()}
              
              {/* أزرار الإشعارات */}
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
              
              {/* أزرار التحكم */}
              <Button 
                onClick={reconnectRealtime}
                variant="outline" 
                size="sm"
                className="gap-1"
              >
                <RefreshCw className="w-4 h-4" />
                <ArabicText>تحديث</ArabicText>
              </Button>
              
              <Button 
                onClick={handleLogout}
                variant="destructive" 
                size="sm"
                className="gap-1"
              >
                <LogOut className="w-4 h-4" />
                <ArabicText>تسجيل الخروج</ArabicText>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        
        {/* إحصائيات سريعة */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <Package className="w-6 h-6 mx-auto mb-2 text-blue-600" />
              <p className="text-2xl font-bold">{stats.total}</p>
              <ArabicText className="text-sm text-gray-600">إجمالي الطلبات</ArabicText>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <Clock className="w-6 h-6 mx-auto mb-2 text-yellow-600" />
              <p className="text-2xl font-bold">{stats.pending}</p>
              <ArabicText className="text-sm text-gray-600">قيد الانتظار</ArabicText>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <CheckCircle className="w-6 h-6 mx-auto mb-2 text-green-600" />
              <p className="text-2xl font-bold">{stats.available}</p>
              <ArabicText className="text-sm text-gray-600">متاح</ArabicText>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <XCircle className="w-6 h-6 mx-auto mb-2 text-red-600" />
              <p className="text-2xl font-bold">{stats.unavailable}</p>
              <ArabicText className="text-sm text-gray-600">غير متاح</ArabicText>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <Package className="w-6 h-6 mx-auto mb-2 text-blue-600" />
              <p className="text-2xl font-bold">{stats.ready}</p>
              <ArabicText className="text-sm text-gray-600">جاهز</ArabicText>
            </CardContent>
          </Card>
        </div>

        {/* الطلبات */}
        <Tabs defaultValue="all" className="space-y-4">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="all">
              <ArabicText>جميع الطلبات ({stats.total})</ArabicText>
            </TabsTrigger>
            <TabsTrigger value="pending">
              <ArabicText>قيد الانتظار ({stats.pending})</ArabicText>
            </TabsTrigger>
            <TabsTrigger value="available">
              <ArabicText>متاح ({stats.available})</ArabicText>
            </TabsTrigger>
            <TabsTrigger value="ready">
              <ArabicText>جاهز ({stats.ready})</ArabicText>
            </TabsTrigger>
            <TabsTrigger value="unavailable">
              <ArabicText>غير متاح ({stats.unavailable})</ArabicText>
            </TabsTrigger>
          </TabsList>
          
          {/* كل الطلبات */}
          <TabsContent value="all" className="space-y-4">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <ArabicText className="mt-2">جاري تحميل الطلبات...</ArabicText>
              </div>
            ) : orders.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <ArabicText className="text-gray-600">لا توجد طلبات</ArabicText>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {orders.map((order) => (
                  <Card key={order.order_id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm">
                          <ArabicText>{order.order_code}</ArabicText>
                        </CardTitle>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(order.order_status)}
                          <Badge variant={order.order_status === 'available' ? 'default' : 
                                         order.order_status === 'unavailable' ? 'destructive' : 'secondary'}>
                            {getResponseLabel(order.order_status)}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="space-y-3">
                      <div className="text-sm">
                        <p><strong>العميل:</strong> {order.customer_name}</p>
                        <p><strong>الهاتف:</strong> {order.customer_phone}</p>
                        <p><strong>المبلغ:</strong> {order.total_amount.toLocaleString()} د.ع</p>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => setSelectedOrder(order)}
                          className="flex-1"
                        >
                          <ArabicText>عرض التفاصيل</ArabicText>
                        </Button>
                      </div>
                      
                      {order.order_status === 'pending' && (
                        <div className="grid grid-cols-2 gap-2">
                          <Button 
                            size="sm"
                            onClick={() => handleStoreResponse(order.order_id, 'available')}
                            disabled={responding === order.order_id}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            {responding === order.order_id ? (
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                            ) : (
                              <ArabicText>متاح</ArabicText>
                            )}
                          </Button>
                          
                          <Button 
                            size="sm"
                            variant="destructive"
                            onClick={() => handleStoreResponse(order.order_id, 'unavailable')}
                            disabled={responding === order.order_id}
                          >
                            {responding === order.order_id ? (
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                            ) : (
                              <ArabicText>غير متاح</ArabicText>
                            )}
                          </Button>
                        </div>
                      )}
                      
                      {order.order_status === 'available' && (
                        <Button 
                          size="sm"
                          onClick={() => handleStoreResponse(order.order_id, 'ready')}
                          disabled={responding === order.order_id}
                          className="w-full bg-blue-600 hover:bg-blue-700"
                        >
                          {responding === order.order_id ? (
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                          ) : (
                            <ArabicText>جاهز للتسليم</ArabicText>
                          )}
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          
          {/* باقي التابات تعرض نفس البيانات لكن مفلترة */}
          {['pending', 'available', 'ready', 'unavailable'].map(status => (
            <TabsContent key={status} value={status} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {orders
                  .filter(order => order.order_status === status)
                  .map((order) => (
                    <Card key={order.order_id} className="hover:shadow-md transition-shadow">
                      {/* نفس محتوى الكارد السابق */}
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm">
                            <ArabicText>{order.order_code}</ArabicText>
                          </CardTitle>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(order.order_status)}
                            <Badge variant={order.order_status === 'available' ? 'default' : 
                                           order.order_status === 'unavailable' ? 'destructive' : 'secondary'}>
                              {getResponseLabel(order.order_status)}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      
                      <CardContent className="space-y-3">
                        <div className="text-sm">
                          <p><strong>العميل:</strong> {order.customer_name}</p>
                          <p><strong>الهاتف:</strong> {order.customer_phone}</p>
                          <p><strong>المبلغ:</strong> {order.total_amount.toLocaleString()} د.ع</p>
                        </div>
                        
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => setSelectedOrder(order)}
                          className="w-full"
                        >
                          <ArabicText>عرض التفاصيل</ArabicText>
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>

        {/* مودال تفاصيل الطلب */}
        {selectedOrder && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold">
                    <ArabicText>تفاصيل الطلب {selectedOrder.order_code}</ArabicText>
                  </h2>
                  <Button 
                    variant="outline" 
                    onClick={() => setSelectedOrder(null)}
                  >
                    <ArabicText>إغلاق</ArabicText>
                  </Button>
                </div>
                
                <EnhancedOrderDetails
                  orderId={selectedOrder.order_id}
                  userType="store"
                  storeId={storeId}
                />
              </div>
            </div>
          </div>
        )}

        {/* إشعارات أخطاء الاتصال */}
        {realtimeError && (
          <Alert>
            <Settings className="h-4 w-4" />
            <AlertDescription>
              <ArabicText>
                خطأ في الاتصال المباشر: {realtimeError}
              </ArabicText>
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
};

export default EnhancedStoreDashboard;
