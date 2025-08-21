import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Bell, BellOff, AlertCircle, CheckCircle } from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { testNotification, getSubscriptionStatus } from '@/services/pushNotificationService';
import { toast } from 'sonner';

interface PushNotificationSettingsProps {
  userId?: string;
  userType?: 'admin' | 'store' | 'customer';
  className?: string;
}

export function PushNotificationSettings({
  userId,
  userType,
  className
}: PushNotificationSettingsProps) {
  const { isEnabled, permission, isSupported, isLoading, enable, disable } = useNotifications(userId, userType);
  const [subscriptionDetails, setSubscriptionDetails] = React.useState<any>(null);

  // فحص تفاصيل الاشتراك عند تحميل المكون
  React.useEffect(() => {
    if (userId && isEnabled) {
      getSubscriptionStatus(userId).then(setSubscriptionDetails);
    }
  }, [userId, isEnabled]);

  const handleToggle = async (checked: boolean) => {
    if (checked) {
      const success = await enable();
      if (success) {
        toast.success('تم تفعيل الإشعارات بنجاح');
      } else {
        toast.error('فشل في تفعيل الإشعارات');
      }
    } else {
      const success = await disable();
      if (success) {
        toast.success('تم إلغاء تفعيل الإشعارات');
      } else {
        toast.error('فشل في إلغاء تفعيل الإشعارات');
      }
    }
  };

  const getPermissionBadge = () => {
    switch (permission) {
      case 'granted':
        return <Badge variant="secondary" className="text-green-600"><CheckCircle className="w-3 h-3 mr-1" />مفعل</Badge>;
      case 'denied':
        return <Badge variant="destructive"><BellOff className="w-3 h-3 mr-1" />مرفوض</Badge>;
      default:
        return <Badge variant="outline"><AlertCircle className="w-3 h-3 mr-1" />في الانتظار</Badge>;
    }
  };

  if (!isSupported) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellOff className="w-5 h-5" />
            إشعارات الدفع
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground">
            <AlertCircle className="w-8 h-8 mx-auto mb-2" />
            <p>المتصفح لا يدعم إشعارات الدفع</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="w-5 h-5" />
          إشعارات الدفع
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium">تفعيل الإشعارات</p>
            <p className="text-xs text-muted-foreground">
              احصل على إشعارات حتى لو كان الموقع مغلق
            </p>
          </div>
          <Switch
            checked={isEnabled}
            onCheckedChange={handleToggle}
            disabled={isLoading || !userId || !userType}
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">الحالة:</span>
          {getPermissionBadge()}
        </div>

        {permission === 'denied' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5" />
              <div className="text-sm text-yellow-800">
                <p className="font-medium">تم رفض الإشعارات</p>
                <p className="text-xs mt-1">
                  يرجى تفعيل الإشعارات من إعدادات المتصفح لتلقي التحديثات
                </p>
              </div>
            </div>
          </div>
        )}

        {isEnabled && (
          <div className="space-y-2">
            <Button
              onClick={() => testNotification("اختبار الإشعار", "تم تفعيل الإشعارات بنجاح!")}
              variant="outline"
              size="sm"
              className="w-full"
            >
              <Bell className="w-4 h-4 mr-2" />
              اختبار الإشعار
            </Button>
          </div>
        )}

        {isLoading && (
          <div className="text-center text-sm text-muted-foreground">
            جار المعالجة...
          </div>
        )}
      </CardContent>
    </Card>
  );
}
