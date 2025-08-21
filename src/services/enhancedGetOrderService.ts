/**
 * Enhanced Get Order Service
 * كود الفرونت للتعامل مع الـ Edge Function الجديد بدون مشاكل CORS أو Authorization
 */

// Base URL for Edge Functions
const EDGE_FUNCTIONS_BASE_URL = 'https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1';

// Types
export interface OrderDetails {
  order_id: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  customer_city: string;
  order_code: string;
  order_status: 'pending' | 'available' | 'unavailable' | 'ready' | 'partial' | 'customer_rejected' | 'completed';
  total_amount: number;
  order_details: string;
  created_at: string;
  updated_at?: string;
  items: OrderItem[];
  stores: StoreResponse[];
  can_customer_reject: boolean;
  customer_rejected?: boolean;
  rejection_reason?: string;
  estimated_delivery_time?: string;
}

export interface OrderItem {
  product_id: number;
  product_name: string;
  quantity: number;
  price: number;
  total_price: number;
  availability_status: 'available' | 'unavailable' | 'partial';
  available_quantity?: number;
}

export interface StoreResponse {
  store_id: string;
  store_name: string;
  response_type: 'available' | 'unavailable' | 'ready' | 'partial' | 'pending';
  response_date?: string;
  items?: OrderItem[];
  total_amount?: number;
  notes?: string;
}

/**
 * 1️⃣ إعداد fetch للـ GET (جلب تفاصيل الطلب)
 */
