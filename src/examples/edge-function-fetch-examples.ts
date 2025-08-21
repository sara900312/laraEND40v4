/**
 * أمثلة كاملة لطريقة استخدام fetch مع Edge Functions
 * Complete examples for using fetch with Edge Functions
 */

// الإعدادات الأساسية
const EDGE_FUNCTIONS_BASE_URL = import.meta.env.VITE_SUPABASE_EDGE_FUNCTIONS_BASE || 'https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

/**
 * مثال 1: جلب تفاصيل طلب واحد
 * Example 1: Fetch single order details
 */
export async function fetchOrderExample(
  orderId: string, 
  storeId?: string, 
  adminMode: boolean = false,
  customerPhone?: string
) {
  try {
    // بناء URL مع المعاملات
    const url = new URL(`${EDGE_FUNCTIONS_BASE_URL}/get-order`);
    url.searchParams.set('orderId', orderId);
    
    if (adminMode) {
      url.searchParams.set('adminMode', 'true');
    }
    
    if (customerPhone) {
      url.searchParams.set('customerPhone', customerPhone);
    }

    // إعداد Headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
    };

    // إضافة store-id إذا كان المستخدم متجر
    if (storeId && !adminMode) {
      headers['x-store-id'] = storeId;
    }

    // إضافة admin mode header
    if (adminMode) {
      headers['x-admin-mode'] = 'true';
    }

    // إضافة customer phone header
    if (customerPhone) {
      headers['x-customer-phone'] = customerPhone;
    }

    console.log('📡 Fetching order:', url.toString(), 'Headers:', headers);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      // طباعة تفاصيل الخطأ من السيرفر
      const errorText = await response.text();
      console.error('❌ Server error:', response.status, response.statusText, errorText);
      
      // معالجة أخطاء محددة
      switch (response.status) {
        case 400:
          throw new Error('🔧 Bad Request: معاملات الطلب غير صحيحة');
        case 401:
          throw new Error('🔐 Unauthorized: غير مصرح بالوصول');
        case 403:
          throw new Error('🚫 Forbidden: لا توجد صلاحية للوصول لهذا الطلب');
        case 404:
          throw new Error('🔍 Not Found: الطلب غير موجود');
        case 500:
          throw new Error('💥 Internal Server Error: خطأ في الخادم');
        default:
          throw new Error(`Server error: ${response.status} ${response.statusText}`);
      }
    }

    const data = await response.json();
    console.log('✅ Order data:', data);
    return data;
    
  } catch (error: any) {
    console.error('❌ Fetch failed:', error);
    
    // معالجة أخطاء الشبكة
    if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
      console.error('🌐 Network error: مشكلة في الاتصال بالإنترنت');
    } else if (error.name === 'AbortError') {
      console.error('⏱️ Request timeout: انتهت مهلة الطلب');
    }
    
    throw error;
  }
}

/**
 * مثال 2: جلب جميع طلبات المتجر
 * Example 2: Fetch all store orders
 */
export async function fetchStoreOrdersExample(storeId: string) {
  try {
    const url = `${EDGE_FUNCTIONS_BASE_URL}/store-orders`;

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'x-store-id': storeId
    };

    console.log('📡 Fetching store orders:', url, 'Store ID:', storeId);

    const response = await fetch(url, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Store orders error:', response.status, response.statusText, errorText);
      return [];
    }

    const data = await response.json();
    console.log('✅ Store orders:', data?.length || 0, 'orders');
    return data || [];
    
  } catch (error: any) {
    console.error('❌ Store orders fetch failed:', error);
    return [];
  }
}

/**
 * مثال 3: رد المتجر على طلب (POST)
 * Example 3: Store response to order (POST)
 */
export async function submitStoreResponseExample(
  orderId: string,
  storeId: string,
  responseType: 'available' | 'unavailable' | 'ready' | 'partial',
  notes?: string,
  items?: any[]
) {
  try {
    const url = `${EDGE_FUNCTIONS_BASE_URL}/store-orders`;

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'x-store-id': storeId
    };

    const body = {
      order_id: orderId,
      response_type: responseType,
      notes: notes || '',
      items: items || [],
      timestamp: new Date().toISOString()
    };

    console.log('📡 Submitting store response:', url, 'Body:', body, 'Headers:', headers);

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Store response error:', response.status, response.statusText, errorText);
      return false;
    }

    const data = await response.json();
    console.log('✅ Store response submitted:', data);
    return true;
    
  } catch (error: any) {
    console.error('❌ Store response fetch failed:', error);
    return false;
  }
}

