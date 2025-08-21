/**
 * Simple Notification Setup Component
 * مكون بسيط لإعداد الإشعارات
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Bell, BellRing, CheckCircle, XCircle, AlertTriangle, Loader2 } from 'lucide-react';

// استيراد الخدمات
import { 
  setupSimpleNotifications, 
  sendLocalNotification, 
  getSystemStatus 
} from '@/services/simpleNotificationService';

interface SimpleNotificationSetupProps {
  onSetupComplete?: (success: boolean) => void;
  showTestButton?: boolean;
  className?: string;
}

export function SimpleNotificationSetup({ 
  onSetupComplete, 
  showTestButton = true, 
  className = "" 
}: SimpleNotificationSetupProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSupported, setIsSupported] = useState(false);
  const [status, setStatus] = useState<string>('');

  // فحص الحالة عند تحميل المكون
  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = () => {
    const systemStatus = getSystemStatus();
    setPermission(systemStatus.permission as NotificationPermission);
    setIsSupported(systemStatus.serviceWorkerSupported && systemStatus.notificationSupported);
  };

  const handleSetup = async () => {
    setIsLoading(true);
    setStatus('');
    
    try {
      const success = await setupSimpleNotifications();
      
      if (success) {
        setStatus('✅ تم إعداد الإشعارات بنجاح!');
        checkStatus();
        onSetupComplete?.(true);
      } else {
        setStatus('❌ فشل في إعداد الإشعارات');
        onSetupComplete?.(false);
      }
    } catch (error: any) {
      console.error('خطأ في الإعداد:', error);
      setStatus(`❌ خطأ: ${error.message}`);
      onSetupComplete?.(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTest = async () => {
    setIsLoading(true);
    try {
      const success = await sendLocalNotification(
        '🔔 إشعار تجريبي', 
        'تم إرسال هذا الإشعار للتأكد من عمل النظام بشكل صحيح'
      );
      
      if (success) {
        setStatus('📨 تم إرسال الإشعار التجريبي');
      } else {
        setStatus('❌ فشل في إرسال الإشعار');
      }
    } catch (error: any) {
      setStatus(`❌ خطأ: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getPermissionBadge = (perm: NotificationPermission) => {
    switch (perm) {
      case 'granted':
        return <Badge className="bg-green-100 text-green-800">✅ مسموح</Badge>;
      case 'denied':
        return <Badge variant="destructive">❌ مرفوض</Badge>;
      default:
        return <Badge variant="secondary">⏳ غير محدد</Badge>;
    }
  };

  const getStatusIcon = () => {
    if (!isSupported) return <XCircle className="h-5 w-5 text-red-600" />;
    if (permission === 'granted') return <CheckCircle className="h-5 w-5 text-green-600" />;
    if (permission === 'denied') return <XCircle className="h-5 w-5 text-red-600" />;
    return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
  };

  const isReady = isSupported && permission === 'granted';

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {getStatusIcon()}
          إعداد الإشعارات
        </CardTitle>
        <CardDescription>
          {isSupported 
            ? 'تفعيل إشعارات المتصفح للحصول على التحديثات'
            : 'متصفحك لا يدعم الإشعارات'}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* حالة النظام */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="font-medium">دعم المتصفح:</span>
            <div className="mt-1">
              {isSupported ? (
                <Badge variant="outline" className="text-green-600">مدعوم</Badge>
              ) : (
                <Badge variant="destructive">غير مدعوم</Badge>
              )}
            </div>
          </div>
          
          <div>
            <span className="font-medium">الصلاحيات:</span>
            <div className="mt-1">
              {getPermissionBadge(permission)}
            </div>
          </div>
        </div>

        {/* رسالة الحالة */}
        {status && (
          <Alert>
            <Bell className="h-4 w-4" />
            <AlertDescription>{status}</AlertDescription>
          </Alert>
        )}

        {/* أزرار التحكم */}
        <div className="flex flex-col gap-2">
          {!isReady ? (
            <Button
              onClick={handleSetup}
              disabled={!isSupported || isLoading}
              className="w-full"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                  جاري الإعداد...
                </>
              ) : (
                <>
                  <BellRing className="h-4 w-4 ml-2" />
                  {permission === 'denied' 
                    ? 'إعادة طلب الصلاحيات' 
                    : 'تفعيل الإشعارات'}
                </>
              )}
            </Button>
          ) : (
            showTestButton && (
              <Button
                onClick={handleTest}
                disabled={isLoading}
                variant="outline"
                className="w-full"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin ml-2" />
                    جاري الإرسال...
                  </>
                ) : (
                  <>
                    <Bell className="h-4 w-4 ml-2" />
                    اختبار الإشعار
                  </>
                )}
              </Button>
            )
          )}
        </div>

        {/* معلومات إضافية */}
        {permission === 'denied' && (
          <Alert className="bg-yellow-50 border-yellow-200">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800">
              <strong>تم رفض الإشعارات:</strong> يمكنك تفعيلها من إعدادات المتصفح أو بالضغط على أيقونة القفل بجانب عنوان الموقع.
            </AlertDescription>
          </Alert>
        )}

        {!isSupported && (
          <Alert className="bg-red-50 border-red-200">
            <XCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              <strong>غير مدعوم:</strong> متصفحك لا يدعم الإشعارات. جرب استخدام Chrome أو Firefox أو Edge الحديث.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}

export default SimpleNotificationSetup;
