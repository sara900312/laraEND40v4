/**
 * Enhanced Edge Function Example Page
 * مثال كامل لاستخدام الخدمة المحسنة للـ Edge Function
 */

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
  Loader2, 
  Search, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Store, 
  User,
  Shield,
  Zap,
  Phone
} from 'lucide-react';

// استيراد الخدمة الجديد��
import {
  fetchOrder,
  respondOrder,
  getOrderWithErrorHandling,
  respondOrderWithItems,
  customerRejectOrder,
  getStoreOrders,
  getAdminOrders,
  testEdgeFunctionConnection,
  OrderDetails
} from '@/services/enhancedGetOrderService';

export default function EnhancedEdgeFunctionExample() {
  // States
  const [loading, setLoading] = useState<string | null>(null);
  const [orderId, setOrderId] = useState('');
  const [storeId, setStoreId] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [responseMessage, setResponseMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [connectionStatus, setConnectionStatus] = useState<{
    success: boolean;
    message: string;
    latency?: number;
  } | null>(null);
  const [storeOrders, setStoreOrders] = useState<OrderDetails[]>([]);
  const [adminOrders, setAdminOrders] = useState<OrderDetails[]>([]);

  // Helper functions
  const setLoadingState = (state: string | null) => {
    setLoading(state);
    setResponseMessage('');
    setErrorMessage('');
  };

  const showSuccess = (message: string) => {
    setResponseMessage(message);
    setErrorMessage('');
    setLoading(null);
  };

  const showError = (message: string) => {
    setErrorMessage(message);
    setResponseMessage('');
    setLoading(null);
  };

  // 1️⃣ جلب تفاصيل الطلب
  const handleFetchOrder = async () => {
    if (!orderId.trim()) {
      showError('يرجى إدخال رقم الطلب');
      return;
    }

    setLoadingState('fetch-order');
    try {
      const order = await fetchOrder(orderId.trim(), false, storeId || undefined);
      if (order) {
        setOrderDetails(order);
        showSuccess('تم جلب تفاصيل الطلب بنجاح');
      } else {
        showError('لم يتم العثور على الطلب');
      }
    } catch (error: any) {
      showError(`خطأ في جلب الطلب: ${error.message}`);
    }
  };

  // 2️⃣ جلب الطلب كمدير
  const handleFetchOrderAsAdmin = async () => {
    if (!orderId.trim()) {
      showError('يرجى إدخال رقم الطلب');
      return;
    }

    setLoadingState('fetch-admin');
    try {
      const order = await fetchOrder(orderId.trim(), true);
      if (order) {
        setOrderDetails(order);
        showSuccess('تم جلب تفاصيل الطلب كمدير');
      } else {
        showError('لم يتم العثور على الطلب');
      }
    } catch (error: any) {
      showError(`خطأ في جلب الطلب: ${error.message}`);
    }
  };

  // 3️⃣ رد المتجر - متوفر
  const handleStoreAvailable = async () => {
    if (!orderId.trim() || !storeId.trim()) {
      showError('يرجى إدخال رقم الطلب ورقم المتجر');
      return;
    }

    setLoadingState('store-available');
    try {
      const result = await respondOrder(orderId.trim(), 'available', storeId.trim());
      if (result.success) {
        showSuccess(result.message || 'تم تأكيد توفر الطلب');
      } else {
        showError(result.error || 'فشل في تأكيد التوفر');
      }
    } catch (error: any) {
      showError(`خطأ في الرد: ${error.message}`);
    }
  };

  // 4️⃣ رد المتجر - غير متوفر
  const handleStoreUnavailable = async () => {
    if (!orderId.trim() || !storeId.trim()) {
      showError('يرجى إدخال رقم الطلب ورقم المتجر');
      return;
    }

    setLoadingState('store-unavailable');
    try {
      const result = await respondOrder(orderId.trim(), 'unavailable', storeId.trim());
      if (result.success) {
        showSuccess(result.message || 'تم تأكيد عدم التوفر');
      } else {
        showError(result.error || '��شل في تأكيد عدم التوفر');
      }
    } catch (error: any) {
      showError(`خطأ في الرد: ${error.message}`);
    }
  };

  // 5️⃣ رفض الزبون
  const handleCustomerReject = async () => {
    if (!orderId.trim()) {
      showError('يرجى إدخال رقم الطلب');
      return;
    }

    setLoadingState('customer-reject');
    try {
      const result = await customerRejectOrder(
        orderId.trim(), 
        customerPhone || undefined,
        'رفض العميل للطلب'
      );
      if (result.success) {
        showSuccess(result.message || 'تم رفض الطلب بنجاح');
      } else {
        showError(result.error || 'فشل في رفض الطلب');
      }
    } catch (error: any) {
      showError(`خطأ في الرفض: ${error.message}`);
    }
  };

  // 6️⃣ جلب طلبات المتجر
  const handleGetStoreOrders = async () => {
    if (!storeId.trim()) {
      showError('يرجى إدخال رقم المتجر');
      return;
    }

    setLoadingState('store-orders');
    try {
      const orders = await getStoreOrders(storeId.trim());
      setStoreOrders(orders);
      showSuccess(`تم جلب ${orders.length} طلب للمتجر`);
    } catch (error: any) {
      showError(`خطأ في ج��ب طلبات المتجر: ${error.message}`);
    }
  };

  // 7️⃣ جلب جميع الطلبات للمدير
  const handleGetAdminOrders = async () => {
    setLoadingState('admin-orders');
    try {
      const orders = await getAdminOrders();
      setAdminOrders(orders);
      showSuccess(`تم جلب ${orders.length} طلب للمدير`);
    } catch (error: any) {
      showError(`خطأ في جلب طلبات المدير: ${error.message}`);
    }
  };

  // 8️⃣ اختبار الاتصال
  const handleTestConnection = async () => {
    setLoadingState('test-connection');
    try {
      const result = await testEdgeFunctionConnection();
      setConnectionStatus(result);
      if (result.success) {
        showSuccess(result.message);
      } else {
        showError(result.message);
      }
    } catch (error: any) {
      showError(`خطأ في اختبار الاتصال: ${error.message}`);
    }
  };

  // 9️⃣ جلب الطلب مع معالجة الأخطاء
  const handleGetOrderSafe = async () => {
    if (!orderId.trim()) {
      showError('يرجى إدخال رقم الطلب');
      return;
    }

    setLoadingState('safe-fetch');
    try {
      const result = await getOrderWithErrorHandling(orderId.trim(), {
        storeId: storeId || undefined,
        adminMode: false,
        retryCount: 3
      });
      
      if (result.order) {
        setOrderDetails(result.order);
        showSuccess('تم جلب الطلب بنجاح مع إعادة المحاولة');
      } else {
        showError(result.error || 'فشل في جلب الطلب');
      }
    } catch (error: any) {
      showError(`خطأ في جلب الطلب: ${error.message}`);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6" dir="rtl">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">🚀 Enhanced Edge Function Example</h1>
        <p className="text-muted-foreground">
          مثال كامل للتعامل مع Edge Function بدون مشاكل CORS أو Authorization
        </p>
      </div>

      {/* Status Messages */}
      {responseMessage && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">{responseMessage}</AlertDescription>
        </Alert>
      )}

      {errorMessage && (
        <Alert className="border-red-200 bg-red-50">
          <XCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">{errorMessage}</AlertDescription>
        </Alert>
      )}

      {/* Connection Status */}
      {connectionStatus && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              حالة الاتصال
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Badge variant={connectionStatus.success ? "default" : "destructive"}>
                {connectionStatus.success ? 'متصل' : 'غير متصل'}
              </Badge>
              <span>{connectionStatus.message}</span>
              {connectionStatus.latency && (
                <Badge variant="outline">{connectionStatus.latency}ms</Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Input Fields */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">رقم الطلب</label>
          <Input
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="أدخل رقم الطلب"
            className="text-left"
            dir="ltr"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">رقم المتجر (اختياري)</label>
          <Input
            value={storeId}
            onChange={(e) => setStoreId(e.target.value)}
            placeholder="أدخل رقم المتجر"
            className="text-left"
            dir="ltr"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">رقم هاتف العميل (اختياري)</label>
          <Input
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="أدخل رقم الهاتف"
            className="text-left"
            dir="ltr"
          />
        </div>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        
        {/* 1. اختبار الاتصال */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              اختبار الاتصال
            </CardTitle>
            <CardDescription>اختبار الاتصال بالـ Edge Function</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleTestConnection}
              disabled={loading === 'test-connection'}
              className="w-full"
              variant="outline"
            >
              {loading === 'test-connection' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  جاري الاختبار...
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 ml-2" />
                  اختبار الاتصال
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* 2. جلب الطلب */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              جلب الطلب
            </CardTitle>
            <CardDescription>جلب تفاصيل طلب معين</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              onClick={handleFetchOrder}
              disabled={loading === 'fetch-order'}
              className="w-full"
              size="sm"
            >
              {loading === 'fetch-order' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  جاري الجلب...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4 ml-2" />
                  جلب كمتجر
                </>
              )}
            </Button>
            <Button
              onClick={handleFetchOrderAsAdmin}
              disabled={loading === 'fetch-admin'}
              className="w-full"
              size="sm"
              variant="outline"
            >
              {loading === 'fetch-admin' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  جاري الجلب...
                </>
              ) : (
                <>
                  <Shield className="h-4 w-4 ml-2" />
                  جلب كمدير
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* 3. جلب آمن مع إعادة المحاولة */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              جلب آمن
            </CardTitle>
            <CardDescription>جلب مع إعادة المحاولة عند الفشل</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleGetOrderSafe}
              disabled={loading === 'safe-fetch'}
              className="w-full"
            >
              {loading === 'safe-fetch' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  جاري الجلب...
                </>
              ) : (
                <>
                  <Shield className="h-4 w-4 ml-2" />
                  جلب آمن
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* 4. رد المتجر - متوفر */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              متوفر
            </CardTitle>
            <CardDescription>تأكيد توفر الطلب في المتجر</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleStoreAvailable}
              disabled={loading === 'store-available'}
              className="w-full"
              variant="default"
            >
              {loading === 'store-available' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  جاري الإرسال...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 ml-2" />
                  تأكيد التوفر
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* 5. رد المتجر - غير متوفر */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-600" />
              غير متوفر
            </CardTitle>
            <CardDescription>تأكيد عدم توفر الطلب</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleStoreUnavailable}
              disabled={loading === 'store-unavailable'}
              className="w-full"
              variant="destructive"
            >
              {loading === 'store-unavailable' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  جاري الإرسال...
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 ml-2" />
                  تأكيد عدم التوفر
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* 6. رفض العميل */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-orange-600" />
              رفض العميل
            </CardTitle>
            <CardDescription>رفض الطلب من قبل العميل</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleCustomerReject}
              disabled={loading === 'customer-reject'}
              className="w-full"
              variant="outline"
            >
              {loading === 'customer-reject' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  جاري الرفض...
                </>
              ) : (
                <>
                  <User className="h-4 w-4 ml-2" />
                  رفض الطلب
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* 7. طلبات المتجر */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="h-5 w-5" />
              طلبات المتجر
            </CardTitle>
            <CardDescription>جلب جميع طلبات متجر معين</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleGetStoreOrders}
              disabled={loading === 'store-orders'}
              className="w-full"
            >
              {loading === 'store-orders' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  جاري الجلب...
                </>
              ) : (
                <>
                  <Store className="h-4 w-4 ml-2" />
                  جلب طلبات المتجر ({storeOrders.length})
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* 8. طلبات المدير */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              طلبات المدير
            </CardTitle>
            <CardDescription>جلب جميع الطلبات للمدير</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={handleGetAdminOrders}
              disabled={loading === 'admin-orders'}
              className="w-full"
            >
              {loading === 'admin-orders' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  جاري الجلب...
                </>
              ) : (
                <>
                  <Shield className="h-4 w-4 ml-2" />
                  جلب طلبات المدير ({adminOrders.length})
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Order Details Display */}
      {orderDetails && (
        <Card>
          <CardHeader>
            <CardTitle>تفاصيل الطلب</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div><strong>رقم الطلب:</strong> {orderDetails.order_id}</div>
                <div><strong>كود الطلب:</strong> {orderDetails.order_code}</div>
                <div><strong>اسم العميل:</strong> {orderDetails.customer_name}</div>
                <div><strong>هاتف العميل:</strong> {orderDetails.customer_phone}</div>
                <div><strong>عنوان العميل:</strong> {orderDetails.customer_address}</div>
              </div>
              <div className="space-y-2">
                <div><strong>حالة الطلب:</strong> 
                  <Badge className="mr-2">{orderDetails.order_status}</Badge>
                </div>
                <div><strong>المبلغ الإجمالي:</strong> {orderDetails.total_amount} ريال</div>
                <div><strong>تاريخ الإنشاء:</strong> {new Date(orderDetails.created_at).toLocaleString('ar-SA')}</div>
                <div><strong>يمكن للعميل الرفض:</strong> {orderDetails.can_customer_reject ? 'نعم' : 'لا'}</div>
              </div>
            </div>
            
            {orderDetails.items && orderDetails.items.length > 0 && (
              <div className="mt-4">
                <h4 className="font-semibold mb-2">أصناف الطلب:</h4>
                <div className="space-y-2">
                  {orderDetails.items.map((item, index) => (
                    <div key={index} className="bg-gray-50 p-3 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span>{item.product_name}</span>
                        <div className="text-left">
                          <Badge variant="outline">{item.quantity}</Badge>
                          <span className="mr-2">{item.price} ري��ل</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Code Examples */}
      <Card>
        <CardHeader>
          <CardTitle>أمثلة الكود</CardTitle>
          <CardDescription>كيفية استخدام الدوال في مشروعك</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">1️⃣ جلب تفاصيل الطلب:</h4>
              <pre className="bg-gray-100 p-3 rounded-lg text-sm overflow-x-auto">
{`// جلب الطلب كمتجر
const order = await fetchOrder('ORDER_ID_HERE', false, 'YOUR_STORE_ID');

// جلب الطلب كمدير
const adminOrder = await fetchOrder('ORDER_ID_HERE', true);`}
              </pre>
            </div>
            
            <div>
              <h4 className="font-semibold mb-2">2️⃣ رد المتجر على الطلب:</h4>
              <pre className="bg-gray-100 p-3 rounded-lg text-sm overflow-x-auto">
{`// تأكيد التوفر
const result = await respondOrder('ORDER_ID_HERE', 'available', 'YOUR_STORE_ID');

// ت��كيد عدم التوفر
const result = await respondOrder('ORDER_ID_HERE', 'unavailable', 'YOUR_STORE_ID');`}
              </pre>
            </div>
            
            <div>
              <h4 className="font-semibold mb-2">3️⃣ رفض العميل للطلب:</h4>
              <pre className="bg-gray-100 p-3 rounded-lg text-sm overflow-x-auto">
{`// رفض الطلب من الزبون
const result = await customerRejectOrder('ORDER_ID_HERE', 'CUSTOMER_PHONE', 'السبب');`}
              </pre>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