/**
 * مثال 4: رفض العميل للطلب
 * Example 4: Customer order rejection
 */
export async function submitCustomerRejectionExample(
  orderId: string,
  customerPhone: string,
  rejectionReason?: string
) {
  try {
    const url = `${EDGE_FUNCTIONS_BASE_URL}/get-order`;

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'x-customer-phone': customerPhone
    };

    const body = {
      order_id: orderId,
      response_type: 'customer_rejected',
      rejection_reason: rejectionReason || 'لم يتم تحديد سبب الرفض',
      timestamp: new Date().toISOString()
    };

    console.log('📡 Submitting customer rejection:', url, 'Body:', body);

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Customer rejection error:', response.status, response.statusText, errorText);
      return false;
    }

    const data = await response.json();
    console.log('✅ Customer rejection submitted:', data);
    return true;
    
  } catch (error: any) {
    console.error('❌ Customer rejection fetch failed:', error);
    return false;
  }
}

/**
 * مثال 5: جلب طلبات المدير مع معالجة شاملة للأخطاء
 * Example 5: Fetch admin orders with comprehensive error handling
 */
export async function fetchAdminOrdersExample() {
  try {
    const url = new URL(`${EDGE_FUNCTIONS_BASE_URL}/get-order`);
    url.searchParams.set('adminMode', 'true');

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'x-admin-mode': 'true'
    };

    console.log('📡 Fetching admin orders:', url.toString());

    // إضافة timeout للطلب
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 ثانية

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers,
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Admin orders error:', response.status, response.statusText, errorText);
      
      // معالجة مخصصة لكل نوع خطأ
      const errorMap: Record<number, string> = {
        400: 'طلب غير صحيح - تحقق من المعاملات',
        401: 'غير مصرح - يرجى تسجيل الدخول',
        403: 'محظور - لا توجد صلاحيات إدارة',
        404: 'غير موجود - الخدمة غير متاحة',
        429: 'كثرة الطلبات - يرجى المحاولة لاحقاً',
        500: 'خطأ خادم - يرجى المحاولة لاحقاً',
        502: 'خطأ بوابة - الخدمة غير متاحة مؤقتاً',
        503: 'خدمة غير متاحة - يرجى المحاولة لاحقاً'
      };

      const errorMessage = errorMap[response.status] || `خطأ غير معروف: ${response.status}`;
      throw new Error(errorMessage);
    }

    const data = await response.json();
    console.log('✅ Admin orders fetched:', data?.length || 0, 'orders');
    return data || [];
    
  } catch (error: any) {
    console.error('❌ Admin orders fetch failed:', error);
    
    if (error.name === 'AbortError') {
      console.error('⏱️ Request was aborted due to timeout');
      throw new Error('انتهت مهلة الطلب - يرجى المحاولة مرة أخرى');
    }
    
    if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
      console.error('🌐 Network connectivity issue');
      throw new Error('مشكلة في الاتصال - تحقق من اتصالك بالإنترنت');
    }
    
    throw error;
  }
}

/**
 * دالة مساعدة لاختبار اتصال Edge Functions
 * Helper function to test Edge Functions connectivity
 */
export async function testEdgeFunctionsConnection() {
  const tests = [
    {
      name: 'Admin Orders',
      test: () => fetchAdminOrdersExample()
    },
    {
      name: 'Store Orders',
      test: () => fetchStoreOrdersExample('test-store-123')
    },
    {
      name: 'Single Order',
      test: () => fetchOrderExample('test-order-123', undefined, true)
    }
  ];

  const results = [];

  for (const test of tests) {
    try {
      console.log(`🧪 Testing ${test.name}...`);
      const startTime = Date.now();
      
      await test.test();
      
      const duration = Date.now() - startTime;
      results.push({
        name: test.name,
        status: 'success',
        duration,
        message: `نجح في ${duration}ms`
      });
      
    } catch (error: any) {
      results.push({
        name: test.name,
        status: 'error',
        message: error.message || error.toString(),
        error
      });
    }
  }

  console.log('📊 Test Results:', results);
  return results;
}

// تصدير جميع الأمثلة
export const EdgeFunctionExamples = {
  fetchOrder: fetchOrderExample,
  fetchStoreOrders: fetchStoreOrdersExample,
  submitStoreResponse: submitStoreResponseExample,
  submitCustomerRejection: submitCustomerRejectionExample,
  fetchAdminOrders: fetchAdminOrdersExample,
  testConnection: testEdgeFunctionsConnection
};

export default EdgeFunctionExamples;
