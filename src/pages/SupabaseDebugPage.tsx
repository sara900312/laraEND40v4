/**
 * Supabase Debug Test Page
 * Use this page to test and verify error handling fixes
 */

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { quickDebug, type SupabaseDebugReport } from '@/utils/supabaseDebugger';
import { supabase } from '@/integrations/supabase/client';

export default function SupabaseDebugPage() {
  const [report, setReport] = useState<SupabaseDebugReport | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<string[]>([]);

  const runDiagnostics = async () => {
    setIsRunning(true);
    setTestResults([]);
    
    try {
      const result = await quickDebug();
      setReport(result);
      setTestResults(prev => [...prev, '✅ Diagnostics completed successfully']);
    } catch (error) {
      setTestResults(prev => [...prev, `❌ Diagnostics failed: ${error}`]);
    } finally {
      setIsRunning(false);
    }
  };

  const testSpecificErrors = async () => {
    setTestResults([]);
    
    const tests = [
      {
        name: 'Invalid table access',
        test: async () => {
          const { data, error } = await supabase.from('nonexistent_table').select('*');
          return { success: !!error, details: error ? `Expected error: ${error.message}` : 'Unexpected success' };
        }
      },
      {
        name: 'Settings table access',
        test: async () => {
          const { data, error } = await supabase.from('settings').select('*').limit(1);
          return { success: !error, details: error ? `Error: ${error.message}` : `Success: ${data?.length || 0} rows` };
        }
      },
      {
        name: 'Stores table access',
        test: async () => {
          const { data, error } = await supabase.from('stores').select('*').limit(1);
          return { success: !error, details: error ? `Error: ${error.message}` : `Success: ${data?.length || 0} rows` };
        }
      }
    ];

    for (const { name, test } of tests) {
      try {
        const result = await test();
        setTestResults(prev => [...prev, `${result.success ? '✅' : '❌'} ${name}: ${result.details}`]);
      } catch (error) {
        setTestResults(prev => [...prev, `💥 ${name}: Exception - ${error}`]);
      }
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Supabase Debug Page</h1>
        <p className="text-muted-foreground">
          Use this page to test and verify the Supabase error handling fixes.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Diagnostic Tools</CardTitle>
            <CardDescription>
              Run comprehensive tests to identify issues
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={runDiagnostics} 
              disabled={isRunning}
              className="w-full"
            >
              {isRunning ? 'Running Diagnostics...' : 'Run Full Diagnostics'}
            </Button>
            
            <Button 
              onClick={testSpecificErrors} 
              variant="outline"
              className="w-full"
            >
              Test Specific Error Cases
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Test Results</CardTitle>
            <CardDescription>
              Recent test output
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {testResults.length === 0 ? (
                <p className="text-muted-foreground">No tests run yet</p>
              ) : (
                testResults.map((result, index) => (
                  <div key={index} className="text-sm font-mono bg-muted p-2 rounded">
                    {result}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {report && (
        <Card>
          <CardHeader>
            <CardTitle>Diagnostic Report</CardTitle>
            <CardDescription>
              Latest comprehensive diagnostic results
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <h3 className="font-semibold">Connection</h3>
                <Badge variant={report.connection.success ? 'default' : 'destructive'}>
                  {report.connection.success ? 'Connected' : 'Failed'}
                </Badge>
                <p className="text-sm text-muted-foreground">
                  {report.connection.details}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold">Authentication</h3>
                <Badge variant={report.auth.success ? 'default' : 'destructive'}>
                  {report.auth.success ? 'Working' : 'Failed'}
                </Badge>
                <p className="text-sm text-muted-foreground">
                  {report.auth.details}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold">Overall Health</h3>
                <Badge variant={report.overall.healthy ? 'default' : 'destructive'}>
                  {report.overall.healthy ? 'Healthy' : 'Issues'}
                </Badge>
                <p className="text-sm text-muted-foreground">
                  {report.overall.issues.length} issues detected
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold">Tables Status</h3>
              <div className="grid gap-2 md:grid-cols-2">
                {Object.entries(report.tables).map(([name, result]) => (
                  <div key={name} className="flex items-center justify-between p-2 border rounded">
                    <span className="font-mono text-sm">{name}</span>
                    <Badge variant={result.success ? 'default' : 'destructive'} className="text-xs">
                      {result.success ? 'OK' : 'Error'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            {report.overall.issues.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-semibold text-destructive">Issues</h3>
                <ul className="space-y-1">
                  {report.overall.issues.map((issue, index) => (
                    <li key={index} className="text-sm text-muted-foreground">
                      • {issue}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {report.overall.recommendations.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-semibold text-blue-600">Recommendations</h3>
                <ul className="space-y-1">
                  {report.overall.recommendations.map((rec, index) => (
                    <li key={index} className="text-sm text-muted-foreground">
                      • {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