export async function fetchOrder(
  orderId: string, 
  adminMode: boolean = false, 
  storeId?: string
): Promise<OrderDetails | null> {
  try {
    const url = new URL(`${EDGE_FUNCTIONS_BASE_URL}/get-order`);
    url.searchParams.set('orderId', orderId);
    if (adminMode) url.searchParams.set('adminMode', 'true');

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}` // المفتاح العمومي
    };

    // ضع هنا ID المتجر إذا ليس admin
    if (storeId && !adminMode) {
      headers['x-store-id'] = storeId;
    }

    console.log('📡 Fetching order:', {
      url: url.toString(),
      orderId,
      adminMode,
      storeId,
      headers: { ...headers, Authorization: 'Bearer [HIDDEN]' }
    });

    const response = await fetch(url, {
      method: 'GET',
      headers
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('❌ Server error:', response.status, data.error || 'Failed to fetch order');
      throw new Error(data.error || 'Failed to fetch order');
    }

    console.log('✅ Order data received:', data.order);
    return data.order;

  } catch (error: any) {
    console.error('❌ Error fetching order:', error.message);
    return null;
  }
}

/**
 * 2️⃣ إعداد fetch للـ POST (رد المتجر أو رفض الزبون)
 */
export async function respondOrder(
  orderId: string, 
  responseType: 'available' | 'unavailable' | 'customer_rejected', 
  storeId?: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const url = `${EDGE_FUNCTIONS_BASE_URL}/get-order`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`
    };

    // إضافة store ID إذا كان رد متجر
    if (storeId && responseType !== 'customer_rejected') {
      headers['x-store-id'] = storeId;
    }

    const body = {
      order_id: orderId,
      response_type: responseType
    };

    console.log('📡 Responding to order:', {
      url,
      orderId,
      responseType,
      storeId,
      body,
      headers: { ...headers, Authorization: 'Bearer [HIDDEN]' }
    });

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('❌ Response error:', response.status, data.error || 'Failed to respond to order');
      return {
        success: false,
        error: data.error || 'Failed to respond to order'
      };
    }

    console.log('✅ Response success:', data.message);
    return {
      success: true,
      message: data.message
    };

  } catch (error: any) {
    console.error('❌ Error responding to order:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * 3️⃣ مثال استخدام متقدم - جلب بيانات ا��طلب مع معالجة الأخطاء
 */
export async function getOrderWithErrorHandling(
  orderId: string,
  options?: {
    storeId?: string;
    adminMode?: boolean;
    retryCount?: number;
  }
): Promise<{ order: OrderDetails | null; error?: string }> {
  const retryCount = options?.retryCount || 3;
  
  for (let attempt = 1; attempt <= retryCount; attempt++) {
    try {
      console.log(`🔄 Attempt ${attempt}/${retryCount} to fetch order ${orderId}`);
      
      const order = await fetchOrder(
        orderId, 
        options?.adminMode || false, 
        options?.storeId
      );
      
      if (order) {
        return { order };
      }
      
      if (attempt === retryCount) {
        return { 
          order: null, 
          error: `Failed to fetch order after ${retryCount} attempts` 
        };
      }
      
      // انتظار قبل المحاولة التالية
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      
    } catch (error: any) {
      console.error(`❌ Attempt ${attempt} failed:`, error.message);
      
      if (attempt === retryCount) {
        return { 
          order: null, 
          error: error.message 
        };
      }
    }
  }
  
  return { order: null, error: 'Unexpected error' };
}

/**
 * 4️⃣ رد المتجر مع تفاصيل الأصناف
 */
export async function respondOrderWithItems(
  orderId: string,
  responseType: 'available' | 'unavailable' | 'ready' | 'partial',
  storeId: string,
  items?: Array<{
    product_id: number;
    available_quantity: number;
    price?: number;
    notes?: string;
  }>,
  options?: {
    notes?: string;
    estimated_delivery_time?: string;
  }
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const url = `${EDGE_FUNCTIONS_BASE_URL}/store-orders`;
    
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`,
      'x-store-id': storeId
    };

    const body = {
      order_id: orderId,
      response_type: responseType,
      items,
      notes: options?.notes,
      estimated_delivery_time: options?.estimated_delivery_time
    };

    console.log('📡 Responding with items:', {
      url,
      orderId,
      responseType,
      storeId,
      itemsCount: items?.length || 0,
      body
    });

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('❌ Store response error:', response.status, data.error);
      return {
        success: false,
        error: data.error || 'Failed to respond to order'
      };
    }

    console.log('✅ Store response success:', data.message);
    return {
      success: true,
      message: data.message
    };

  } catch (error: any) {
    console.error('❌ Error in store response:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * 5️⃣ رفض الطلب من الزبون
 */
export async function customerRejectOrder(
  orderId: string,
  customerPhone?: string,
  rejectionReason?: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`
    };

    // إضافة رقم هاتف الزبون إذا متوفر
    if (customerPhone) {
      headers['x-customer-phone'] = customerPhone;
    }

    const body = {
      order_id: orderId,
      response_type: 'customer_rejected',
      rejection_reason: rejectionReason
    };

    console.log('📡 Customer rejecting order:', {
      orderId,
      customerPhone,
      rejectionReason,
      body
    });

    const result = await respondOrder(orderId, 'customer_rejected');
    
    if (result.success) {
      console.log('✅ Customer rejection successful');
    } else {
      console.error('❌ Customer rejection failed:', result.error);
    }
    
    return result;

  } catch (error: any) {
    console.error('❌ Error in customer rejection:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * 6️⃣ جلب طلبات المتجر
 */
export async function getStoreOrders(storeId: string): Promise<OrderDetails[]> {
  try {
    const url = `${EDGE_FUNCTIONS_BASE_URL}/store-orders`;
    
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`,
      'x-store-id': storeId
    };

    console.log('📡 Fetching store orders:', { url, storeId });

    const response = await fetch(url, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Store orders error:', response.status, errorText);
      return [];
    }

    const data = await response.json();
    console.log('✅ Store orders fetched:', data?.length || 0, 'orders');
    return data || [];

  } catch (error: any) {
    console.error('❌ Error fetching store orders:', error.message);
    return [];
  }
}

/**
 * 7️⃣ جلب جميع الطلبات للمدير
 */
export async function getAdminOrders(): Promise<OrderDetails[]> {
  try {
    const url = new URL(`${EDGE_FUNCTIONS_BASE_URL}/get-order`);
    url.searchParams.set('adminMode', 'true');
    
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`,
      'x-admin-mode': 'true'
    };

    console.log('📡 Fetching admin orders:', url.toString());

    const response = await fetch(url, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Admin orders error:', response.status, errorText);
      return [];
    }

    const data = await response.json();
    console.log('✅ Admin orders fetched:', data?.length || 0, 'orders');
    return data || [];

  } catch (error: any) {
    console.error('❌ Error fetching admin orders:', error.message);
    return [];
  }
}

/**
 * 8️⃣ اختبار الاتصال بالـ Edge Function
 */
export async function testEdgeFunctionConnection(): Promise<{
  success: boolean;
  message: string;
  latency?: number;
}> {
  try {
    const startTime = Date.now();
    
    // اختبار بسيط للاتصال
    const url = new URL(`${EDGE_FUNCTIONS_BASE_URL}/get-order`);
    url.searchParams.set('orderId', 'test-connectivity');
    url.searchParams.set('adminMode', 'true');
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`
      }
    });

    const latency = Date.now() - startTime;
    
    // حتى لو كان الرد خطأ، المهم أن الاتصال يعمل
    console.log('🔌 Edge Function connection test:', {
      status: response.status,
      latency: `${latency}ms`
    });

    return {
      success: true,
      message: `Connection successful (${latency}ms)`,
      latency
    };

  } catch (error: any) {
    console.error('❌ Edge Function connection failed:', error.message);
    return {
      success: false,
      message: `Connection failed: ${error.message}`
    };
  }
}

// إعادة تصدير الدوال الرئيسية للاستخدام السهل
export {
  fetchOrder as getOrder,
  respondOrder as submitOrderResponse,
  getOrderWithErrorHandling as getOrderSafe,
  respondOrderWithItems as submitStoreResponse,
  customerRejectOrder as rejectOrder
};

export default {
  fetchOrder,
  respondOrder,
  getOrderWithErrorHandling,
  respondOrderWithItems,
  customerRejectOrder,
  getStoreOrders,
  getAdminOrders,
  testEdgeFunctionConnection
};
