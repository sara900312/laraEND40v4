import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { submitCustomerRejection } from '@/services/enhancedOrderService';
import { XCircle, AlertTriangle } from 'lucide-react';
import { Order } from '@/types/order';

interface CustomerRejectButtonProps {
  order: Order;
  onRejectionSuccess?: (orderId: string) => void;
  disabled?: boolean;
}

export function CustomerRejectButton({ 
  order, 
  onRejectionSuccess,
  disabled = false 
}: CustomerRejectButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const { toast } = useToast();

  // إخفاء الزر إذا لم يكن الزبون قادراً على الرفض
  if (!order.canCustomerReject) {
    return null;
  }

  // إخفاء الزر إذا تم رفض الطلب بالفعل
  if (order.order_status === 'customer_rejected' || order.store_response_status === 'customer_rejected') {
    return (
      <Badge variant="destructive" className="bg-purple-100 text-purple-800">
        <XCircle className="w-3 h-3 mr-1" />
        تم رفض الطلب من الزبون
      </Badge>
    );
  }

  const handleSubmitRejection = async () => {
    if (!rejectionReason.trim()) {
      toast({
        title: "مطلوب",
        description: "يرجى إدخال سبب رفض الطلب",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await submitCustomerRejection({
        order_id: order.id,
        rejection_reason: rejectionReason.trim()
      });

      if (result.success) {
        toast({
          title: "تم رفض الطلب ✅",
          description: "تم رفض الطلب من قبل الزبون وإرسال الإشعار للمدير"
        });

        setIsOpen(false);
        setRejectionReason('');
        
        if (onRejectionSuccess) {
          onRejectionSuccess(order.id);
        }
      } else {
        toast({
          title: "خطأ في رفض الطلب",
          description: result.error || "حدث خطأ غير متوقع",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('خطأ في رفض الطلب:', error);
      toast({
        title: "خطأ",
        description: "حدث خطأ أثناء رفض الطلب",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="destructive"
          size="sm"
          disabled={disabled}
          className="bg-purple-600 hover:bg-purple-700"
        >
          <XCircle className="w-4 h-4 mr-2" />
          رفض الطلب
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            رفض الطلب
          </DialogTitle>
          <DialogDescription>
            هل أنت متأكد من رغبتك في رفض هذا الطلب؟ 
            <br />
            <strong>رقم الطلب:</strong> {order.order_code || order.id.slice(0, 8)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="rejection-reason">سبب رفض الطلب *</Label>
            <Textarea
              id="rejection-reason"
              placeholder="يرجى كتابة سبب رفض الطلب..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={4}
              className="mt-2"
              disabled={isSubmitting}
            />
          </div>

          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-red-800">
                <p className="font-semibold mb-1">ت��بيه:</p>
                <p>عند رفض الطلب، سيتم إشعار المدير ولن تتمكن من التراجع عن هذا القرار.</p>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="flex gap-2 justify-end">
          <Button
            variant="outline"
            onClick={() => setIsOpen(false)}
            disabled={isSubmitting}
          >
            إلغاء
          </Button>
          
          <Button
            variant="destructive"
            onClick={handleSubmitRejection}
            disabled={isSubmitting || !rejectionReason.trim()}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                جارٍ الرفض...
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 mr-2" />
                تأكيد الرفض
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
