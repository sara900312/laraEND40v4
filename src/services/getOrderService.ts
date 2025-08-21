import { supabase } from '@/integrations/supabase/client';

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
  division_details?: {
    is_divided: boolean;
    stores_count: number;
    completion_status: 'pending' | 'partial' | 'completed';
  };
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

export interface OrderItem {
  product_id: number;
  product_name: string;
  quantity: number;
  price: number;
  total_price: number;
  availability_status: 'available' | 'unavailable' | 'partial';
  available_quantity?: number;
}

export interface OrderResponse {
  order_id: string;
  response_type: 'available' | 'unavailable' | 'ready' | 'partial' | 'customer_rejected';
  items?: OrderItem[];
  notes?: string;
  estimated_time?: string;
}

export interface StoreResponseRequest {
  order_id: string;
  store_id: string;
  response_type: 'available' | 'unavailable' | 'ready' | 'partial';
  items?: {
    product_id: number;
    available_quantity: number;
    price?: number;
    notes?: string;
  }[];
  notes?: string;
  estimated_delivery_time?: string;
}

// جلب تفاصيل الطلب - حسب المثال الجديد
export async function getOrderDetails(
  orderId: string,
  options?: {
    storeId?: string;
    adminMode?: boolean;
    customerPhone?: string;
  }
): Promise<OrderDetails | null> {
  try {
    const url = new URL('https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1/get-order');
    url.searchParams.set('orderId', orderId);
    if (options?.adminMode) url.searchParams.set('adminMode', 'true');

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}` // المفتاح العمومي
    };

    // إضافة x-store-id للمتجر إذا ليس admin
    if (options?.storeId && !options?.adminMode) {
      headers['x-store-id'] = options.storeId;
      console.log(`📌 Adding x-store-id header: ${options.storeId}`);
    } else if (options?.adminMode) {
      console.log(`👤 Admin mode enabled - no x-store-id header needed`);
    } else {
      console.log(`ℹ️ No storeId provided and adminMode not set`);
    }

    console.log('📡 Fetching order:', url.toString(), 'Headers:', headers);

    console.log(`🔗 Fetching order details: ${url.toString()}`);
    console.log(`📋 Request headers:`, headers);

    const response = await fetch(url, {
      method: 'GET',
      headers
    });

    console.log(`📨 Response status: ${response.status} ${response.statusText}`);

    // Handle all HTTP status codes explicitly
    if (!response.ok) {
      let errorData;
      let errorMessage;

      try {
        errorData = await response.json();
        console.error(`❌ Server returned error:`, errorData);
      } catch (parseError) {
        console.error(`❌ Failed to parse error response:`, parseError);
        errorData = { error: `HTTP ${response.status}: ${response.statusText}` };
      }

      // Provide specific error messages based on status code
      switch (response.status) {
        case 400:
          errorMessage = errorData.error || `طلب غير صحيح - تحقق من معرف الطلب: ${orderId}`;
          break;
        case 401:
          errorMessage = 'خطأ في التوثيق - تحقق من مفاتيح API';
          break;
        case 403:
          if (options?.storeId) {
            errorMessage = `غير مصرح للمتجر ${options.storeId} بعرض هذا الطلب`;
          } else {
            errorMessage = 'غير مصرح لك بالوصول لهذا المورد';
          }
          break;
        case 404:
          errorMessage = `الطلب رقم ${orderId.slice(0, 8)} غير موجود في النظام`;
          break;
        case 500:
          errorMessage = 'خ��أ في الخادم - يرجى المحاولة مرة أخرى';
          break;
        case 502:
        case 503:
        case 504:
          errorMessage = 'الخدمة غير متاحة مؤقتاً - يرجى المحاولة مرة أخرى لاحقاً';
          break;
        default:
          errorMessage = errorData.error || `خطأ HTTP ${response.status}: ${response.statusText}`;
      }

      console.error(`❌ getOrderDetails HTTP ${response.status} Error:`, {
        orderId,
        options,
        status: response.status,
        statusText: response.statusText,
        errorData
      });

      throw new Error(errorMessage);
    }

    let data;
    try {
      data = await response.json();
      console.log(`✅ Order response data:`, data);
    } catch (parseError) {
      console.error(`❌ Failed to parse success response:`, parseError);
      throw new Error('خطأ في معالجة استجاب�� الخادم - الرجاء المحاولة مرة أخرى');
    }

    console.log('✅ Order data:', data.order);
    return data.order;

  } catch (error: any) {
    console.error('❌ Error fetching order:', error.message);
    return null;
  }
}

// رد المتجر على الطلب
export async function submitStoreResponse(request: StoreResponseRequest): Promise<boolean> {
  try {
    const baseUrl = import.meta.env.VITE_SUPABASE_EDGE_FUNCTIONS_BASE || 'https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1';
    const url = `${baseUrl}/store-orders`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`,
      'x-store-id': request.store_id
    };

    const body = {
      order_id: request.order_id,
      response_type: request.response_type,
      items: request.items,
      notes: request.notes,
      estimated_delivery_time: request.estimated_delivery_time
    };

    console.log('📡 Submitting store response:', url, 'Body:', body, 'Headers:', headers);

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    console.log(`📨 Response status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      let errorData;
      let errorMessage;

      try {
        errorData = await response.json();
        console.error(`❌ Server returned error:`, errorData);
      } catch (parseError) {
        console.error(`❌ Failed to parse error response:`, parseError);
        const errorText = await response.text().catch(() => 'Unknown error');
        errorData = { error: errorText || `HTTP ${response.status}: ${response.statusText}` };
      }

      // Provide specific error messages based on status code
      switch (response.status) {
        case 400:
          errorMessage = errorData.error || 'بيانات الرد غير صحيحة - تحقق من المعلومات المرسلة';
          break;
        case 401:
          errorMessage = 'خطأ في التوثيق - تحقق من مفاتيح API';
          break;
        case 403:
          errorMessage = `المتجر ${request.store_id} غير مصرح له بالرد على هذا الطلب`;
          break;
        case 404:
          errorMessage = `الطلب رقم ${request.order_id.slice(0, 8)} غير موجود أو غير متاح للمتجر`;
          break;
        case 409:
          errorMessage = 'تم الرد على هذا الطلب مسبقاً';
          break;
        case 500:
          errorMessage = 'خطأ في الخادم - يرجى المحاولة مرة أخرى';
          break;
        case 502:
        case 503:
        case 504:
          errorMessage = 'الخدمة غير متاحة مؤقتاً - يرجى المحاولة مرة أخرى لاحقاً';
          break;
        default:
          errorMessage = errorData.error || `خطأ HTTP ${response.status}: ${response.statusText}`;
      }

      console.error(`❌ submitStoreResponse HTTP ${response.status} Error:`, {
        orderId: request.order_id,
        storeId: request.store_id,
        responseType: request.response_type,
        status: response.status,
        statusText: response.statusText,
        errorData
      });

      throw new Error(errorMessage);
    }

    const data = await response.json();
    console.log('✅ تم إرسال رد المتجر بنجاح:', data);
    return true;

  } catch (error: any) {
    console.error('❌ Store response fetch failed:', error);
    return false;
  }
}

// رفض الزبون للطلب
export async function submitCustomerRejection(orderId: string, customerPhone?: string): Promise<boolean> {
  try {
    const baseUrl = import.meta.env.VITE_SUPABASE_EDGE_FUNCTIONS_BASE || 'https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1';
    const url = `${baseUrl}/get-order`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`
    };

    // إضافة customer phone إذا متوفر
    if (customerPhone) {
      headers['x-customer-phone'] = customerPhone;
    }

    const body = {
      order_id: orderId,
      response_type: 'customer_rejected'
    };

    console.log('📡 Submitting customer rejection:', url, 'Body:', body, 'Headers:', headers);

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Customer rejection error:', response.status, response.statusText, errorText);

      if (response.status === 403) {
        console.error('🚫 Forbidden: العميل غير مصرح له برفض هذا الطلب');
      } else if (response.status === 400) {
        console.error('⚠️ Bad Request: بيانات الرفض غير صحيحة');
      } else if (response.status === 404) {
        console.error('🔍 Not Found: الطلب غير موجود');
      }

      return false;
    }

    const data = await response.json();
    console.log('✅ تم رفض الطلب بنجاح:', data);
    return true;

  } catch (error: any) {
    console.error('❌ Customer rejection fetch failed:', error);
    return false;
  }
}

