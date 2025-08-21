import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArabicText } from '@/components/ui/arabic-text';
import {
  CheckCircle,
  XCircle,
  Clock,
  Play,
  Code,
  Copy,
  Server,
  Database,
  Settings
} from 'lucide-react';
import { EdgeFunctionExamples } from '@/examples/edge-function-fetch-examples';
import { toast } from 'sonner';

export const EdgeFunctionExamplesPage: React.FC = () => {
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, any>>({});
  const [testParams, setTestParams] = useState({
    orderId: 'test-order-123',
    storeId: 'test-store-456',
    customerPhone: '+964123456789',
    responseType: 'available' as 'available' | 'unavailable' | 'ready' | 'partial',
    notes: 'ملاحظات تجريبية'
  });

  // تشغيل اختبار
  const runTest = async (testName: string, testFunction: () => Promise<any>) => {
    setLoading(prev => ({ ...prev, [testName]: true }));
    
    try {
      const result = await testFunction();
      setResults(prev => ({ ...prev, [testName]: { status: 'success', data: result } }));
      toast.success(`نجح اختبار ${testName}`);
    } catch (error: any) {
      setResults(prev => ({ ...prev, [testName]: { status: 'error', error: error.message } }));
      toast.error(`فشل اختبار ${testName}: ${error.message}`);
    } finally {
      setLoading(prev => ({ ...prev, [testName]: false }));
    }
  };

  // نسخ الكود
  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('تم نسخ الكود');
  };

  // أمثلة الكود
  const codeExamples = {
    fetchOrder: `// مثال جلب تفاصيل طلب
async function fetchOrder(orderId, storeId, adminMode = false) {
  try {
    const url = new URL('https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1/get-order');
    url.searchParams.set('orderId', orderId);
    url.searchParams.set('adminMode', adminMode);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_SUPABASE_ANON_KEY',
        'x-store-id': storeId || ''  // إذا AdminMode = true يمكن تركه فارغ
      }
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('Server error:', response.status, text);
      return null;
    }

    const data = await response.json();
    console.log('Order data:', data);
    return data;
  } catch (err) {
    console.error('Fetch failed:', err);
    return null;
  }
}`,

    storeResponse: `// مثال رد المتجر على طلب
async function submitStoreResponse(orderId, storeId, responseType) {
  try {
    const url = 'https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1/store-orders';
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_SUPABASE_ANON_KEY',
        'x-store-id': storeId
      },
      body: JSON.stringify({
        order_id: orderId,
        response_type: responseType,
        notes: 'ملاحظات المتجر',
        timestamp: new Date().toISOString()
      })
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('Server error:', response.status, text);
      return false;
    }

    const data = await response.json();
    console.log('Response submitted:', data);
    return true;
  } catch (err) {
    console.error('Fetch failed:', err);
    return false;
  }
}`,

    customerRejection: `// مثال رفض العميل للطلب
async function submitCustomerRejection(orderId, customerPhone) {
  try {
    const url = 'https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1/get-order';
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_SUPABASE_ANON_KEY',
        'x-customer-phone': customerPhone
      },
      body: JSON.stringify({
        order_id: orderId,
        response_type: 'customer_rejected',
        rejection_reason: 'سبب الرفض'
      })
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('Server error:', response.status, text);
      return false;
    }

    const data = await response.json();
    console.log('Rejection submitted:', data);
    return true;
  } catch (err) {
    console.error('Fetch failed:', err);
    return false;
  }
}`
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* الهيدر */}
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-800">
              <Server className="w-6 h-6" />
              <ArabicText>أمثلة Edge Functions مع fetch</ArabicText>
            </CardTitle>
            <p className="text-blue-600">
              <ArabicText>
                أمثلة كاملة لطريقة استخدام fetch مع Edge Functions، تشمل كل الـ headers المطلوبة ومعالجة الأخطاء
              </ArabicText>
            </p>
          </CardHeader>
        </Card>

        {/* معاملات الاختبار */}
        <Card>
          <CardHeader>
            <CardTitle>
              <ArabicText>معاملات الاختبار</ArabicText>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <Label>
                <ArabicText>رقم الطلب</ArabicText>
              </Label>
              <Input
                value={testParams.orderId}
                onChange={(e) => setTestParams(prev => ({ ...prev, orderId: e.target.value }))}
                placeholder="test-order-123"
              />
            </div>
            
            <div>
              <Label>
                <ArabicText>رقم المتجر</ArabicText>
              </Label>
              <Input
                value={testParams.storeId}
                onChange={(e) => setTestParams(prev => ({ ...prev, storeId: e.target.value }))}
                placeholder="test-store-456"
              />
            </div>
            
            <div>
              <Label>
                <ArabicText>رقم هاتف العميل</ArabicText>
              </Label>
              <Input
                value={testParams.customerPhone}
                onChange={(e) => setTestParams(prev => ({ ...prev, customerPhone: e.target.value }))}
                placeholder="+964123456789"
              />
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="examples" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="examples">
              <ArabicText>الأمثلة</ArabicText>
            </TabsTrigger>
            <TabsTrigger value="code">
              <ArabicText>الكود</ArabicText>
            </TabsTrigger>
            <TabsTrigger value="tests">
              <ArabicText>الاختبارات</ArabicText>
            </TabsTrigger>
          </TabsList>

          {/* الأمثلة */}
          <TabsContent value="examples" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              
              {/* جلب تفاصيل طلب */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Database className="w-4 h-4" />
                    <ArabicText>جلب تفاصيل طلب</ArabicText>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-sm text-gray-600">
                    <ArabicText>
                      يستخدم GET مع معاملات URL و headers حسب نوع المستخدم
                    </ArabicText>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      onClick={() => runTest('fetchOrder-admin', () => 
                        EdgeFunctionExamples.fetchOrder(testParams.orderId, undefined, true)
                      )}
                      disabled={loading['fetchOrder-admin']}
                      size="sm"
                      className="flex-1"
                    >
                      {loading['fetchOrder-admin'] ? (
                        <Clock className="w-3 h-3 animate-spin" />
                      ) : (
                        <Play className="w-3 h-3" />
                      )}
                      <ArabicText>مدير</ArabicText>
                    </Button>
                    
                    <Button
                      onClick={() => runTest('fetchOrder-store', () => 
                        EdgeFunctionExamples.fetchOrder(testParams.orderId, testParams.storeId, false)
                      )}
                      disabled={loading['fetchOrder-store']}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                    >
                      {loading['fetchOrder-store'] ? (
                        <Clock className="w-3 h-3 animate-spin" />
                      ) : (
                        <Play className="w-3 h-3" />
                      )}
                      <ArabicText>متجر</ArabicText>
                    </Button>
                  </div>
                  
                  {(results['fetchOrder-admin'] || results['fetchOrder-store']) && (
                    <div className="text-xs">
                      {results['fetchOrder-admin']?.status === 'success' && (
                        <Badge className="bg-green-100 text-green-800">
                          <CheckCircle className="w-3 h-3 ml-1" />
                          مدير: نجح
                        </Badge>
                      )}
                      {results['fetchOrder-store']?.status === 'success' && (
                        <Badge className="bg-green-100 text-green-800">
                          <CheckCircle className="w-3 h-3 ml-1" />
                          متجر: نجح
                        </Badge>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* رد المتجر */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Settings className="w-4 h-4" />
                    <ArabicText>رد المتجر على طلب</ArabicText>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-sm text-gray-600">
                    <ArabicText>
                      يستخدم POST مع body و x-store-id header
                    </ArabicText>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      onClick={() => runTest('storeResponse-available', () => 
                        EdgeFunctionExamples.submitStoreResponse(
                          testParams.orderId, 
                          testParams.storeId, 
                          'available', 
                          testParams.notes
                        )
                      )}
                      disabled={loading['storeResponse-available']}
                      size="sm"
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <ArabicText>متاح</ArabicText>
                    </Button>
                    
                    <Button
                      onClick={() => runTest('storeResponse-unavailable', () => 
                        EdgeFunctionExamples.submitStoreResponse(
                          testParams.orderId, 
                          testParams.storeId, 
                          'unavailable', 
                          testParams.notes
                        )
                      )}
                      disabled={loading['storeResponse-unavailable']}
                      size="sm"
                      variant="destructive"
                    >
                      <ArabicText>غير متاح</ArabicText>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* رفض العميل */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <XCircle className="w-4 h-4" />
                    <ArabicText>رفض العميل للطلب</ArabicText>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-sm text-gray-600">
                    <ArabicText>
                      يستخدم POST مع x-customer-phone header
                    </ArabicText>
                  </div>
                  
                  <Button
                    onClick={() => runTest('customerRejection', () => 
                      EdgeFunctionExamples.submitCustomerRejection(
                        testParams.orderId, 
                        testParams.customerPhone,
                        'العميل غير راضي عن المنتج'
                      )
                    )}
                    disabled={loading['customerRejection']}
                    size="sm"
                    variant="destructive"
                    className="w-full"
                  >
                    {loading['customerRejection'] ? (
                      <Clock className="w-3 h-3 animate-spin" />
                    ) : (
                      <Play className="w-3 h-3" />
                    )}
                    <ArabicText>رفض الطلب</ArabicText>
                  </Button>
                </CardContent>
              </Card>

              {/* اختبار الاتصال */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Server className="w-4 h-4" />
                    <ArabicText>اختبار الاتصال الشامل</ArabicText>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-sm text-gray-600">
                    <ArabicText>
                      اختبار جميع Edge Functions مع معالجة الأخطاء
                    </ArabicText>
                  </div>
                  
                  <Button
                    onClick={() => runTest('connectionTest', () => 
                      EdgeFunctionExamples.testConnection()
                    )}
                    disabled={loading['connectionTest']}
                    size="sm"
                    className="w-full"
                  >
                    {loading['connectionTest'] ? (
                      <Clock className="w-3 h-3 animate-spin" />
                    ) : (
                      <Play className="w-3 h-3" />
                    )}
                    <ArabicText>تشغيل الاختبار الشامل</ArabicText>
                  </Button>
                  
                  {results['connectionTest']?.status === 'success' && (
                    <div className="text-xs space-y-1">
                      {results['connectionTest'].data.map((test: any, index: number) => (
                        <div key={index} className="flex items-center gap-1">
                          {test.status === 'success' ? (
                            <CheckCircle className="w-3 h-3 text-green-600" />
                          ) : (
                            <XCircle className="w-3 h-3 text-red-600" />
                          )}
                          <span className={test.status === 'success' ? 'text-green-700' : 'text-red-700'}>
                            {test.name}: {test.message}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* أمثلة الكود */}
          <TabsContent value="code" className="space-y-4">
            {Object.entries(codeExamples).map(([key, code]) => (
              <Card key={key}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm">
                      {key === 'fetchOrder' && 'جلب تفاصيل طلب'}
                      {key === 'storeResponse' && 'رد المتجر على طلب'}
                      {key === 'customerRejection' && 'رفض العميل للطلب'}
                    </CardTitle>
                    <Button
                      onClick={() => copyCode(code)}
                      variant="outline"
                      size="sm"
                      className="gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      <ArabicText>نسخ</ArabicText>
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-xs overflow-x-auto">
                    <code>{code}</code>
                  </pre>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* نتائج الاختبارات */}
          <TabsContent value="tests" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>
                  <ArabicText>نتائج الاختبارات</ArabicText>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(results).length === 0 ? (
                  <div className="text-center py-8 text-gray-600">
                    <ArabicText>لم يتم تشغيل أي اختبارات بعد</ArabicText>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {Object.entries(results).map(([testName, result]: [string, any]) => (
                      <div key={testName} className="p-3 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium">{testName}</span>
                          <Badge variant={result.status === 'success' ? 'default' : 'destructive'}>
                            {result.status === 'success' ? 'نجح' : 'فشل'}
                          </Badge>
                        </div>
                        
                        {result.status === 'success' && result.data && (
                          <details className="text-sm">
                            <summary className="cursor-pointer text-green-700">عرض البيانات</summary>
                            <pre className="bg-green-50 p-2 rounded mt-1 overflow-x-auto">
                              {JSON.stringify(result.data, null, 2)}
                            </pre>
                          </details>
                        )}
                        
                        {result.status === 'error' && (
                          <div className="text-sm text-red-700 bg-red-50 p-2 rounded">
                            {result.error}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default EdgeFunctionExamplesPage;
