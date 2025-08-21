import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { submitStoreResponse } from '@/services/enhancedOrderService';
import { Check, X, Package, AlertCircle, Clock } from 'lucide-react';
import { Order, StoreResponseType } from '@/types/order';

interface EnhancedStoreResponsePanelProps {
  order: Order;
  storeId: string;
  storeName?: string;
  onResponseSuccess?: (orderId: string, responseType: StoreResponseType) => void;
}

export function EnhancedStoreResponsePanel({ 
  order, 
  storeId, 
  storeName,
  onResponseSuccess 
}: EnhancedStoreResponsePanelProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedResponse, setSelectedResponse] = useState<StoreResponseType | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const { toast } = useToast();

  // التحقق من حالة الرد الحالية
  const currentStoreStatus = order.stores?.find(s => s.id === storeId)?.status;
  const hasResponded = currentStoreStatus && currentStoreStatus !== 'pending';

  // إذا تم الرد بالفعل، عرض الحالة فقط
  if (hasResponded) {
    const storeData = order.stores?.find(s => s.id === storeId);
    
    return (
      <Card className={`border-2 ${
        currentStoreStatus === 'available' 
          ? 'border-green-200 bg-green-50' 
          : 'border-red-200 bg-red-50'
      }`}>
        <CardHeader>
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            {currentStoreStatus === 'available' ? (
              <Check className="w-4 h-4 text-green-600" />
            ) : (
              <X className="w-4 h-4 text-red-600" />
            )}
            {storeName || 'المتجر'}
            <Badge 
              variant="secondary" 
              className={
                currentStoreStatus === 'available' 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }
            >
              {currentStoreStatus === 'available' ? 'متوفر' : 'غير متوفر'}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              تم إرسال الرد بنجاح
            </p>
            
            {storeData?.response_at && (
              <p className="text-xs text-gray-500">
                وقت الرد: {new Date(storeData.response_at).toLocaleString('ar-SA')}
              </p>
            )}
            
            {currentStoreStatus === 'unavailable' && storeData?.rejection_reason && (
              <div className="bg-red-100 border border-red-200 rounded p-2">
                <p className="text-xs font-medium text-red-800 mb-1">سبب عدم التوفر:</p>
                <p className="text-xs text-red-700">{storeData.rejection_reason}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  const handleSubmitResponse = async (responseType: StoreResponseType) => {
    if (responseType === 'unavailable' && !rejectionReason.trim()) {
      toast({
        title: "مطلوب",
        description: "يرجى إدخال سبب عدم توفر المنتج",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await submitStoreResponse({
        order_id: order.id,
        store_id: storeId,
        response_type: responseType,
        rejection_reason: responseType === 'unavailable' ? rejectionReason.trim() : undefined
      });

      if (result.success) {
        toast({
          title: `تم إرسال الرد ✅`,
          description: responseType === 'available' 
            ? "تم تأكيد توفر المنتج" 
            : "تم إبلاغ المدير بعدم توفر المنتج"
        });

        if (onResponseSuccess) {
          onResponseSuccess(order.id, responseType);
        }
      } else {
        toast({
          title: "خطأ في إرسال الرد",
          description: result.error || "حدث خطأ غير متوقع",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('خطأ في إرسال رد المتجر:', error);
      toast({
        title: "خط��",
        description: "حدث خطأ أثناء إرسال الرد",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
      setSelectedResponse(null);
      setRejectionReason('');
    }
  };

  return (
    <Card className="border-2 border-orange-200 bg-orange-50">
      <CardHeader>
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Package className="w-4 h-4 text-orange-600" />
          {storeName || 'المتجر'}
          <Badge variant="secondary" className="bg-orange-100 text-orange-800">
            <Clock className="w-3 h-3 mr-1" />
            في الانتظار
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* معلومات الطلب */}
        <div className="bg-white rounded-lg p-3 border">
          <div className="text-xs font-medium text-gray-700 mb-2">تفاصيل الطلب:</div>
          <div className="space-y-1 text-xs text-gray-600">
            <p><strong>رقم الطلب:</strong> {order.order_code || order.id.slice(0, 8)}</p>
            <p><strong>العميل:</strong> {order.customer_name}</p>
            <p><strong>المبلغ الإجمالي:</strong> {order.total_amount?.toLocaleString()} ر.س</p>
          </div>
        </div>

        {/* أزرار الرد */}
        {!selectedResponse && (
          <div className="flex gap-3">
            <Button
              onClick={() => setSelectedResponse('available')}
              disabled={isSubmitting}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              <Check className="w-4 h-4 mr-2" />
              متوفر
            </Button>
            
            <Button
              onClick={() => setSelectedResponse('unavailable')}
              disabled={isSubmitting}
              variant="destructive"
              className="flex-1"
            >
              <X className="w-4 h-4 mr-2" />
              غير متوفر
            </Button>
          </div>
        )}

        {/* تأكيد التوفر */}
        {selectedResponse === 'available' && (
          <div className="space-y-3 bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium text-green-800">تأكيد توفر المنتج</span>
            </div>
            
            <p className="text-xs text-green-700">
              بالضغط على "تأكيد"، سيتم إشعار المدير بتوفر المنتج وجاهزيته للتسليم.
            </p>
            
            <div className="flex gap-2">
              <Button
                onClick={() => handleSubmitResponse('available')}
                disabled={isSubmitting}
                size="sm"
                className="bg-green-600 hover:bg-green-700"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    جارٍ الإرسال...
                  </>
                ) : (
                  <>
                    <Check className="w-3 h-3 mr-2" />
                    تأكيد التوفر
                  </>
                )}
              </Button>
              
              <Button
                onClick={() => setSelectedResponse(null)}
                disabled={isSubmitting}
                variant="outline"
                size="sm"
              >
                إلغاء
              </Button>
            </div>
          </div>
        )}

        {/* تأكيد عدم التوفر */}
        {selectedResponse === 'unavailable' && (
          <div className="space-y-3 bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <X className="w-4 h-4 text-red-600" />
              <span className="text-sm font-medium text-red-800">عدم توفر المنتج</span>
            </div>
            
            <div>
              <Label htmlFor="rejection-reason" className="text-xs font-medium text-red-800">
                سبب عدم التوفر *
              </Label>
              <Textarea
                id="rejection-reason"
                placeholder="يرجى كتابة سبب عدم توفر المنتج..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
                className="mt-1 text-xs"
                disabled={isSubmitting}
              />
            </div>
            
            <div className="flex gap-2">
              <Button
                onClick={() => handleSubmitResponse('unavailable')}
                disabled={isSubmitting || !rejectionReason.trim()}
                size="sm"
                variant="destructive"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    جارٍ الإرسال...
                  </>
                ) : (
                  <>
                    <X className="w-3 h-3 mr-2" />
                    تأكيد عدم التوفر
                  </>
                )}
              </Button>
              
              <Button
                onClick={() => {
                  setSelectedResponse(null);
                  setRejectionReason('');
                }}
                disabled={isSubmitting}
                variant="outline"
                size="sm"
              >
                إلغاء
              </Button>
            </div>
          </div>
        )}

        {/* رسالة تنبيه */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-blue-800">
              <p className="font-medium mb-1">تنبيه:</p>
              <p>بعد إرسال الرد، لن تتمكن من تغييره. يرجى التأكد من اختيارك قبل الإرسال.</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
