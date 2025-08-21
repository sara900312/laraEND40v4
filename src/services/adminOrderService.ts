import type { OrderDetails } from './getOrderService';

/**
 * جلب جميع الطلبات للمدير بالنمط الجديد
 * Get all orders for admin using new fetch pattern
 */
export async function getAdminOrders(): Promise<OrderDetails[]> {
  try {
    const baseUrl = import.meta.env.VITE_SUPABASE_EDGE_FUNCTIONS_BASE || 'https://wkzjovhlljeaqzoytpeb.supabase.co/functions/v1';
    const url = new URL(`${baseUrl}/get-order`);
    
    // إضافة adminMode كمعامل
    url.searchParams.set('adminMode', 'true');

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}`,
      'x-admin-mode': 'true'
    };

    console.log('📡 Fetching admin orders:', url.toString());

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Admin orders error:', response.status, response.statusText, errorText);
      
      if (response.status === 403) {
        console.error('🚫 Forbidden: غير مصرح بالوصول كمدير');
      } else if (response.status === 401) {
        console.error('🔐 Unauthorized: يرجى تسجيل الدخول كمدير');
      } else if (response.status === 500) {
        console.error('💥 Internal Server Error: خطأ في الخادم');
      }
      
      return [];
    }

    const data = await response.json();
    console.log('✅ تم جلب طلبات المدير بنجاح:', data?.length || 0, 'orders');
    return data || [];
    
  } catch (error: any) {
    console.error('❌ Admin orders fetch failed:', error);
    
    // معالجة أخطاء الشبكة
    if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
      console.error('🌐 Network error: مشكلة في الاتصال بالإنترنت');
    } else if (error.name === 'AbortError') {
      console.error('⏱️ Request timeout: انتهت مهلة الطلب');
    }
    
    return [];
  }
}

export default getAdminOrders;
