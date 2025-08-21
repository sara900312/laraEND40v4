import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, XCircle, Clock, Store, User, Phone, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { getOrderDetails, submitStoreResponse, submitCustomerRejection, OrderDetails } from '@/services/getOrderService';
import { useRealtimeNotifications } from '@/hooks/useNotifications';

interface OrderResponseHandlerProps {
  orderId: string;
  storeId?: string;
  userType: 'admin' | 'store' | 'customer';
  className?: string;
}

export function OrderResponseHandler({ 
  orderId, 
  storeId, 
  userType, 
  className 
}: OrderResponseHandlerProps) {
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState(false);

  // تحديث البيانات عند تلقي إشعارات realtime
  useRealtimeNotifications(
    (payload) => {
      if (payload.order_id === orderId) {
        console.log('Order update received:', payload);
        fetchOrderDetails();
      }
    },
    (payload) => {
      console.log('Notification update received:', payload);
    }
  );

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      console.log(`🔄 Fetching order details for orderId: ${orderId}, storeId: ${storeId}`);

      const details = await getOrderDetails(orderId, {
        storeId: storeId,
        adminMode: !storeId // If no storeId, assume admin mode
      });

      setOrderDetails(details);
      console.log(`✅ Order details fetched successfully:`, details);
    } catch (error) {
      console.error('❌ Error fetching order details:', error);
      const errorMessage = error instanceof Error ? error.message : 'خطأ في جلب تفاصيل الطلب';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId, storeId]);

  const handleStoreResponse = async (responseType: 'available' | 'unavailable') => {
    if (!orderDetails || !storeId) return;

    try {
      setResponding(true);
      console.log(`🔄 Submitting store response: ${responseType} for order ${orderId} from store ${storeId}`);

      const request = {
        order_id: orderId,
        store_id: storeId,
        response_type: responseType,
        items: orderDetails.items || [],
        notes: '',
        estimated_delivery_time: undefined
      };

      const success = await submitStoreResponse(request);
      if (success) {
        const successMessage = responseType === 'available'
          ? 'تم تأكيد توفر المنتجات'
          : 'تم الإبلاغ عن عدم التوفر';
        toast.success(successMessage);
        await fetchOrderDetails(); // تحديث البيانات
      } else {
        toast.error('فشل في إرسال الرد');
      }
    } catch (error) {
      console.error('❌ Error submitting store response:', error);
      const errorMessage = error instanceof Error ? error.message : 'خطأ في إرسال الرد';
      toast.error(errorMessage);
    } finally {
      setResponding(false);
    }
  };

  const handleCustomerRejection = async () => {
    if (!orderDetails) return;

    try {
      setResponding(true);
      const success = await submitCustomerRejection(orderId);
      if (success) {
        toast.success('تم رفض الطلب بنجاح');
        await fetchOrderDetails(); // تحديث البيانات
      } else {
        toast.error('فشل في رفض الطلب');
      }
    } catch (error) {
      toast.error('خطأ في رفض الطلب');
    } finally {
      setResponding(false);
    }
  };

  const getStatusBadge = (responseType: string) => {
    switch (responseType) {
      case 'available':
        return <Badge variant="secondary" className="text-green-600"><CheckCircle className="w-3 h-3 mr-1" />متوفر</Badge>;
      case 'unavailable':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />غير متوفر</Badge>;
      case 'customer_rejected':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />مرفوض من العميل</Badge>;
      default:
        return <Badge variant="outline"><Clock className="w-3 h-3 mr-1" />في الانتظار</Badge>;
    }
  };

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="text-center">جار تحميل تفاصيل الطلب...</div>
        </CardContent>
      </Card>
    );
  }

  if (!orderDetails) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">لم يتم العثور على تفاصيل الطلب</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* معلومات الطلب الأساسية */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            تفاصيل الطلب - {orderDetails.order_code}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="font-medium">معلومات العميل</p>
              <div className="text-sm space-y-1">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  {orderDetails.customer_name}
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  {orderDetails.customer_phone}
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  {orderDetails.customer_address}, {orderDetails.customer_city}
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <p className="font-medium">معلومات الطلب</p>
              <div className="text-sm space-y-1">
                <p>الإجمالي: {orderDetails.total_amount} ريال</p>
                <p>الحالة: {orderDetails.order_status}</p>
                <p>التاريخ: {new Date(orderDetails.created_at).toLocaleDateString('ar-SA')}</p>
              </div>
            </div>
          </div>
          
          {orderDetails.order_details && (
            <div>
              <p className="font-medium mb-2">ملاحظات الطلب</p>
              <p className="text-sm text-muted-foreground bg-muted p-3 rounded">
                {orderDetails.order_details}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* عناصر الطلب */}
      <Card>
        <CardHeader>
          <CardTitle>عناصر الطلب</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {orderDetails.items.map((item, index) => (
              <div key={index} className="flex justify-between items-center p-2 border rounded">
                <div>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-muted-foreground">الكمية: {item.quantity}</p>
                </div>
                <p className="font-medium">{item.price * item.quantity} ريال</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ردود المتاجر */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="w-5 h-5" />
            ردود المتاجر
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {orderDetails.stores.map((store, index) => (
              <div key={index} className="flex justify-between items-center p-3 border rounded">
                <div>
                  <p className="font-medium">{store.store_name}</p>
                  {store.response_date && (
                    <p className="text-sm text-muted-foreground">
                      {new Date(store.response_date).toLocaleString('ar-SA')}
                    </p>
                  )}
                </div>
                {getStatusBadge(store.response_type)}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* أزرار الاستجابة */}
      {userType === 'store' && storeId && (
        <Card>
          <CardHeader>
            <CardTitle>رد المتجر</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Button
                onClick={() => handleStoreResponse('available')}
                disabled={responding}
                className="bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                متوفر
              </Button>
              <Button
                onClick={() => handleStoreResponse('unavailable')}
                disabled={responding}
                variant="destructive"
              >
                <XCircle className="w-4 h-4 mr-2" />
                غير متوفر
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* رفض العميل */}
      {userType === 'customer' && orderDetails.can_customer_reject && (
        <Card>
          <CardHeader>
            <CardTitle>خيارات العميل</CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleCustomerRejection}
              disabled={responding}
              variant="destructive"
            >
              <XCircle className="w-4 h-4 mr-2" />
              رفض الطلب
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
