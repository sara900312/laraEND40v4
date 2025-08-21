import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, RefreshCw, Bug } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('❌ ErrorBoundary caught an error:', error, errorInfo);
    
    this.setState({
      error,
      errorInfo,
    });

    // Call optional error handler
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  private handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  private getErrorType = (error: Error): string => {
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      return 'network';
    }
    if (error.message.includes('ChunkLoadError') || error.message.includes('Loading chunk')) {
      return 'chunk';
    }
    if (error.message.includes('Cannot read properties') || error.message.includes('is not a function')) {
      return 'runtime';
    }
    return 'unknown';
  };

  private getErrorMessage = (error: Error): { title: string; description: string } => {
    const errorType = this.getErrorType(error);
    
    switch (errorType) {
      case 'network':
        return {
          title: 'خطأ في الاتصال بالشبكة',
          description: 'تأكد من اتصالك بالإنترنت وحاول مرة أخرى. إذا استمرت المشكلة، قد تكون الخدمة غير متاحة مؤقتاً.',
        };
      case 'chunk':
        return {
          title: 'خطأ في تحميل التطبيق',
          description: 'حدث خطأ أثناء تحميل جزء من التطبيق. قم بإعادة تحديث الصفحة لحل المشكلة.',
        };
      case 'runtime':
        return {
          title: 'خطأ في تشغيل التطبيق',
          description: 'حدث خطأ غير متوقع في التطبيق. يرجى المحاولة مرة أخرى.',
        };
      default:
        return {
          title: 'خطأ غير متوقع',
          description: 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى أو الاتصال بالدعم الفني.',
        };
    }
  };

  public render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const { error } = this.state;
      const { title, description } = error ? this.getErrorMessage(error) : {
        title: 'خطأ غير متوقع',
        description: 'حدث خطأ غير متوقع في التطبيق.',
      };

      return (
        <div className="error-boundary-container min-h-screen flex items-center justify-center p-4">
          <Card className="max-w-lg w-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="w-5 h-5" />
                {title}
              </CardTitle>
              <CardDescription>
                {description}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <Bug className="w-4 h-4" />
                <AlertTitle>تفاصيل الخطأ</AlertTitle>
                <AlertDescription className="mt-2">
                  <details className="text-sm">
                    <summary className="cursor-pointer font-medium mb-2">
                      عرض التفاصيل التقنية
                    </summary>
                    <pre className="whitespace-pre-wrap bg-muted p-2 rounded text-xs overflow-auto max-h-32">
                      {error?.message || 'Unknown error'}
                      {this.state.errorInfo?.componentStack && (
                        '\n\nComponent Stack:' + this.state.errorInfo.componentStack
                      )}
                    </pre>
                  </details>
                </AlertDescription>
              </Alert>

              <div className="error-actions flex gap-2">
                <Button onClick={this.handleRetry} className="flex-1">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  إعادة المحاولة
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => window.location.reload()}
                  className="flex-1"
                >
                  إعادة تحديث الصفحة
                </Button>
              </div>

              <div className="troubleshooting bg-muted p-3 rounded-md text-sm">
                <h4 className="font-medium mb-2">خطوات لحل المشكلة:</h4>
                <ul className="space-y-1 text-muted-foreground">
                  <li>• قم بإعادة تحديث الصفحة</li>
                  <li>• تأكد من اتصالك بالإنترنت</li>
                  <li>• امسح cache المتصفح</li>
                  <li>• جرب متصفح آخر</li>
                  <li>• اتصل بالدعم الفني إذا استم��ت المشكلة</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
