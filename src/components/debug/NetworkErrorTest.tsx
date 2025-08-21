import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, XCircle, AlertTriangle, Loader2 } from 'lucide-react';
import EdgeFunctionsService from '@/services/edgeFunctionsService';
import { getOrderDetails } from '@/services/getOrderService';

interface TestResult {
  service: string;
  function: string;
  status: 'pending' | 'success' | 'error';
  message: string;
  errorType?: 'network' | 'http' | 'parse' | 'unknown';
  httpStatus?: number;
}

const NetworkErrorTest = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);

  const addResult = (result: TestResult) => {
    setResults(prev => [...prev, result]);
  };

  const getErrorType = (error: Error): { type: 'network' | 'http' | 'parse' | 'unknown', httpStatus?: number } => {
    const message = error.message.toLowerCase();
    
    if (message.includes('failed to fetch') || message.includes('networkerror')) {
      return { type: 'network' };
    }
    
    if (message.includes('http')) {
      const statusMatch = message.match(/http (\d+)/);
      const httpStatus = statusMatch ? parseInt(statusMatch[1]) : undefined;
      return { type: 'http', httpStatus };
    }
    
    if (message.includes('parse') || message.includes('json')) {
      return { type: 'parse' };
    }
    
    return { type: 'unknown' };
  };

  const runTests = async () => {
    setIsRunning(true);
    setResults([]);

    const tests = [
      {
        service: 'EdgeFunctionsService',
        function: 'getOrderDetails',
        test: () => EdgeFunctionsService.getOrderDetails('test-invalid-order-123'),
      },
      {
        service: 'EdgeFunctionsService',
        function: 'getOrderDetails (with storeId)',
        test: () => EdgeFunctionsService.getOrderDetails('test-invalid-order-456', 'test-store-123'),
      },
      {
        service: 'getOrderService',
        function: 'getOrderDetails (admin mode)',
        test: () => getOrderDetails('test-invalid-order-789', { adminMode: true }),
      },
      {
        service: 'getOrderService',
        function: 'getOrderDetails (store mode)',
        test: () => getOrderDetails('test-invalid-order-999', { storeId: 'test-store-456' }),
      },
      {
        service: 'EdgeFunctionsService',
        function: 'checkConnectivity',
        test: () => EdgeFunctionsService.checkConnectivity(),
      },
    ];

    for (const { service, function: funcName, test } of tests) {
      try {
        console.log(`🧪 Testing ${service}.${funcName}...`);
        const result = await test();
        
        addResult({
          service,
          function: funcName,
          status: 'success',
          message: `Success: ${JSON.stringify(result).slice(0, 100)}...`,
        });
      } catch (error) {
        console.error(`❌ Test failed for ${service}.${funcName}:`, error);
        
        const { type, httpStatus } = getErrorType(error as Error);
        
        addResult({
          service,
          function: funcName,
          status: 'error',
          message: (error as Error).message,
          errorType: type,
          httpStatus,
        });
      }
    }

    setIsRunning(false);
  };

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
    }
  };

  const getErrorTypeBadge = (errorType?: string, httpStatus?: number) => {
    if (!errorType) return null;
    
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      network: 'destructive',
      http: 'secondary',
      parse: 'outline',
      unknown: 'default',
    };

    return (
      <Badge variant={variants[errorType]} className="ml-2">
        {errorType.toUpperCase()}
        {httpStatus && ` ${httpStatus}`}
      </Badge>
    );
  };

  return (
    <Card className="network-error-test">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          🧪 اختبار معالجة أخطاء الشبكة
        </CardTitle>
        <CardDescription>
          اختبار تحسينات معالجة الأخطاء في خدمات Edge Functions
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="test-controls">
          <Button 
            onClick={runTests} 
            disabled={isRunning}
            className="w-full"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                جاري تشغيل الاختبارات...
              </>
            ) : (
              'تشغيل اختبارات معالجة الأخطاء'
            )}
          </Button>
        </div>

        {results.length > 0 && (
          <div className="test-results space-y-2">
            <h4 className="text-sm font-medium">نتائج الاختبار:</h4>
            
            {results.map((result, index) => (
              <div key={index} className="test-result border rounded-md p-3">
                <div className="flex items-start justify-between">
                  <div className="test-info flex-1">
                    <div className="test-header flex items-center gap-2">
                      {getStatusIcon(result.status)}
                      <span className="font-medium text-sm">
                        {result.service}.{result.function}
                      </span>
                      {getErrorTypeBadge(result.errorType, result.httpStatus)}
                    </div>
                    <div className="test-message text-xs text-muted-foreground mt-1">
                      {result.message}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <Alert>
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>
            <strong>ملاحظة:</strong> هذه الاختبارات تستخدم معرفات طلبات غير صحيحة لاختبار معالجة الأخطاء. 
            الأخطاء المتوقعة تشير إلى أن نظام معالجة الأخطاء يعمل بشكل صحيح.
          </AlertDescription>
        </Alert>

        <div className="improvements-summary">
          <h4 className="text-sm font-medium mb-2">التحسينات المطبقة:</h4>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>✅ معالجة صريحة لجميع حالات HTTP (400, 401, 403, 404, 500, etc.)</li>
            <li>✅ رسائل خطأ واضحة ومفهومة باللغة العربية</li>
            <li>✅ التأكد من إرسال x-store-id header بشكل صحيح</li>
            <li>✅ تسجيل مفصل لتسهيل التشخيص</li>
            <li>✅ معالجة أخطاء تحليل JSON</li>
            <li>✅ fallback إلى قاعدة البيانات عند فشل Edge Functions</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default NetworkErrorTest;
