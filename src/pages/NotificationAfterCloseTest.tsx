/**
 * Notification After Close Test Page
 * اختبار الإشعارات بعد إغلاق النافذة
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
  Bell, 
  BellRing, 
  Timer, 
  CheckCircle, 
  XCircle, 
  Loader2, 
  Smartphone,
  Monitor,
  Wifi,
  WifiOff,
  Clock,
  Eye,
  Power,
  RefreshCw
} from 'lucide-react';

// استيراد الخدمات
import {
  setupSimpleNotifications,
  sendLocalNotification,
  getSystemStatus,
  getServiceWorkerStatus
} from '@/services/simpleNotificationService';

export default function NotificationAfterCloseTest() {
  // States
  const [isServiceWorkerReady, setIsServiceWorkerReady] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');
  const [countdown, setCountdown] = useState<number>(0);
  const [customMessage, setCustomMessage] = useState('تم إرسال طلب جديد! يرجى مراجعة لوحة التحكم.');
  const [delaySeconds, setDelaySeconds] = useState(10);
  const [lastNotificationTime, setLastNotificationTime] = useState<Date | null>(null);
  
  // State for tracking notifications
  const [notificationLog, setNotificationLog] = useState<Array<{
    id: string;
    message: string;
    sentAt: Date;
    status: 'sent' | 'delivered' | 'clicked' | 'closed';
    windowClosed: boolean;
  }>>([]);

  // Check system status on component mount
  useEffect(() => {
    checkSystemStatus();
    setupNotificationListeners();
  }, []);

  // Countdown timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  // تحقق من حالة النظام
  const checkSystemStatus = async () => {
    try {
      // فحص حالة النظام العامة
      const systemStatus = getSystemStatus();
      setNotificationPermission(systemStatus.permission as NotificationPermission);

      // فحص Service Worker
      const swStatus = await getServiceWorkerStatus();
      setIsServiceWorkerReady(swStatus.registered && swStatus.active);

      // اعتبار النظام جاهز إذا كانت الصلاحيات ممنوحة والـ Service Worker يعمل
      setIsSubscribed(systemStatus.isReady);

      console.log('🔧 System Status:', systemStatus);
      console.log('⚙️ Service Worker Status:', swStatus);

      setStatus('تم فحص حالة النظام');
    } catch (error: any) {
      console.error('❌ خطأ في فحص النظام:', error);
      setStatus(`خطأ: ${error.message}`);
    }
  };

  // إعداد مستمعات الإشعارات
  const setupNotificationListeners = () => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        console.log('📬 رسالة من Service Worker:', event.data);
        
        if (event.data?.type === 'NOTIFICATION_CLICK') {
          console.log('👆 تم النقر على إشعار');
          updateNotificationLog(event.data.notificationId, 'clicked');
        }
      });
    }

    // مراقبة تغيير حالة النافذة
    document.addEventListener('visibilitychange', () => {
      const isHidden = document.hidden;
      console.log(isHidden ? '👁️‍🗨️ النافذة مخفية' : '👁️ النافذة مرئية');
    });
  };

  // تحديث سجل الإشعارات
  const updateNotificationLog = (id: string, status: 'sent' | 'delivered' | 'clicked' | 'closed') => {
    setNotificationLog(prev => prev.map(log => 
      log.id === id ? { ...log, status } : log
    ));
  };

  // إعداد الإشعارات
  const setupNotifications = async () => {
    setLoading('setup');
    try {
      const success = await setupSimpleNotifications();
      if (success) {
        await checkSystemStatus();
        setStatus('✅ تم إعداد الإشعارات بنجاح!');
      } else {
        setStatus('❌ فشل في إعداد الإشعارات');
      }
    } catch (error: any) {
      console.error('❌ خطأ في الإعداد:', error);
      setStatus(`خطأ: ${error.message}`);
    } finally {
      setLoading(null);
    }
  };

  // إرسال إشعار تجريبي فوري
  const sendTestNotification = async () => {
    if (notificationPermission !== 'granted') {
      setStatus('⚠️ يجب السماح بالإشعارات أولاً');
      return;
    }

    setLoading('test');
    try {
      const notificationId = `test-${Date.now()}`;
      const success = await sendLocalNotification('🔔 إشعار تجريبي', customMessage);

      if (success) {
        setLastNotificationTime(new Date());
        setStatus('📨 تم إرسال الإشعار التجريبي');

        // إضافة للسجل
        setNotificationLog(prev => [...prev, {
          id: notificationId,
          message: customMessage,
          sentAt: new Date(),
          status: 'sent',
          windowClosed: document.hidden
        }]);
      } else {
        setStatus('❌ فشل في إرسال الإشعار');
      }
    } catch (error: any) {
      console.error('❌ خطأ في الإرسال:', error);
      setStatus(`خطأ: ${error.message}`);
    } finally {
      setLoading(null);
    }
  };

  // إرسال إشعار مؤجل
  const sendDelayedNotification = async () => {
    if (notificationPermission !== 'granted') {
      setStatus('⚠️ يجب السماح بالإشعارات أولاً');
      return;
    }

    setLoading('delayed');
    setCountdown(delaySeconds);
    setStatus(`⏱️ سيتم إرسال إشعار خلال ${delaySeconds} ثانية`);

    setTimeout(async () => {
      try {
        const notificationId = `delayed-${Date.now()}`;
        const message = `🔔 إشعار مؤجل: ${customMessage}`;
        const success = await sendLocalNotification('📱 إشعار مؤجل', message);

        if (success) {
          setLastNotificationTime(new Date());
          setStatus('📨 تم إرسال الإشعار المؤجل');

          // إضافة للسجل
          setNotificationLog(prev => [...prev, {
            id: notificationId,
            message: message,
            sentAt: new Date(),
            status: 'sent',
            windowClosed: document.hidden
          }]);
        } else {
          setStatus('❌ فشل في إرسال الإشعار المؤجل');
        }
      } catch (error: any) {
        console.error('❌ خطأ في الإرسال المؤجل:', error);
        setStatus(`خطأ: ${error.message}`);
      } finally {
        setLoading(null);
        setCountdown(0);
      }
    }, delaySeconds * 1000);
  };

  // مسح السجل
  const clearLog = () => {
    setNotificationLog([]);
    setStatus('🗑️ تم مسح السجل');
  };

  // تنسيق الوقت
  const formatTime = (date: Date) => {
    return date.toLocaleString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // حالة الصلاحيات
  const getPermissionBadge = (permission: NotificationPermission) => {
    switch (permission) {
      case 'granted':
        return <Badge className="bg-green-100 text-green-800">مسموح</Badge>;
      case 'denied':
        return <Badge variant="destructive">مرفوض</Badge>;
      default:
        return <Badge variant="secondary">غير محدد</Badge>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6" dir="rtl">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">🔔 اختبار الإشعارات بعد إغلاق النافذة</h1>
        <p className="text-muted-foreground">
          تأكد من عمل الإشعارات حتى بعد إغلاق المتصفح أو إخفاء ا��نافذة
        </p>
      </div>

      {/* Status Display */}
      {status && (
        <Alert>
          <Bell className="h-4 w-4" />
          <AlertDescription>{status}</AlertDescription>
        </Alert>
      )}

      {/* System Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Monitor className="h-4 w-4" />
              Service Worker
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {isServiceWorkerReady ? (
                <CheckCircle className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4 text-red-600" />
              )}
              <span className="text-sm">
                {isServiceWorkerReady ? 'جاهز' : 'غير جاهز'}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Bell className="h-4 w-4" />
              الصلاحيات
            </CardTitle>
          </CardHeader>
          <CardContent>
            {getPermissionBadge(notificationPermission)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Smartphone className="h-4 w-4" />
              الاشتراك
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {isSubscribed ? (
                <CheckCircle className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4 text-red-600" />
              )}
              <span className="text-sm">
                {isSubscribed ? 'مفعل' : 'غير مفعل'}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Eye className="h-4 w-4" />
              حالة النافذة
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {document.hidden ? (
                <WifiOff className="h-4 w-4 text-orange-600" />
              ) : (
                <Wifi className="h-4 w-4 text-green-600" />
              )}
              <span className="text-sm">
                {document.hidden ? 'مخفية' : 'مرئية'}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Setup Section */}
      {notificationPermission !== 'granted' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BellRing className="h-5 w-5" />
              إعداد الإشعارات
            </CardTitle>
            <CardDescription>
              يجب إعداد الإشعارات أولاً قبل إجراء الاختبارات
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={setupNotifications}
              disabled={loading === 'setup'}
              className="w-full"
              size="lg"
            >
              {loading === 'setup' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  جاري الإعداد...
                </>
              ) : (
                <>
                  <BellRing className="h-4 w-4 ml-2" />
                  إعداد الإشعارات
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Test Controls */}
      {notificationPermission === 'granted' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Immediate Test */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                اختبار فوري
              </CardTitle>
              <CardDescription>
                إرسال إشعار تجريبي فوري
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">نص الإشعار</label>
                <Textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="أدخل نص الإشعار التجريبي"
                  rows={3}
                />
              </div>
              
              <Button
                onClick={sendTestNotification}
                disabled={loading === 'test'}
                className="w-full"
              >
                {loading === 'test' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin ml-2" />
                    جاري الإرسال...
                  </>
                ) : (
                  <>
                    <Bell className="h-4 w-4 ml-2" />
                    إرسال إشعار تجريبي
                  </>
                )}
              </Button>

              {lastNotificationTime && (
                <div className="text-sm text-muted-foreground">
                  آخر إشعار: {formatTime(lastNotificationTime)}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Delayed Test */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Timer className="h-5 w-5" />
                اختبار مؤجل
              </CardTitle>
              <CardDescription>
                إرسال إشعار بعد فترة زمنية محددة
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">التأخير بالثواني</label>
                <Input
                  type="number"
                  value={delaySeconds}
                  onChange={(e) => setDelaySeconds(Number(e.target.value))}
                  min="5"
                  max="300"
                  placeholder="عدد الثواني"
                />
              </div>

              {countdown > 0 && (
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <Clock className="h-6 w-6 mx-auto mb-2 text-blue-600" />
                  <div className="text-2xl font-bold text-blue-600">{countdown}</div>
                  <div className="text-sm text-blue-600">ثانية متبقية</div>
                </div>
              )}
              
              <Button
                onClick={sendDelayedNotification}
                disabled={loading === 'delayed' || countdown > 0}
                className="w-full"
                variant="outline"
              >
                {loading === 'delayed' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin ml-2" />
                    مؤجل...
                  </>
                ) : (
                  <>
                    <Timer className="h-4 w-4 ml-2" />
                    إرسال إشعار مؤجل ({delaySeconds}ث)
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            كيفية اختبار الإشعارات بعد إغلاق النافذة
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <h4 className="font-semibold">📱 اختبار على الهاتف:</h4>
                <ol className="space-y-2 text-sm list-decimal list-inside">
                  <li>تأكد من إعداد الإشعارات</li>
                  <li>اختر "اختبار مؤجل" واضبط التأخير</li>
                  <li>اضغط "إرسال إشعار مؤجل"</li>
                  <li>أغلق المتصفح أو التطبيق <strong>فوراً</strong></li>
                  <li>انتظر وسترى الإشعار يظهر!</li>
                </ol>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-semibold">💻 اختبار على الكمبيوتر:</h4>
                <ol className="space-y-2 text-sm list-decimal list-inside">
                  <li>تأكد من إعداد الإشعارات</li>
                  <li>اختر "اختبار مؤجل" واضبط التأخير</li>
                  <li>اضغط "إرسال إشعار مؤجل"</li>
                  <li>اضغط على تبويب آخر أو صغّر النافذة</li>
                  <li>انتظر وسترى الإشعار في النظام!</li>
                </ol>
              </div>
            </div>

            <Alert className="bg-yellow-50 border-yellow-200">
              <Timer className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                <strong>نصيحة:</strong> ابدأ بتأخير 10-15 ثانية لتعطي نفسك وقت كافي لإغلاق النافذة أو التطبيق قبل وصول الإشعار.
              </AlertDescription>
            </Alert>
          </div>
        </CardContent>
      </Card>

      {/* Notification Log */}
      {notificationLog.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5" />
                سجل الإشعارات
              </div>
              <Button
                onClick={clearLog}
                variant="outline"
                size="sm"
              >
                مسح السجل
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {notificationLog.reverse().map((log, index) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex-1">
                    <div className="text-sm font-medium">{log.message}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatTime(log.sentAt)} • 
                      {log.windowClosed ? ' النافذة مخفية' : ' النافذة مرئية'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        log.status === 'clicked' ? 'default' :
                        log.status === 'delivered' ? 'secondary' :
                        log.status === 'closed' ? 'outline' : 'secondary'
                      }
                    >
                      {log.status === 'sent' && '📨 مرسل'}
                      {log.status === 'delivered' && '✅ تم التسليم'}
                      {log.status === 'clicked' && '👆 تم النقر'}
                      {log.status === 'closed' && '❌ مغلق'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* System Actions */}
      <div className="flex flex-wrap gap-4 justify-center">
        <Button
          onClick={checkSystemStatus}
          variant="outline"
          size="sm"
        >
          <RefreshCw className="h-4 w-4 ml-2" />
          تحديث الحالة
        </Button>
        
        <Button
          onClick={() => window.location.reload()}
          variant="outline"
          size="sm"
        >
          <Power className="h-4 w-4 ml-2" />
          إعادة تحميل الصفحة
        </Button>
      </div>
    </div>
  );
}
