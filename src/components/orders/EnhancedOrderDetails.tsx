import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeUpdates } from '@/hooks/useRealtimeUpdates';
import { getEnhancedOrder } from '@/services/enhancedOrderService';
import { CustomerRejectButton } from './CustomerRejectButton';
import { EnhancedStoreResponses } from './EnhancedStoreResponses';
import { Order, OrderUpdateMessage, NotificationUpdateMessage } from '@/types/order';
import { Package, User, MapPin, Phone, MessageSquare, RefreshCw } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';

interface EnhancedOrderDetailsProps {
  orderId: string;
  initialOrder?: Order;
  onOrderUpdate?: (order: Order) => void;
  showCustomerActions?: boolean;
  userRole?: 'admin' | 'store' | 'customer';
  userId?: string;
  storeId?: string;
}

export function EnhancedOrderDetails({
  orderId,
  initialOrder,
  onOrderUpdate,
  showCustomerActions = false,
  userRole = 'admin',
  userId,
  storeId
}: EnhancedOrderDetailsProps) {
  const [order, setOrder] = useState<Order | null>(initialOrder || null);
  const [isLoading, setIsLoading] = useState(!initialOrder);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();

  // معالجة التحديثات المباشرة
  const handleOrderUpdate = (message: OrderUpdateMessage) => {
    if (message.payload.order_id === orderId) {
      console.log('📡 تحديث مباشر للطلب:', message.payload);
      
      setOrder(prev => {
        if (!prev) return prev;
        
        const updatedOrder = {
          ...prev,
          order_status: message.payload.order_status || prev.order_status,
          store_response_status: message.payload.store_response_status || prev.store_response_status,
          canCustomerReject: message.payload.canCustomerReject ?? prev.canCustomerReject,
          stores: message.payload.stores || prev.stores,
          updated_at: message.payload.updated_at
        };
        
        if (onOrderUpdate) {
          onOrderUpdate(updatedOrder);
        }
        
        return updatedOrder;
      });

      toast({
        title: "تحديث مباشر",
        description: "تم تحديث حالة الطلب"
      });
    }
  };

  const handleNotificationUpdate = (message: NotificationUpdateMessage) => {
    if (message.payload.order_id === orderId) {
      console.log('📡 إشعار مباشر للطلب:', message.payload);
      
      toast({
        title: message.payload.title,
        description: message.payload.message
      });
    }
  };

  // الاشتراك في القنوات المباشرة
  useRealtimeUpdates({
    onOrderUpdate: handleOrderUpdate,
    onNotificationUpdate: handleNotificationUpdate,
    userId,
    storeId
  });

  // جلب تفاصيل الطلب المحسنة
  const fetchOrderDetails = async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const result = await getEnhancedOrder(orderId);
      
      if (result.success && result.data) {
        setOrder(result.data);
        
        if (onOrderUpdate) {
          onOrderUpdate(result.data);
        }
      } else {
        toast({
          title: "خطأ في جلب البيانات",
          description: result.error || "فشل في جلب تفاصيل الطلب",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('خطأ في جلب تفاصيل الطلب:', error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء جلب تفاصيل الطلب",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (!order) {
      fetchOrderDetails();
    }
  }, [orderId]);

  const handleCustomerRejection = (rejectedOrderId: string) => {
    // إعادة جلب تفاصيل الطلب بعد الرفض
    fetchOrderDetails(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span>جارٍ تحميل تفاصيل الطلب...</span>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center p-8 text-gray-500">
        لم يتم العثور على تفاصيل الطلب
      </div>
    );
  }

  const getStatusBadge = (status: Order['order_status']) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-800', text: 'في الانتظار' },
      assigned: { color: 'bg-blue-100 text-blue-800', text: 'معين' },
      preparing: { color: 'bg-orange-100 text-orange-800', text: 'قيد التحضير' },
      ready: { color: 'bg-green-100 text-green-800', text: 'جاهز' },
      delivered: { color: 'bg-gray-100 text-gray-800', text: 'تم التوصيل' },
      cancelled: { color: 'bg-red-100 text-red-800', text: 'ملغي' },
      returned: { color: 'bg-gray-100 text-gray-800', text: 'مرتجع' },
      customer_rejected: { color: 'bg-purple-100 text-purple-800', text: 'مرفوض من الزبون' },
      rejected: { color: 'bg-red-100 text-red-800', text: 'مرفوض' }
    };

    const config = statusConfig[status] || statusConfig.pending;
    
    return (
      <Badge variant="secondary" className={config.color}>
        {config.text}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header مع معلومات ��ساسية */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Package className="w-5 h-5" />
              <span>طلب #{order.order_code || order.id.slice(0, 8)}</span>
              {getStatusBadge(order.order_status)}
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchOrderDetails(false)}
                disabled={isRefreshing}
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </Button>
              
              {showCustomerActions && (
                <CustomerRejectButton
                  order={order}
                  onRejectionSuccess={handleCustomerRejection}
                />
              )}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* معلومات أساسية */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-gray-500" />
                <span className="font-medium">معلومات العميل</span>
              </div>
              <div className="space-y-1 text-sm text-gray-600 pr-6">
                <p><strong>الاسم:</strong> {order.customer_name}</p>
                {order.customer_phone && (
                  <p className="flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {order.customer_phone}
                  </p>
                )}
                {order.customer_address && (
                  <p className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {order.customer_address}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-gray-500" />
                <span className="font-medium">تفاصيل الطلب</span>
              </div>
              <div className="space-y-1 text-sm text-gray-600 pr-6">
                <p><strong>المبلغ:</strong> {order.total_amount?.toLocaleString()} ر.س</p>
                <p><strong>تاريخ الإنشاء:</strong> {formatDistanceToNow(new Date(order.created_at), { addSuffix: true, locale: ar })}</p>
                {order.updated_at && (
                  <p><strong>آخر تحديث:</strong> {formatDistanceToNow(new Date(order.updated_at), { addSuffix: true, locale: ar })}</p>
                )}
              </div>
            </div>
          </div>

          {/* ملاحظات العميل */}
          {order.customer_notes && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <MessageSquare className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-blue-800 mb-1">ملاحظات العميل:</p>
                  <p className="text-sm text-blue-700">{order.customer_notes}</p>
                </div>
              </div>
            </div>
          )}

          {/* إشارة إمكانية رفض الزبون */}
          {order.canCustomerReject && order.order_status !== 'customer_rejected' && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
                <p className="text-sm text-yellow-800">
                  <strong>تنبيه:</strong> يمكن للزبون رفض هذا الطلب
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ردود المتاجر */}
      {order.stores && order.stores.length > 0 && (
        <EnhancedStoreResponses
          stores={order.stores}
          title="حالة المتاجر"
          showProducts={userRole === 'admin'}
        />
      )}

      {/* المنتجات */}
      {order.order_items && order.order_items.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">المنتجات المطلوبة</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {order.order_items.map((item, index) => (
                <div
                  key={item.id || index}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.product_name}</p>
                    <p className="text-xs text-gray-600">الكمية: {item.quantity}</p>
                  </div>
                  <div className="text-left">
                    {item.price_sar && (
                      <p className="text-sm font-medium">{item.price_sar.toLocaleString()} ر.س</p>
                    )}
                    {item.discounted_price && item.discounted_price !== item.price_sar && (
                      <p className="text-xs text-green-600">
                        بعد الخصم: {item.discounted_price.toLocaleString()} ر.س
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
