import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { OrderStore } from '@/types/order';
import { Check, X, Clock, Package } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';

interface EnhancedStoreResponsesProps {
  stores: OrderStore[];
  title?: string;
  showProducts?: boolean;
}

export function EnhancedStoreResponses({ 
  stores, 
  title = "ردود المتاجر",
  showProducts = false 
}: EnhancedStoreResponsesProps) {
  
  if (!stores || stores.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-500">لا توجد متاجر مرتبطة بهذا الطلب</p>
        </CardContent>
      </Card>
    );
  }

  const getStatusIcon = (status: OrderStore['status']) => {
    switch (status) {
      case 'available':
        return <Check className="w-4 h-4 text-green-600" />;
      case 'unavailable':
        return <X className="w-4 h-4 text-red-600" />;
      case 'pending':
      default:
        return <Clock className="w-4 h-4 text-yellow-600" />;
    }
  };

  const getStatusBadge = (status: OrderStore['status']) => {
    switch (status) {
      case 'available':
        return (
          <Badge variant="secondary" className="bg-green-100 text-green-800">
            <Check className="w-3 h-3 mr-1" />
            متوفر
          </Badge>
        );
      case 'unavailable':
        return (
          <Badge variant="destructive" className="bg-red-100 text-red-800">
            <X className="w-3 h-3 mr-1" />
            غير متوفر
          </Badge>
        );
      case 'pending':
      default:
        return (
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
            <Clock className="w-3 h-3 mr-1" />
            في ��لانتظار
          </Badge>
        );
    }
  };

  const formatResponseTime = (responseAt?: string) => {
    if (!responseAt) return null;
    
    try {
      return formatDistanceToNow(new Date(responseAt), { 
        addSuffix: true, 
        locale: ar 
      });
    } catch {
      return 'وقت غير محدد';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Package className="w-4 h-4" />
          {title}
          <Badge variant="outline" className="ml-2">
            {stores.length} متجر
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {stores.map((store, index) => (
          <div
            key={store.id || index}
            className="border rounded-lg p-3 space-y-2"
          >
            {/* معلومات المتجر والحالة */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {getStatusIcon(store.status)}
                <span className="font-medium text-sm">{store.name}</span>
              </div>
              {getStatusBadge(store.status)}
            </div>

            {/* وقت ��لاستجابة */}
            {store.response_at && (
              <div className="text-xs text-gray-500">
                رد منذ: {formatResponseTime(store.response_at)}
              </div>
            )}

            {/* سبب الرفض */}
            {store.status === 'unavailable' && store.rejection_reason && (
              <div className="bg-red-50 border border-red-200 rounded p-2">
                <div className="text-xs font-medium text-red-800 mb-1">سبب عدم التوفر:</div>
                <div className="text-xs text-red-700">{store.rejection_reason}</div>
              </div>
            )}

            {/* المنتجات المرتبطة */}
            {showProducts && store.products && store.products.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-gray-700">المنتجات:</div>
                <div className="space-y-1">
                  {store.products.map((product, productIndex) => (
                    <div
                      key={product.id || productIndex}
                      className="flex items-center justify-between text-xs bg-gray-50 rounded p-2"
                    >
                      <span>{product.product_name}</span>
                      <div className="flex items-center gap-2">
                        <span>الكمية: {product.quantity}</span>
                        {product.price_sar && (
                          <span>السعر: {product.price_sar.toLocaleString()} ر.س</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}

        {/* ملخص الحالات */}
        <div className="border-t pt-3 mt-4">
          <div className="flex items-center justify-between text-xs text-gray-600">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Check className="w-3 h-3 text-green-600" />
                متوفر: {stores.filter(s => s.status === 'available').length}
              </span>
              <span className="flex items-center gap-1">
                <X className="w-3 h-3 text-red-600" />
                غير متوفر: {stores.filter(s => s.status === 'unavailable').length}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-yellow-600" />
                في الانتظار: {stores.filter(s => s.status === 'pending').length}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