// إعداد قنوات Realtime
export function setupRealtimeChannels(
  onOrderUpdate?: (payload: any) => void,
  onNotificationUpdate?: (payload: any) => void
) {
  // قناة تحديثات الطلبات
  const ordersChannel = supabase.channel('orders_channel');
  if (onOrderUpdate) {
    ordersChannel.on('broadcast', { event: 'order_update' }, (payload) => {
      console.log('📦 Order Update:', payload);
      onOrderUpdate(payload);
    });
  }

  // قناة تحديثات الإشعارات
  const notificationsChannel = supabase.channel('notifications_channel');
  if (onNotificationUpdate) {
    notificationsChannel.on('broadcast', { event: 'notification_update' }, (payload) => {
      console.log('🔔 Notification Update:', payload);
      onNotificationUpdate(payload);
    });
  }

  // الاشتراك في القنوات
  ordersChannel.subscribe();
  notificationsChannel.subscribe();

  // إرجاع دالة لإلغاء الاشتراك
  return () => {
    ordersChannel.unsubscribe();
    notificationsChannel.unsubscribe();
  };
}

/**
 * جلب طلبات المتجر
 * Get store orders
 */
export async function getStoreOrders(storeId: string): Promise<OrderDetails[]> {
  try {
    const baseUrl = import.meta.env.VITE_SUPABASE_EDGE_FUNCTIONS_BASE || 'https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1';
    const url = `${baseUrl}/store-orders`;

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`,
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

      if (response.status === 403) {
        console.error('🚫 Forbidden: المتجر غير مصرح له بالوصول للطلبات');
      } else if (response.status === 404) {
        console.error('🔍 Not Found: لا توجد طلبات لهذا المتجر');
      }

      return [];
    }

    const data = await response.json();
    console.log('✅ تم جلب طلبات المتجر بنجاح:', data?.length || 0, 'orders');
    return data || [];

  } catch (error: any) {
    console.error('❌ Store orders fetch failed:', error);
    return [];
  }
}

/**
 * جلب طلبات العميل
 * Get customer orders
 */
export async function getCustomerOrders(customerPhone: string): Promise<OrderDetails[]> {
  try {
    const baseUrl = import.meta.env.VITE_SUPABASE_EDGE_FUNCTIONS_BASE || 'https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1';
    const url = new URL(`${baseUrl}/get-order`);

    // إضافة رقم الهاتف كمعامل
    url.searchParams.set('customerPhone', customerPhone);

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`,
      'x-customer-phone': customerPhone
    };

    console.log('📡 Fetching customer orders:', url.toString(), 'Phone:', customerPhone);

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Customer orders error:', response.status, response.statusText, errorText);

      if (response.status === 403) {
        console.error('🚫 Forbidden: العميل غير مصرح له بالوصول للطلبات');
      } else if (response.status === 404) {
        console.error('🔍 Not Found: لا توجد طلبات لهذا العميل');
      }

      return [];
    }

    const data = await response.json();
    console.log('✅ تم جلب طلبات العميل بنجاح:', data?.length || 0, 'orders');
    return data || [];

  } catch (error: any) {
    console.error('❌ Customer orders fetch failed:', error);
    return [];
  }
}

/**
 * جلب جميع الطلبات للمدير
 * Get all orders for admin
 */
export async function getAdminOrders(): Promise<OrderDetails[]> {
  try {
    const headers = {
      'Content-Type': 'application/json',
      'x-admin-mode': 'true'
    };

    const { data, error } = await supabase.functions.invoke('get-order', {
      method: 'GET',
      headers
    });

    if (error) {
      console.error('خطأ في جلب طلبات المدير:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('خطأ في استد��اء Edge Function:', error);
    return [];
  }
}

// إعادة تصدير getAdminOrders من الملف المنفصل
export { getAdminOrders } from './adminOrderService';

// function to setup realtime - moved to hooks file
