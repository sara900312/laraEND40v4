import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

export default function PushNotificationsDemo() {
  const [userId, setUserId] = useState('test-user-123');
  const [userType, setUserType] = useState<'admin' | 'store' | 'customer'>('customer');

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">تجربة نظام الإشعارات المدفوعة</h1>
        <p className="text-muted-foreground">
          تجربة نظام الإشعارات الجديد مع Service Worker وRealtimes
        </p>
      </div>

      <Tabs defaultValue="settings" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="settings">إعدادات الإشعارات</TabsTrigger>
          <TabsTrigger value="orders">معالج الطلبات</TabsTrigger>
          <TabsTrigger value="testing">اختبار شامل</TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* إعدادات المستخدم */}
            <Card>
              <CardHeader>
                <CardTitle>إعدادات المستخدم</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="userId">معرف المستخدم</Label>
                  <Input
                    id="userId"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    placeholder="مثال: user-123"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="userType">نوع المستخدم</Label>
                  <select
                    id="userType"
                    value={userType}
                    onChange={(e) => setUserType(e.target.value as 'admin' | 'store' | 'customer')}
                    className="w-full p-2 border rounded-md"
                  >
                    <option value="customer">عميل</option>
                    <option value="store">متجر</option>
                    <option value="admin">مدير</option>
                  </select>
                </div>
              </CardContent>
            </Card>

            {/* إعدادات الإشعارات - مبسطة */}
            <Card>
              <CardHeader>
                <CardTitle>إعدادات الإشعارات</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <p className="text-sm text-muted-foreground mb-4">
                    إعدادات ال��شعارات ستكون متاحة قريباً
                  </p>
                  <Button
                    onClick={() => {
                      if ('Notification' in window) {
                        Notification.requestPermission().then(permission => {
                          if (permission === 'granted') {
                            new Notification('اختبار الإشعار', {
                              body: 'تم تفعيل الإشعارات بنجاح!',
                              icon: '/favicon.ico'
                            });
                            toast.success('تم تفعيل الإشعارات');
                          } else {
                            toast.error('لم يتم منح إذن الإشعارات');
                          }
                        });
                      } else {
                        toast.error('المتصفح لا يدعم الإشعارات');
                      }
                    }}
                    className="w-full"
                  >
                    اختبار الإشعارات
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="orders" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>معالج الطلبات</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground">
                معالج الطلبات سيكون متاحاً قريباً
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="testing" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* اختبار إشعارات المتصفح */}
            <Card>
              <CardHeader>
                <CardTitle>اختبار إشعارات المتصفح</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={() => {
                    if ('Notification' in window) {
                      new Notification('اختبار الإشعار', {
                        body: 'هذا إشعار تجريبي من المتصفح',
                        icon: '/favicon.ico'
                      });
                    } else {
                      toast.error('المتصفح لا يدعم الإشعارات');
                    }
                  }}
                  className="w-full"
                >
                  إرسال إشعار تجريبي
                </Button>

                <Button
                  onClick={() => {
                    toast.success('إشعار Sonner تجريبي!');
                  }}
                  variant="outline"
                  className="w-full"
                >
                  إرسال إشعار Sonner
                </Button>
              </CardContent>
            </Card>

            {/* معلومات النظام */}
            <Card>
              <CardHeader>
                <CardTitle>معلومات النظام</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>دعم Service Worker:</span>
                  <span className={'serviceWorker' in navigator ? 'text-green-600' : 'text-red-600'}>
                    {'serviceWorker' in navigator ? 'مدعوم' : 'غير مدعوم'}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span>دعم الإشعارات:</span>
                  <span className={'Notification' in window ? 'text-green-600' : 'text-red-600'}>
                    {'Notification' in window ? 'مدعوم' : 'غير مدعوم'}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span>إذن الإشعارات:</span>
                  <span className={
                    'Notification' in window 
                      ? Notification.permission === 'granted' ? 'text-green-600' : 'text-yellow-600'
                      : 'text-red-600'
                  }>
                    {'Notification' in window ? Notification.permission : 'غير متاح'}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span>دعم Push API:</span>
                  <span className={'PushManager' in window ? 'text-green-600' : 'text-red-600'}>
                    {'PushManager' in window ? 'مدعوم' : 'غير مدعوم'}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* الإرشادات */}
          <Card>
            <CardHeader>
              <CardTitle>إرشادات الاستخدام</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">خطوات التجربة:</h4>
                <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                  <li>اضغط "اختبار الإشعارات" في تبويب "إعدادات الإشعارات"</li>
                  <li>امنح إذن الإشعارات عند طلبه</li>
                  <li>جرب "إرسال إشعار تجريبي" في تبويب "اختبار شامل"</li>
                  <li>راقب معلومات النظام للتأكد من الدعم</li>
                </ol>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-medium text-yellow-900 mb-2">ملاحظات مهمة:</h4>
                <ul className="text-sm text-yellow-800 space-y-1 list-disc list-inside">
                  <li>هذه نسخة مبسطة من صفحة اختبار الإشعارات</li>
                  <li>الإشعارات تعمل فقط على HTTPS أو localhost</li>
                  <li>يجب منح إذن الإشعارات أولاً</li>
                  <li>راقب console للحصول على تفاصيل إضافية</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
