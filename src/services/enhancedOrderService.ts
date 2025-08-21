import { supabase } from '@/integrations/supabase/client';
import { StoreResponseRequest, CustomerRejectionRequest, Order } from '@/types/order';

/**
 * خدمة محسنة للتعامل مع الطلبات والردود الجديدة
 */

/**
 * إرسال رد المتجر (متوفر/غير متوفر)
 */
export async function submitStoreResponse(request: StoreResponseRequest): Promise<{
  success: boolean;
  error?: string;
  data?: any;
}> {
  try {
    console.log('📤 إرسال رد المتجر:', request);

    const { data, error } = await supabase.functions.invoke('get-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-request-type': 'store_response'
      },
      body: JSON.stringify({
        order_id: request.order_id,
        store_id: request.store_id,
        response_type: request.response_type,
        rejection_reason: request.rejection_reason
      })
    });

    if (error) {
      console.error('❌ خطأ في إرسال رد المتجر:', error);
      return { success: false, error: error.message };
    }

    console.log('✅ تم إرسال رد المتجر بنجاح:', data);
    return { success: true, data };

  } catch (error) {
    console.error('❌ خطأ غير متوقع في إرسال رد المتجر:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'خطأ غير معروف' 
    };
  }
}

/**
 * رفض الطلب من قبل الزبون
 */
export async function submitCustomerRejection(request: CustomerRejectionRequest): Promise<{
  success: boolean;
  error?: string;
  data?: any;
}> {
  try {
    console.log('📤 رفض الطلب من الزبون:', request);

    const { data, error } = await supabase.functions.invoke('get-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-request-type': 'customer_rejected'
      },
      body: JSON.stringify({
        order_id: request.order_id,
        rejection_reason: request.rejection_reason
      })
    });

    if (error) {
      console.error('❌ خطأ في رفض الطلب:', error);
      return { success: false, error: error.message };
    }

    console.log('✅ تم رفض الطلب من الزبون بنجاح:', data);
    return { success: true, data };

  } catch (error) {
    console.error('❌ خطأ غير متوقع في رفض الطلب:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'خطأ غير معروف' 
    };
  }
}

/**
 * جلب تفاصيل الطلب المحسنة من Edge Function
 */
export async function getEnhancedOrder(orderId: string): Promise<{
  success: boolean;
  error?: string;
  data?: Order;
}> {
  try {
    console.log('📊 جلب تفاصيل الطلب المحسنة:', orderId);

    const { data, error } = await supabase.functions.invoke('get-order', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-order-id': orderId
      }
    });

    if (error) {
      console.error('❌ خطأ في جلب تفاصيل الطلب:', error);
      return { success: false, error: error.message };
    }

    if (!data || !data.order) {
      return { success: false, error: 'لم يتم العثور على الطلب' };
    }

    // تحويل البيانات للتنسيق المطلوب
    const enhancedOrder: Order = {
      ...data.order,
      canCustomerReject: data.canCustomerReject,
      stores: data.stores || []
    };

    console.log('✅ تم جلب تفاصيل الطلب المحسنة:', enhancedOrder);
    return { success: true, data: enhancedOrder };

  } catch (error) {
    console.error('❌ خطأ غير متوقع في جلب تفاصيل الطلب:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'خطأ غير معروف' 
    };
  }
}

/**
 * جلب جميع الطلبات مع البيانات المحسنة
 */
export async function getEnhancedOrders(filters?: {
  status?: string;
  storeId?: string;
  limit?: number;
  offset?: number;
}): Promise<{
  success: boolean;
  error?: string;
  data?: Order[];
}> {
  try {
    console.log('📊 جلب قائمة الطلبات المحسنة:', filters);

    const { data, error } = await supabase.functions.invoke('get-order', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-request-type': 'list',
        ...(filters?.status && { 'x-filter-status': filters.status }),
        ...(filters?.storeId && { 'x-filter-store': filters.storeId }),
        ...(filters?.limit && { 'x-limit': filters.limit.toString() }),
        ...(filters?.offset && { 'x-offset': filters.offset.toString() })
      }
    });

    if (error) {
      console.error('❌ خطأ في جلب قائمة الطلبات:', error);
      return { success: false, error: error.message };
    }

    if (!data || !Array.isArray(data.orders)) {
      return { success: false, error: 'تنسيق البيانات غير صحيح' };
    }

    // تحويل البيانات للتنسيق المطلوب
    const enhancedOrders: Order[] = data.orders.map((orderData: any) => ({
      ...orderData.order,
      canCustomerReject: orderData.canCustomerReject,
      stores: orderData.stores || []
    }));

    console.log('✅ تم جلب قائمة الطلبات المحسنة:', enhancedOrders.length);
    return { success: true, data: enhancedOrders };

  } catch (error) {
    console.error('❌ خطأ غير متوقع في جلب قائمة الطلبات:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'خطأ غير معروف' 
    };
  }
}
