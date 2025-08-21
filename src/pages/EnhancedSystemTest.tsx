import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArabicText } from '@/components/ui/arabic-text';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Wifi,
  WifiOff,
  Bell,
  Database,
  Server,
  Smartphone,
  Settings,
  PlayCircle,
  RefreshCw
} from 'lucide-react';
import { 
  getOrderDetails,
  getStoreOrders,
  getAdminOrders,
  submitStoreResponse
} from '@/services/getOrderService';
import { useEnhancedRealtime } from '@/hooks/useEnhancedRealtime';
import NotificationSubscriptionService from '@/services/notificationSubscriptionService';
import { toast } from 'sonner';

interface TestResult {
  name: string;
  status: 'pending' | 'success' | 'error' | 'warning';
  message: string;
  details?: string;
  timestamp: string;
}

export const EnhancedSystemTest: React.FC = () => {
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [testing, setTesting] = useState(false);
  const [selectedUserType, setSelectedUserType] = useState<'admin' | 'store' | 'customer'>('admin');

  // نظام الإشعارات المباشرة للاختبار
  const {
    isConnected: realtimeConnected,
    isConnecting: realtimeConnecting,
    error: realtimeError,
    lastUpdate,
    lastNotification,
    connect: connectRealtime,
    disconnect: disconnectRealtime,
    sendOrderUpdate,
    sendNotification
  } = useEnhancedRealtime({
    userType: selectedUserType,
    storeId: 'test-store-123',
    customerPhone: '+964123456789',
    autoConnect: false,
    showToastNotifications: true,
    onOrderUpdate: (update) => {
      addTestResult('إشعار طلب مستلم', 'success', `تم استلام تحديث للطلب: ${update.order_id}`);
    },
    onNotification: (notification) => {
      addTestResult('إشعار مستلم', 'success', `تم استلام إشعار: ${notification.title}`);
    }
  });

  // إضافة نتيجة اختبار
  const addTestResult = (name: string, status: TestResult['status'], message: string, details?: string) => {
    const result: TestResult = {
      name,
      status,
      message,
      details,
      timestamp: new Date().toLocaleTimeString('ar-IQ')
    };
    
    setTestResults(prev => [result, ...prev]);
    console.log('🧪 Test Result:', result);
  };

  // مسح نتائج الاختبار
  const clearResults = () => {
    setTestResults([]);
  };

  // اختبار الاتصال بقاعدة البيانات
  const testDatabaseConnection = async () => {
    addTestResult('اختبار قاعدة البيانات', 'pending', 'جاري اختبار الاتصال...');
    
    try {
      // محاولة جلب طلب تجريبي
      const testOrder = await getOrderDetails('test-order-123', { adminMode: true });
      
      if (testOrder) {
        addTestResult('اختبار قاعدة البيانات', 'success', 'تم الاتصال بقاعدة البيانات بنجاح');
      } else {
        addTestResult('اختبار قاعدة البيانات', 'warning', 'الاتصال ناجح لكن لم يتم العثور على بيانات اختبار');
      }
    } catch (error: any) {
      addTestResult('اختبار قاعدة البيانات', 'error', 'فشل في الاتصال بقاعدة البيانات', error.message);
    }
  };

  // اختبار Edge Functions
  const testEdgeFunctions = async () => {
    addTestResult('اختبار Edge Functions', 'pending', 'جاري اختبار الدوال...');
    
    try {
      // اختبار get-order
      const adminOrders = await getAdminOrders();
      addTestResult('اختبار get-order', 'success', `تم جلب ${adminOrders.length} طلبات من المدير`);
      
      // اختبار store-orders
      const storeOrders = await getStoreOrders('test-store-123');
      addTestResult('اختبار store-orders', 'success', `تم جلب ${storeOrders.length} طلبات للمتجر`);
      
    } catch (error: any) {
      addTestResult('اختبار Edge Functions', 'error', 'فشل في اختبار Edge Functions', error.message);
    }
  };

  // اختبار الإشعارات المباشرة
  const testRealtimeNotifications = async () => {
    addTestResult('اختبار الإشعارات المباشرة', 'pending', 'جاري اختبار النظام...');
    
    try {
      // الاتصال با��نظام
      await connectRealtime();
      
      if (realtimeConnected) {
        addTestResult('اختبار الإشعارات المباشرة', 'success', 'تم الاتصال بنظام الإشعارات المباشرة');
        
        // إرسال اختبار تحديث طلب
        setTimeout(async () => {
          const testUpdate = {
            order_id: 'test-order-123',
            order_status: 'available',
            store_id: 'test-store-123',
            store_name: 'متجر اختبار',
            customer_phone: '+964123456789',
            customer_name: 'عميل اختبار',
            updated_at: new Date().toISOString(),
            message: 'اختبار تحديث الطلب'
          };
          
          const sent = await sendOrderUpdate(testUpdate);
          if (sent) {
            addTestResult('إرسال تحديث طلب', 'success', 'تم إرسال تحديث طلب تجريبي');
          } else {
            addTestResult('إرسال تحديث طلب', 'error', 'فشل في إرسال تحديث الطلب');
          }
        }, 2000);
        
      } else {
        addTestResult('اختبار الإشعارات المباشرة', 'error', 'فشل في الاتصال بنظام الإشعارات المباشرة');
      }
    } catch (error: any) {
      addTestResult('اختبار الإشعارات المباشرة', 'error', 'خطأ في اختبار الإشعارات المباشرة', error.message);
    }
  };

  // اختبار Push Notifications
  const testPushNotifications = async () => {
    addTestResult('اختبار Push Notifications', 'pending', 'جاري اختبار الإشعارات...');
    
    try {
      // طلب أذونات الإشعارات
      const permissionGranted = await NotificationSubscriptionService.requestNotificationPermission();
      
      if (permissionGranted) {
        addTestResult('أذونات الإشعارات', 'success', 'تم منح أذونات الإشعارات');
        
        // تسجيل Service Worker
        const registration = await NotificationSubscriptionService.registerServiceWorker();
        
        if (registration) {
          addTestResult('Service Worker', 'success', 'تم تسجيل Service Worker بنجاح');
          
          // الحصول على Push Subscription
          const pushSubscription = await NotificationSubscriptionService.getPushSubscription();
          
          if (pushSubscription) {
            addTestResult('Push Subscription', 'success', 'تم إنشاء Push Subscription بنجاح');
            
            // اختبار اشتراك المتجر
            const storeSubscription = await NotificationSubscriptionService.subscribeStore('test-store-123', pushSubscription);
            
            if (storeSubscription) {
              addTestResult('اشتراك المتجر', 'success', 'تم تسجيل اشتراك المتجر بنجاح');
            } else {
              addTestResult('اشتراك المتجر', 'error', 'فشل في تسجيل اشتراك المتجر');
            }
          } else {
            addTestResult('Push Subscription', 'error', 'فشل في إنشاء Push Subscription');
          }
        } else {
          addTestResult('Service Worker', 'error', 'فشل في تسجيل Service Worker');
        }
      } else {
        addTestResult('أذونات الإشعارات', 'warning', 'لم يتم منح أذونات الإشعارات');
      }
    } catch (error: any) {
      addTestResult('اختبار Push Notifications', 'error', 'خطأ في اختبار Push Notifications', error.message);
    }
  };

  // اختبار شامل
  const runFullTest = async () => {
    setTesting(true);
    clearResults();
    
    addTestResult('بدء الاختبار الشامل', 'pending', 'جاري تشغيل جميع الاختبارات...');
    
    try {
      await testDatabaseConnection();
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      await testEdgeFunctions();
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      await testRealtimeNotifications();
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      await testPushNotifications();
      
      addTestResult('الاختبار الشامل', 'success', 'تم إكمال جميع الاختبارات');
      
    } catch (error: any) {
      addTestResult('الاختبار الشامل', 'error', 'فشل في تشغيل الاختبارات', error.message);
    } finally {
      setTesting(false);
    }
  };

  // إحصائيات النتائج
  const getTestStats = () => {
    const total = testResults.length;
    const success = testResults.filter(r => r.status === 'success').length;
    const error = testResults.filter(r => r.status === 'error').length;
    const warning = testResults.filter(r => r.status === 'warning').length;
    const pending = testResults.filter(r => r.status === 'pending').length;
    
    return { total, success, error, warning, pending };
  };

  const stats = getTestStats();

  // أيقونة الحالة
  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-600" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      case 'pending':
        return <Clock className="w-4 h-4 text-blue-600" />;
    }
  };

  // لون الحالة
  const getStatusColor = (status: TestResult['status']) => {
    switch (status) {
      case 'success':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
      case 'warning':
        return 'text-yellow-600';
      case 'pending':
        return 'text-blue-600';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* الهيدر */}
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-800">
              <Settings className="w-6 h-6" />
              <ArabicText>اختبار النظام المحدث</ArabicText>
            </CardTitle>
            <p className="text-blue-600">
              <ArabicText>
                اختبار شامل لجميع ميزات النظام الجديد: قاعدة البيانات، Edge Functions، الإشعارات المباشرة، و Push Notifications
              </ArabicText>
            </p>
          </CardHeader>
        </Card>

        {/* إحصائيات سريعة */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-blue-600">{stats.total}</p>
              <ArabicText className="text-sm text-gray-600">إجمالي الاختبارات</ArabicText>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-green-600">{stats.success}</p>
              <ArabicText className="text-sm text-gray-600">نجحت</ArabicText>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-red-600">{stats.error}</p>
              <ArabicText className="text-sm text-gray-600">فشلت</ArabicText>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-yellow-600">{stats.warning}</p>
              <ArabicText className="text-sm text-gray-600">تحذيرات</ArabicText>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-blue-600">{stats.pending}</p>
              <ArabicText className="text-sm text-gray-600">قيد التشغيل</ArabicText>
            </CardContent>
          </Card>
        </div>

        {/* أزرار التحكم */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-wrap gap-4">
              <Button 
                onClick={runFullTest} 
                disabled={testing}
                className="gap-2"
                size="lg"
              >
                {testing ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <PlayCircle className="w-4 h-4" />
                )}
                <ArabicText>اختبار شامل</ArabicText>
              </Button>
              
              <Button 
                onClick={testDatabaseConnection} 
                variant="outline"
                className="gap-2"
              >
                <Database className="w-4 h-4" />
                <ArabicText>اختبار قاعدة البيانات</ArabicText>
              </Button>
              
              <Button 
                onClick={testEdgeFunctions} 
                variant="outline"
                className="gap-2"
              >
                <Server className="w-4 h-4" />
                <ArabicText>اختبار Edge Functions</ArabicText>
              </Button>
              
              <Button 
                onClick={testRealtimeNotifications} 
                variant="outline"
                className="gap-2"
              >
                {realtimeConnected ? (
                  <Wifi className="w-4 h-4" />
                ) : (
                  <WifiOff className="w-4 h-4" />
                )}
                <ArabicText>اختبار Realtime</ArabicText>
              </Button>
              
              <Button 
                onClick={testPushNotifications} 
                variant="outline"
                className="gap-2"
              >
                <Bell className="w-4 h-4" />
                <ArabicText>اختبار Push Notifications</ArabicText>
              </Button>
              
              <Button 
                onClick={clearResults} 
                variant="outline"
                className="gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                <ArabicText>مسح النتائج</ArabicText>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* حالة الاتصال المباشر */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {realtimeConnected ? (
                <Wifi className="w-5 h-5 text-green-600" />
              ) : (
                <WifiOff className="w-5 h-5 text-red-600" />
              )}
              <ArabicText>حالة الاتصال المباشر</ArabicText>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <ArabicText className="font-medium">الحالة:</ArabicText>
                <Badge variant={realtimeConnected ? 'default' : 'destructive'}>
                  {realtimeConnecting ? 'جاري الاتصال...' : 
                   realtimeConnected ? 'متصل' : 'غير متصل'}
                </Badge>
              </div>
              
              <div>
                <ArabicText className="font-medium">نوع المستخدم:</ArabicText>
                <Badge variant="outline">{selectedUserType}</Badge>
              </div>
              
              {realtimeError && (
                <div>
                  <ArabicText className="font-medium text-red-600">خطأ:</ArabicText>
                  <p className="text-red-600 text-xs">{realtimeError}</p>
                </div>
              )}
            </div>
            
            {(lastUpdate || lastNotification) && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded">
                <ArabicText className="font-medium text-green-800 text-sm">آخر التحديثات:</ArabicText>
                {lastUpdate && (
                  <p className="text-green-700 text-xs mt-1">
                    تحديث طلب: {lastUpdate.order_id} - {lastUpdate.message}
                  </p>
                )}
                {lastNotification && (
                  <p className="text-green-700 text-xs mt-1">
                    إشعار: {lastNotification.title} - {lastNotification.message}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* نتائج الاختبار */}
        <Card>
          <CardHeader>
            <CardTitle>
              <ArabicText>نتائج الاختبار ({testResults.length})</ArabicText>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {testResults.length === 0 ? (
              <div className="text-center py-8">
                <ArabicText className="text-gray-600">لم يتم تشغيل أي اختبارات بعد</ArabicText>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {testResults.map((result, index) => (
                  <div key={index} className="p-3 border rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(result.status)}
                        <span className="font-medium">{result.name}</span>
                        <span className="text-xs text-gray-500">{result.timestamp}</span>
                      </div>
                      <Badge 
                        variant={result.status === 'success' ? 'default' : 
                                result.status === 'error' ? 'destructive' : 
                                result.status === 'warning' ? 'secondary' : 'outline'}
                      >
                        {result.status === 'success' ? 'نجح' :
                         result.status === 'error' ? 'فشل' :
                         result.status === 'warning' ? 'تحذير' : 'قيد التشغيل'}
                      </Badge>
                    </div>
                    
                    <p className={`text-sm mt-1 ${getStatusColor(result.status)}`}>
                      {result.message}
                    </p>
                    
                    {result.details && (
                      <details className="mt-2">
                        <summary className="text-xs text-gray-600 cursor-pointer">عرض التفاصيل</summary>
                        <pre className="text-xs bg-gray-100 p-2 rounded mt-1 overflow-x-auto">
                          {result.details}
                        </pre>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EnhancedSystemTest;
