/**
 * صفحة اختبار زر المرتجع للمتاجر
 * Test Store Return Button Page
 */

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';

interface MockOrder {
  order_id: string;
  order_code: string;
  customer_name: string;
  order_status: string;
  store_response_status?: string;
  total_amount: number;
}

export default function TestStoreReturnButton() {
  const [mockOrders, setMockOrders] = useState<MockOrder[]>([
    {
      order_id: '1',
      order_code: 'ORD-001',
      customer_name: 'أحمد محمد',
      order_status: 'assigned',
      store_response_status: undefined, // لم يضغط على متوفر بعد
      total_amount: 50000
    },
    {
      order_id: '2',
      order_code: 'ORD-002',
      customer_name: 'فاطمة علي',
      order_status: 'assigned',
      store_response_status: 'available', // ضغط على متوفر
      total_amount: 75000
    },
    {
      order_id: '3',
      order_code: 'ORD-003',
      customer_name: 'سارة أحمد',
      order_status: 'assigned',
      store_response_status: 'unavailable', // ضغط على غير متوفر
      total_amount: 30000
    }
  ]);

  const [statusMessage, setStatusMessage] = useState<string>('');

  const handleStoreResponse = (orderId: string, responseStatus: string) => {
    setMockOrders(prev => 
      prev.map(order => 
        order.order_id === orderId 
          ? { ...order, store_response_status: responseStatus }
          : order
      )
    );
    setStatusMessage(`تم تحديث حالة الطلب ${orderId} إلى: ${responseStatus}`);
  };

  const handleStatusUpdate = (orderId: string, newStatus: string) => {
    const order = mockOrders.find(o => o.order_id === orderId);
    
    if (!order) return;

    // نفس منطق StoreDashboard
    if ((newStatus === 'delivered' || newStatus === 'returned') && order.store_response_status !== 'available') {
      setStatusMessage(`❌ خطأ: يجب تأكيد توفر المنتج أولاً قبل تحديد حالة ${newStatus === 'delivered' ? 'التسليم' : 'الإرجاع'}`);
      return;
    }

    setMockOrders(prev => 
      prev.map(o => 
        o.order_id === orderId 
          ? { ...o, order_status: newStatus }
          : o
      )
    );
    setStatusMessage(`✅ تم تحديث حالة الطلب ${orderId} إلى: ${newStatus}`);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'assigned':
        return <Badge variant="secondary">معين</Badge>;
      case 'delivered':
        return <Badge className="bg-green-100 text-green-800">مسلم</Badge>;
      case 'returned':
        return <Badge className="bg-red-100 text-red-800">مرتجع</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getResponseBadge = (responseStatus?: string) => {
    if (!responseStatus) {
      return <Badge variant="outline">لم يرد بعد</Badge>;
    }
    
    switch (responseStatus) {
      case 'available':
        return <Badge className="bg-green-100 text-green-800">✅ متوفر</Badge>;
      case 'unavailable':
        return <Badge className="bg-red-100 text-red-800">❌ غير متوفر</Badge>;
      default:
        return <Badge variant="outline">{responseStatus}</Badge>;
    }
  };

  const isDeliveryDisabled = (order: MockOrder) => {
    return order.store_response_status !== 'available';
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6" dir="rtl">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">🧪 اختبار زر المرتجع للمتاجر</h1>
        <p className="text-muted-foreground">
          اختبار أن زر "مرتجع" يعمل فقط بعد الضغط على "متوفر"
        </p>
      </div>

      {/* رسالة الحالة */}
      {statusMessage && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{statusMessage}</AlertDescription>
        </Alert>
      )}

      {/* شرح الاختبار */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            قواعد الاختبار
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <span><strong>قبل الضغط على "متوفر":</strong> أزرار "مسلم" و "مرتجع" غير مفعلة</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span><strong>بعد الضغط على "متوفر":</strong> أزرار "مسلم" و "مرتجع" مفعلة</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
              <span><strong>بعد الضغط على "غير متوفر":</strong> أزرار "مسلم" و "مرتجع" غير مفعلة</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* قائمة الطلبات التجريبية */}
      <div className="grid gap-4">
        {mockOrders.map((order) => (
          <Card key={order.order_id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">{order.order_code}</CardTitle>
                  <CardDescription>{order.customer_name}</CardDescription>
                </div>
                <div className="text-left">
                  <div className="font-semibold">{order.total_amount.toLocaleString()} دينار</div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              
              {/* حالات الطلب */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm font-medium">حالة الطلب:</span>
                  <div className="mt-1">{getStatusBadge(order.order_status)}</div>
                </div>
                <div>
                  <span className="text-sm font-medium">رد المتجر:</span>
                  <div className="mt-1">{getResponseBadge(order.store_response_status)}</div>
                </div>
              </div>

              {/* أزرار رد المتجر */}
              <div className="space-y-2">
                <span className="text-sm font-medium">رد المتجر على الطلب:</span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleStoreResponse(order.order_id, 'available')}
                    disabled={order.store_response_status === 'available'}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    ✅ متوفر
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleStoreResponse(order.order_id, 'unavailable')}
                    disabled={order.store_response_status === 'unavailable'}
                  >
                    ❌ غير متوفر
                  </Button>
                </div>
              </div>

              {/* تحديث حالة الطلب */}
              <div className="space-y-2">
                <span className="text-sm font-medium">تحديث حالة الطلب:</span>
                <Select
                  value={order.order_status}
                  onValueChange={(newStatus) => handleStatusUpdate(order.order_id, newStatus)}
                  disabled={order.order_status === 'delivered' || order.order_status === 'returned'}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="assigned">معين</SelectItem>
                    <SelectItem
                      value="delivered"
                      disabled={isDeliveryDisabled(order)}
                    >
                      مسلم
                    </SelectItem>
                    <SelectItem
                      value="returned"
                      disabled={isDeliveryDisabled(order)}
                    >
                      مرتجع
                    </SelectItem>
                  </SelectContent>
                </Select>
                
                {isDeliveryDisabled(order) && order.order_status === 'assigned' && (
                  <div className="text-xs text-amber-600">
                    أكد توفر المنتج أولاً لتفعيل خيارات التسليم والإرجاع
                  </div>
                )}
              </div>

              {/* مؤشر الحالة */}
              <div className="flex items-center gap-2 p-2 rounded-lg border">
                {order.store_response_status === 'available' ? (
                  <>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-green-600 text-sm">جاهز للتسليم أو الإرجاع</span>
                  </>
                ) : order.store_response_status === 'unavailable' ? (
                  <>
                    <XCircle className="h-4 w-4 text-red-600" />
                    <span className="text-red-600 text-sm">غير متوفر - لا يمكن تسليمه أو إرجاعه</span>
                  </>
                ) : (
                  <>
                    <Clock className="h-4 w-4 text-amber-600" />
                    <span className="text-amber-600 text-sm">في انتظار رد المتجر على التوفر</span>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ملخص النتائج */}
      <Card>
        <CardHeader>
          <CardTitle>ملخص الاختبار</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div>
              📋 <strong>عدد الطلبات:</strong> {mockOrders.length}
            </div>
            <div>
              ✅ <strong>متوفرة:</strong> {mockOrders.filter(o => o.store_response_status === 'available').length}
            </div>
            <div>
              ❌ <strong>غير متوفرة:</strong> {mockOrders.filter(o => o.store_response_status === 'unavailable').length}
            </div>
            <div>
              ⏳ <strong>لم يرد بعد:</strong> {mockOrders.filter(o => !o.store_response_status).length}
            </div>
            <div>
              🚚 <strong>مسلمة:</strong> {mockOrders.filter(o => o.order_status === 'delivered').length}
            </div>
            <div>
              🔁 <strong>مرتجعة:</strong> {mockOrders.filter(o => o.order_status === 'returned').length}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* زر إعادة تعيين */}
      <div className="text-center">
        <Button
          onClick={() => window.location.reload()}
          variant="outline"
        >
          إعادة تعيين الاختبار
        </Button>
      </div>
    </div>
  );
}
