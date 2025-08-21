/**
 * Dedicated Supabase debugging utility
 * Helps diagnose connection and permission issues
 */

import { supabase } from '@/integrations/supabase/client';

export interface DebugResult {
  success: boolean;
  details: string;
  error?: any;
}

export interface SupabaseDebugReport {
  connection: DebugResult;
  auth: DebugResult;
  tables: Record<string, DebugResult>;
  overall: {
    healthy: boolean;
    issues: string[];
    recommendations: string[];
  };
}

/**
 * Test basic Supabase connection
 */
export async function testConnection(): Promise<DebugResult> {
  try {
    const startTime = Date.now();
    const { data, error } = await supabase.from('orders').select('count', { count: 'exact', head: true });
    const responseTime = Date.now() - startTime;
    
    if (error) {
      return {
        success: false,
        details: `Connection failed: ${error.message} (${responseTime}ms)`,
        error
      };
    }
    
    return {
      success: true,
      details: `Connection successful (${responseTime}ms)`
    };
  } catch (error) {
    return {
      success: false,
      details: `Connection exception: ${error instanceof Error ? error.message : String(error)}`,
      error
    };
  }
}

/**
 * Test authentication status
 */
export async function testAuth(): Promise<DebugResult> {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      return {
        success: false,
        details: `Auth error: ${error.message}`,
        error
      };
    }
    
    const hasUser = !!session?.user;
    const userId = session?.user?.id?.substring(0, 8) + '...' || 'none';
    
    return {
      success: true,
      details: `Auth status: ${hasUser ? 'authenticated' : 'anonymous'} (user: ${userId})`
    };
  } catch (error) {
    return {
      success: false,
      details: `Auth exception: ${error instanceof Error ? error.message : String(error)}`,
      error
    };
  }
}

/**
 * Test access to a specific table
 */
export async function testTable(tableName: string): Promise<DebugResult> {
  try {
    const { count, error } = await supabase
      .from(tableName)
      .select('*', { count: 'exact', head: true });
    
    if (error) {
      // Format common error codes with helpful descriptions
      const errorDetails = formatSupabaseError(error);
      return {
        success: false,
        details: `Table '${tableName}': ${errorDetails}`,
        error
      };
    }
    
    return {
      success: true,
      details: `Table '${tableName}': accessible (${count || 0} rows)`
    };
  } catch (error) {
    return {
      success: false,
      details: `Table '${tableName}': exception - ${error instanceof Error ? error.message : String(error)}`,
      error
    };
  }
}

/**
 * Format Supabase errors with helpful descriptions
 */
function formatSupabaseError(error: any): string {
  const { message, code, details, hint } = error;
  
  const commonErrors: Record<string, string> = {
    '42P01': 'Table does not exist in database',
    '42501': 'Permission denied - check RLS policies',
    '23505': 'Duplicate key violation',
    '23503': 'Foreign key violation',
    '08003': 'Connection does not exist'
  };
  
  let formatted = message || 'Unknown error';
  
  if (code && commonErrors[code]) {
    formatted = `${commonErrors[code]} (${code})`;
  }
  
  if (details) {
    formatted += ` - ${details}`;
  }
  
  if (hint) {
    formatted += ` [Hint: ${hint}]`;
  }
  
  return formatted;
}

/**
 * Run comprehensive Supabase diagnostics
 */
export async function runDiagnostics(): Promise<SupabaseDebugReport> {
  console.log('🔧 Running Supabase diagnostics...');
  
  const connection = await testConnection();
  const auth = await testAuth();
  
  const tableNames = ['orders', 'stores', 'settings', 'admin_notifications'];
  const tables: Record<string, DebugResult> = {};
  
  for (const tableName of tableNames) {
    tables[tableName] = await testTable(tableName);
  }
  
  // Analyze results
  const issues: string[] = [];
  const recommendations: string[] = [];
  
  if (!connection.success) {
    issues.push('Supabase connection failed');
    recommendations.push('Check Supabase URL and API key configuration');
  }
  
  if (!auth.success) {
    issues.push('Authentication system not working');
    recommendations.push('Verify auth configuration and session handling');
  }
  
  const failedTables = Object.entries(tables).filter(([_, result]) => !result.success);
  if (failedTables.length > 0) {
    issues.push(`${failedTables.length} table(s) inaccessible: ${failedTables.map(([name]) => name).join(', ')}`);
    
    const hasPermissionIssues = failedTables.some(([_, result]) => 
      result.details.includes('42501') || result.details.includes('Permission denied')
    );
    
    if (hasPermissionIssues) {
      recommendations.push('Check Row Level Security (RLS) policies for affected tables');
    }
    
    const hasMissingTables = failedTables.some(([_, result]) => 
      result.details.includes('42P01') || result.details.includes('does not exist')
    );
    
    if (hasMissingTables) {
      recommendations.push('Ensure all required tables exist in the database');
    }
  }
  
  const healthy = connection.success && issues.length === 0;
  
  const report: SupabaseDebugReport = {
    connection,
    auth,
    tables,
    overall: {
      healthy,
      issues,
      recommendations
    }
  };
  
  // Log summary
  console.log('🔧 Diagnostics Summary:', {
    healthy,
    issues: issues.length,
    workingTables: Object.values(tables).filter(r => r.success).length,
    totalTables: Object.keys(tables).length
  });
  
  return report;
}

/**
 * Print diagnostic report to console in a readable format
 */
export function printDiagnosticReport(report: SupabaseDebugReport) {
  console.log('\n🔧 === SUPABASE DIAGNOSTIC REPORT ===');
  
  console.log('\n📡 Connection:', report.connection.success ? '✅' : '❌', report.connection.details);
  if (report.connection.error) {
    console.error('   Error:', report.connection.error);
  }
  
  console.log('\n🔐 Authentication:', report.auth.success ? '✅' : '❌', report.auth.details);
  if (report.auth.error) {
    console.error('   Error:', report.auth.error);
  }
  
  console.log('\n📊 Tables:');
  Object.entries(report.tables).forEach(([name, result]) => {
    console.log(`   ${result.success ? '✅' : '❌'} ${name}: ${result.details}`);
    if (result.error) {
      console.error(`      Error:`, result.error);
    }
  });
  
  console.log('\n📋 Overall Health:', report.overall.healthy ? '✅ HEALTHY' : '❌ ISSUES DETECTED');
  
  if (report.overall.issues.length > 0) {
    console.log('\n⚠️ Issues:');
    report.overall.issues.forEach(issue => console.log(`   • ${issue}`));
  }
  
  if (report.overall.recommendations.length > 0) {
    console.log('\n💡 Recommendations:');
    report.overall.recommendations.forEach(rec => console.log(`   • ${rec}`));
  }
  
  console.log('\n🔧 === END DIAGNOSTIC REPORT ===\n');
}

/**
 * Quick test function for debugging
 */
export async function quickDebug() {
  const report = await runDiagnostics();
  printDiagnosticReport(report);
  return report;
}
