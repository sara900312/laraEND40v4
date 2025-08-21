import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import EdgeFunctionsService from '@/services/edgeFunctionsService';

const ConnectivityChecker = () => {
  const [isChecking, setIsChecking] = useState(false);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [lastCheckTime, setLastCheckTime] = useState<string | null>(null);
  const [environmentInfo, setEnvironmentInfo] = useState({
    edgeFunctionsBase: '',
    hasAnonKey: false,
  });

  useEffect(() => {
    // Get environment info
    const edgeFunctionsBase = import.meta.env.VITE_SUPABASE_EDGE_FUNCTIONS_BASE || 'https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1';
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    
    setEnvironmentInfo({
      edgeFunctionsBase,
      hasAnonKey: Boolean(anonKey),
    });

    // Initial connectivity check
    checkConnectivity();
  }, []);

  const checkConnectivity = async () => {
    setIsChecking(true);
    try {
      const connected = await EdgeFunctionsService.checkConnectivity();
      setIsConnected(connected);
      setLastCheckTime(new Date().toLocaleString('ar-SA'));
    } catch (error) {
      console.error('❌ Connectivity check failed:', error);
      setIsConnected(false);
      setLastCheckTime(new Date().toLocaleString('ar-SA'));
    } finally {
      setIsChecking(false);
    }
  };

  const getStatusColor = () => {
    if (isConnected === null) return 'secondary';
    return isConnected ? 'default' : 'destructive';
  };

  const getStatusText = () => {
    if (isConnected === null) return 'جاري الفحص...';
    return isConnected ? 'متصل' : 'غير متصل';
  };

  const getStatusIcon = () => {
    if (isChecking) return <RefreshCw className="w-4 h-4 animate-spin" />;
    if (isConnected === null) return <RefreshCw className="w-4 h-4" />;
    return isConnected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />;
  };

  return (
    <Card className="connectivity-checker">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {getStatusIcon()}
          فحص الاتصال بـ Edge Functions
        </CardTitle>
        <CardDescription>
          تحقق من حالة الاتصال بخدمات Supabase Edge Functions
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="connectivity-status flex items-center justify-between">
          <span>حالة الاتصال:</span>
          <Badge variant={getStatusColor()}>
            {getStatusText()}
          </Badge>
        </div>

        {lastCheckTime && (
          <div className="last-check flex items-center justify-between text-sm text-muted-foreground">
            <span>آخر فحص:</span>
            <span>{lastCheckTime}</span>
          </div>
        )}

        <div className="environment-info space-y-2">
          <h4 className="text-sm font-medium">معلومات البيئة:</h4>
          <div className="space-y-1 text-sm">
            <div className="env-info-item">
              <span className="font-medium">Edge Functions URL:</span>
              <div className="text-xs text-muted-foreground break-all">
                {environmentInfo.edgeFunctionsBase}
              </div>
            </div>
            <div className="env-info-item flex items-center justify-between">
              <span className="font-medium">ANON Key:</span>
              <Badge variant={environmentInfo.hasAnonKey ? 'default' : 'destructive'}>
                {environmentInfo.hasAnonKey ? 'موجود' : 'مفقود'}
              </Badge>
            </div>
          </div>
        </div>

        {!isConnected && isConnected !== null && (
          <div className="troubleshooting bg-muted p-3 rounded-md text-sm">
            <h4 className="font-medium mb-2">نصائح لحل المشكلة:</h4>
            <ul className="space-y-1 text-muted-foreground">
              <li>• تأكد من اتصالك بالإنترنت</li>
              <li>• تحقق من إعدادات Supabase Edge Functions</li>
              <li>• تأكد من صحة متغيرات البيئة</li>
              <li>• تحقق من حالة خدمات Supabase</li>
            </ul>
          </div>
        )}

        <Button 
          onClick={checkConnectivity} 
          disabled={isChecking}
          className="w-full"
          variant="outline"
        >
          {isChecking ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              جاري الفحص...
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4 mr-2" />
              إعادة فحص الاتصال
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default ConnectivityChecker;
