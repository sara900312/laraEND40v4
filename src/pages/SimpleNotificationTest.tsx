/**
 * Simple Notification Test Page
 * صفحة اختبار إشعارات بسيطة ومحسنة
 */

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
  Bell, 
  Timer, 
  Clock, 
  Eye, 
  EyeOff,
  CheckCircle,
  Info,
  Smartphone,
  Monitor
} from 'lucide-react';

// استيراد الخدمات والمكونات
import SimpleNotificationSetup from '@/components/ui/simple-notification-setup';
import { sendLocalNotification } from '@/services/simpleNotificationService';

export default function SimpleNotificationTest() {
  const [isNotificationReady, setIsNotificationReady] = useState(false);
  const [customTitle, setCustomTitle] = useState('🔔 إشعار تجريبي');
  const [customMessage, setCustomMessage] = useState('تم إرسال هذا الإشعار للتأكد من عمل النظام بعد إغلاق النافذة');
  const [delaySeconds, setDelaySeconds] = useState(10);
  const [countdown, setCountdown] = useState(0);
  const [testResults, setTestResults] = useState<string[]>([]);

  // تحديث حالة الإشعارات
  const handleSetupComplete = (success: boolean) => {
    setIsNotificationReady(success);
    if (success) {
      addTestResult('✅ تم إعداد الإشعارات بنجاح - يمكن الآن إجراء الاختبارات');
    }
  };

  // إضافة نتيجة للسجل
  const addTestResult = (result: string) => {
    const timestamp = new Date().toLocaleTimeString('ar-SA');
    setTestResults(prev => [`[${timestamp}] ${result}`, ...prev.slice(0, 9)]);
  };

  // اختبار فوري
  const sendImmediateTest = async () => {
    if (!isNotificationReady) {
      addTestResult('❌ يجب إعداد الإشعارات أولاً');
      return;
    }

    try {
      const success = await sendLocalNotification(customTitle, customMessage);
      if (success) {
        addTestResult(`📨 تم إرسال إشعار فوري: "${customTitle}"`);
      } else {
        addTestResult('❌ فشل في إرسال الإشعار الفوري');
      }
    } catch (error: any) {
      addTestResult(`❌ خطأ في الإشعار الفوري: ${error.message}`);
    }
  };

  // اختبار مؤجل
  const sendDelayedTest = async () => {
    if (!isNotificationReady) {
      addTestResult('❌ يجب إعداد الإشعارات أولاً');
      return;
    }

    setCountdown(delaySeconds);
    addTestResult(`⏱️ تم تعيين إشعار مؤجل لـ ${delaySeconds} ثانية - أغلق النافذة الآن!`);

    // العد التنازلي
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // إرسال الإشعار بعد التأخير
    setTimeout(async () => {
      try {
        const delayedTitle = `⏰ ${customTitle}`;
        const delayedMessage = `[إشعار مؤجل] ${customMessage}`;
        const success = await sendLocalNotification(delayedTitle, delayedMessage);
        
        if (success) {
          addTestResult(`📨 تم إرسال الإشعار المؤجل: "${delayedTitle}"`);
        } else {
          addTestResult('❌ فشل في إرسال الإشعار المؤجل');
        }
      } catch (error: any) {
        addTestResult(`❌ خطأ في الإشعار المؤجل: ${error.message}`);
      }
    }, delaySeconds * 1000);
  };

  // مسح السجل
  const clearResults = () => {
    setTestResults([]);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6" dir="rtl">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">📱 اختبار الإشعارات البسيط</h1>
        <p className="text-muted-foreground">
          تأكد من عمل الإشعارات بعد إغلاق النافذة بطريقة سهلة ومباشرة
        </p>
      </div>

      {/* إعداد الإشعارات */}
      <SimpleNotificationSetup 
        onSetupComplete={handleSetupComplete}
        showTestButton={false}
      />

      {/* تعليمات سريعة */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5" />
            كيفية الاختبار
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <h4 className="font-semibold flex items-center gap-2">
                <Monitor className="h-4 w-4" />
                على الكمبيوتر:
              </h4>
              <ol className="list-decimal list-inside space-y-1">
                <li>اختر "اختبار مؤجل" (10-15 ثانية)</li>
                <li>اضغط "إرسال إشعار مؤجل"</li>
                <li>صغّر النافذة أو انتقل لتطبيق آخر</li>
                <li>انتظر الإشعار في شريط المهام!</li>
              </ol>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-semibold flex items-center gap-2">
                <Smartphone className="h-4 w-4" />
                على الهاتف:
              </h4>
              <ol className="list-decimal list-inside space-y-1">
                <li>اختر "اختبار مؤجل" (10-15 ثانية)</li>
                <li>اضغط "إرسال إشعار مؤجل"</li>
                <li>اضغط زر Home أو أغلق ��لمتصفح</li>
                <li>انتظر الإشعار في شريط الإشعارات!</li>
              </ol>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* عناصر الاختبار */}
      {isNotificationReady && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* اختبار فوري */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                اختبار فوري
              </CardTitle>
              <CardDescription>
                إرسال إشعار فوري لاختبار النظام
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">عنوان الإشعار</label>
                <Input
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="عنوان الإشعار"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">نص ال��شعار</label>
                <Textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="نص الإشعار"
                  rows={3}
                />
              </div>
              
              <Button
                onClick={sendImmediateTest}
                className="w-full"
              >
                <Bell className="h-4 w-4 ml-2" />
                إرسال إشعار فوري
              </Button>
            </CardContent>
          </Card>

          {/* اختبار مؤجل */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Timer className="h-5 w-5" />
                اختبار مؤجل
              </CardTitle>
              <CardDescription>
                إرسال إشعار بعد فترة لاختبار العمل بعد الإغلاق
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
                  max="60"
                />
              </div>

              {countdown > 0 && (
                <Alert className="bg-blue-50 border-blue-200">
                  <Clock className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-800">
                    <div className="flex items-center justify-between">
                      <span>الإشعار قادم خلال:</span>
                      <Badge className="bg-blue-600 text-white text-lg">
                        {countdown} ثانية
                      </Badge>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
              
              <Button
                onClick={sendDelayedTest}
                disabled={countdown > 0}
                className="w-full"
                variant="outline"
              >
                <Timer className="h-4 w-4 ml-2" />
                إرسال إشعار مؤجل ({delaySeconds}ث)
              </Button>

              {countdown > 0 && (
                <Alert className="bg-yellow-50 border-yellow-200">
                  <EyeOff className="h-4 w-4 text-yellow-600" />
                  <AlertDescription className="text-yellow-800">
                    <strong>الآن!</strong> أغلق النافذة أو انتقل لتطبيق آخر لاختبار الإشعار
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* حالة النافذة */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {document.hidden ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            حالة النافذة
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <Badge variant={document.hidden ? "secondary" : "default"}>
              {document.hidden ? '👁️‍🗨️ النافذة مخفية' : '👁️ النافذة مرئية'}
            </Badge>
            <span className="text-sm text-muted-foreground">
              {document.hidden 
                ? 'الآن هو الوقت المثالي لاختبار الإشعارات!' 
                : 'لاختبار الإشعارات بعد الإغلاق، صغّر النافذة أو انتقل لتطبيق آخر'}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* سجل النتائج */}
      {testResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                سجل الاختبارات
              </div>
              <Button onClick={clearResults} variant="outline" size="sm">
                مسح السجل
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {testResults.map((result, index) => (
                <div 
                  key={index}
                  className="p-2 bg-gray-50 rounded text-sm border-l-4 border-l-blue-400"
                >
                  {result}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ملاحظة إضافية */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>نصيحة:</strong> للحصول على أفضل نتائج، ابدأ بالاختبار المؤجل لمدة 10-15 ث��نية، 
          ثم أغلق النافذة فوراً بعد الضغط على الزر. هذا يعطيك وقت كافي لإغلاق النافذة قبل وصول الإشعار.
        </AlertDescription>
      </Alert>
    </div>
  );
}
