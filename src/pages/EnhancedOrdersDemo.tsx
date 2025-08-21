import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeUpdates } from '@/hooks/useRealtimeUpdates';
import { EnhancedOrderDetails } from '@/components/orders/EnhancedOrderDetails';
import { EnhancedStoreResponsePanel } from '@/components/stores/EnhancedStoreResponsePanel';
import { getEnhancedOrders } from '@/services/enhancedOrderService';
import { Order, OrderUpdateMessage, NotificationUpdateMessage } from '@/types/order';
import { Package, Users, Bell, RefreshCw, Search } from 'lucide-react';

export default function EnhancedOrdersDemo() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationUpdateMessage[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [userRole, setUserRole] = useState<'admin' | 'store' | 'customer'>('admin');
  const [storeId, setStoreId] = useState('');
  const { toast } = useToast();

  // معالجة التحديثات المباشرة
  const handleOrderUpdate = (message: OrderUpdateMessage) => {
    console.log('📡 تحديث طلب مباشر:', message);
    
    setOrders(prev => prev.map(order => 
      order.id === message.payload.order_id 
        ? {
            ...order,
            order_status: message.payload.order_status || order.order_status,
            store_response_status: message.payload.store_response_status || order.store_response_status,
            canCustomerReject: message.payload.canCustomerReject ?? order.canCustomerReject,
            stores: message.payload.stores || order.stores,
            updated_at: message.payload.updated_at
          }
        : order
    ));

    toast({
      title: "تحديث مباشر ⚡",
      description: `تم تحديث الطلب #${message.payload.order_id.slice(0, 8)}`
    });
  };

  const handleNotificationUpdate = (message: NotificationUpdateMessage) => {
    console.log('📡 إشعار مباشر:', message);
    
    setNotifications(prev => [message, ...prev.slice(0, 9)]);
    
    toast({
      title: `إشعار جديد (${message.payload.type})`,
      description: message.payload.message
    });
  };

  // الاشتراك في القنوات المباشرة
  const { broadcastOrderUpdate, broadcastNotification } = useRealtimeUpdates({
    onOrderUpdate: handleOrderUpdate,
    onNotificationUpdate: handleNotificationUpdate,
    storeId: userRole === 'store' ? storeId : undefined
  });

  // جلب الطلبات
  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const result = await getEnhancedOrders({
        storeId: userRole === 'store' ? storeId : undefined
      });
      
      if (result.success && result.data) {
        setOrders(result.data);
      } else {
        toast({
          title: "خطأ في جلب الطلبات",
          description: result.error || "فشل في جلب قائمة الطلبات",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('خطأ في جلب الطلبات:', error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء جلب الطلبات",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [userRole, storeId]);

  // تصفية الطلبات بحسب البحث
  const filteredOrders = orders.filter(order => 
    order.order_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    order.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedOrder = selectedOrderId ? orders.find(o => o.id === selectedOrderId) : null;

  // دالة اختبار لإرسال تحديث مباشر
  const sendTestUpdate = async () => {
    if (!selectedOrderId) return;
    
    await broadcastOrderUpdate({
      order_id: selectedOrderId,
      order_status: 'preparing',
      updated_at: new Date().toISOString()
    });
  };

  // دالة اختبار لإرسال إشعار مباشر
  const sendTestNotification = async () => {
    await broadcastNotification({
      id: `test-${Date.now()}`,
      title: "إشعار تجريبي",
      message: "هذا إشعار تجريبي للتأكد من عمل النظام",
      type: userRole,
      created_at: new Date().toISOString()
    });
  };

  return (
    <div className="container mx-auto p-6 space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">النظام المحسن للطلبات</h1>
          <p className="text-gray-600">مع الرسائل المباشرة وردود المتاجر</p>
        </div>
        
        <div className="flex items-center gap-4">
          {/* تبديل نوع المستخدم */}
          <div className="flex items-center gap-2">
            <Label>نوع المستخدم:</Label>
            <select 
              value={userRole} 
              onChange={(e) => setUserRole(e.target.value as any)}
              className="border rounded px-2 py-1 text-sm"
            >
              <option value="admin">مدير</option>
              <option value="store">متجر</option>
              <option value="customer">زبون</option>
            </select>
          </div>

          {/* معرف المتجر للمتاجر */}
          {userRole === 'store' && (
            <div className="flex items-center gap-2">
              <Label>معرف المتجر:</Label>
              <Input 
                type="text" 
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                placeholder="أدخل معرف المتجر"
                className="w-32 text-sm"
              />
            </div>
          )}

          <Button onClick={fetchOrders} disabled={isLoading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            تحديث
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* قائمة الطلبات */}
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                الطلبات ({filteredOrders.length})
              </CardTitle>
              
              {/* شريط البحث */}
              <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="text"
                  placeholder="البحث في الطل��ات..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-10"
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-2 max-h-96 overflow-y-auto">
              {isLoading ? (
                <div className="text-center py-4">
                  <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <p className="text-sm text-gray-600">جارٍ التحميل...</p>
                </div>
              ) : filteredOrders.length === 0 ? (
                <p className="text-center py-4 text-gray-500">لا توجد طلبات</p>
              ) : (
                filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrderId(order.id)}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedOrderId === order.id 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-sm">
                        #{order.order_code || order.id.slice(0, 8)}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {order.order_status}
                      </Badge>
                    </div>
                    
                    <p className="text-xs text-gray-600 mb-1">{order.customer_name}</p>
                    <p className="text-xs text-gray-500">{order.total_amount?.toLocaleString()} ر.س</p>
                    
                    {/* مؤشرات خاصة */}
                    <div className="flex items-center gap-1 mt-2">
                      {order.canCustomerReject && (
                        <Badge variant="secondary" className="text-xs bg-yellow-100 text-yellow-800">
                          قابل للرفض
                        </Badge>
                      )}
                      {order.stores && order.stores.length > 0 && (
                        <Badge variant="outline" className="text-xs">
                          {order.stores.length} متجر
                        </Badge>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* الإشعارات المباشرة */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                الإشعارات المباشرة
                <Badge variant="outline">{notifications.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-64 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="text-center py-4 text-gray-500 text-sm">لا توجد إشعارات</p>
              ) : (
                notifications.map((notification, index) => (
                  <div
                    key={`${notification.payload.id}-${index}`}
                    className="p-2 bg-blue-50 border border-blue-200 rounded text-xs"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium">{notification.payload.title}</span>
                      <Badge variant="outline" className="text-xs">
                        {notification.payload.type}
                      </Badge>
                    </div>
                    <p className="text-gray-600">{notification.payload.message}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* أزرار اختبار */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">اختبار الرسائل المباشرة</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button 
                onClick={sendTestUpdate} 
                disabled={!selectedOrderId}
                size="sm" 
                className="w-full"
              >
                إرسال تحديث طلب
              </Button>
              <Button 
                onClick={sendTestNotification} 
                variant="outline" 
                size="sm" 
                className="w-full"
              >
                إرسال إشعار تجريبي
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* تفاصيل الطلب المحدد */}
        <div className="lg:col-span-2">
          {selectedOrder ? (
            <>
              {/* تفاصيل الطلب */}
              <EnhancedOrderDetails
                orderId={selectedOrder.id}
                initialOrder={selectedOrder}
                onOrderUpdate={(updatedOrder) => {
                  setOrders(prev => prev.map(o => 
                    o.id === updatedOrder.id ? updatedOrder : o
                  ));
                }}
                showCustomerActions={userRole === 'customer'}
                userRole={userRole}
                storeId={userRole === 'store' ? storeId : undefined}
              />

              {/* واجهة المتجر */}
              {userRole === 'store' && storeId && selectedOrder.order_status === 'assigned' && (
                <div className="mt-6">
                  <EnhancedStoreResponsePanel
                    order={selectedOrder}
                    storeId={storeId}
                    storeName={`متجر ${storeId}`}
                    onResponseSuccess={(orderId, responseType) => {
                      toast({
                        title: "تم إرسال الرد",
                        description: `تم ${responseType === 'available' ? 'تأكيد التوفر' : 'إبلاغ عدم التوفر'}`,
                      });
                      fetchOrders();
                    }}
                  />
                </div>
              )}
            </>
          ) : (
            <Card>
              <CardContent className="flex items-center justify-center h-96">
                <div className="text-center">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">اختر طلباً لعرض التفاصيل</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
