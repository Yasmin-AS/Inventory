import React, { useState } from 'react';
import { apiFetchPurchaseReport, apiFetchSalesReport, apiFetchProfitLossReport } from '@/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format, subDays, startOfMonth, startOfYear } from 'date-fns';
import { toast } from 'sonner';

const ReportsPage = () => {
  const [reportType, setReportType] = useState('purchase');
  const [period, setPeriod] = useState('daily');
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const generateReport = async () => {
    setLoading(true);
    setReportData(null);
    try {
      const today = new Date();
      let startDate;
      
      switch(period) {
        case 'daily': startDate = startOfDayStr(today); break;
        case 'weekly': startDate = startOfDayStr(subDays(today, 7)); break;
        case 'monthly': startDate = startOfDayStr(startOfMonth(today)); break;
        case 'annual': startDate = startOfDayStr(startOfYear(today)); break;
        default: startDate = startOfDayStr(today);
      }

      if (reportType === 'purchase') {
        const data = await apiFetchPurchaseReport(startDate);
        const summary = data.reduce((acc: any, curr: any) => acc + curr.total_cost, 0);
        setReportData({ type: 'purchase', data, summary });
      } 
      else if (reportType === 'sales') {
        const data = await apiFetchSalesReport(startDate);
        const summary = data.reduce((acc: any, curr: any) => acc + curr.total_revenue, 0);
        setReportData({ type: 'sales', data, summary });
      }
      else if (reportType === 'profit_loss') {
        const res = await apiFetchProfitLossReport(startDate);
        const totalRev = res.salesData.reduce((acc: any, curr: any) => acc + curr.total_revenue, 0);
        const totalCost = res.receiptsData.reduce((acc: any, curr: any) => acc + curr.total_cost, 0);
        
        setReportData({ 
          type: 'profit_loss', 
          summary: { totalRev, totalCost, profit: totalRev - totalCost } 
        });
      }
    } catch (error: any) {
      toast.error('Report generation failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const startOfDayStr = (d: Date) => format(d, 'yyyy-MM-dd') + 'T00:00:00Z';

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-screen-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports & Finance</h1>
        <p className="text-muted-foreground mt-1">Generate and view financial reports.</p>
      </div>

      <Card className="shadow-none border-border/60">
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-2">
              <label className="text-sm font-medium">Report Type</label>
              <select 
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={reportType} onChange={e => setReportType(e.target.value)}
              >
                <option value="purchase">Purchase Report</option>
                <option value="sales">Sales Report</option>
                <option value="profit_loss">Profit & Loss</option>
              </select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Period</label>
              <select 
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={period} onChange={e => setPeriod(e.target.value)}
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="annual">Annual</option>
              </select>
            </div>
            
            <Button onClick={generateReport} disabled={loading}>
              {loading ? 'Generating...' : 'Generate Report'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {reportData && (
        <Card className="shadow-none border-border/60">
          <CardHeader>
            <CardTitle className="capitalize">{reportData.type.replace('_', ' ')} Report - {period}</CardTitle>
          </CardHeader>
          <CardContent>
            {reportData.type === 'profit_loss' ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-muted/30 rounded-md">
                  <div className="text-sm text-muted-foreground mb-1">Total Revenue</div>
                  <div className="text-2xl font-bold">${reportData.summary.totalRev.toLocaleString(undefined, {minimumFractionDigits:2})}</div>
                </div>
                <div className="p-4 bg-muted/30 rounded-md">
                  <div className="text-sm text-muted-foreground mb-1">Total Cost</div>
                  <div className="text-2xl font-bold">${reportData.summary.totalCost.toLocaleString(undefined, {minimumFractionDigits:2})}</div>
                </div>
                <div className={`p-4 rounded-md ${reportData.summary.profit >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                  <div className={`text-sm mb-1 ${reportData.summary.profit >= 0 ? 'text-green-800' : 'text-red-800'}`}>Net Profit/Loss</div>
                  <div className={`text-2xl font-bold ${reportData.summary.profit >= 0 ? 'text-green-900' : 'text-red-900'}`}>
                    ${reportData.summary.profit.toLocaleString(undefined, {minimumFractionDigits:2})}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 bg-muted/30 rounded-md inline-block">
                  <div className="text-sm text-muted-foreground mb-1">Total {reportData.type === 'sales' ? 'Revenue' : 'Cost'}</div>
                  <div className="text-2xl font-bold">${reportData.summary.toLocaleString(undefined, {minimumFractionDigits:2})}</div>
                </div>
                
                <div className="w-full overflow-x-auto border border-border/60 rounded-md">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-muted/50 border-b border-border/60">
                      <tr>
                        <th className="px-4 py-2">Date</th>
                        {reportData.type === 'sales' && <th className="px-4 py-2">Customer</th>}
                        {reportData.type === 'purchase' && <th className="px-4 py-2">Supplier</th>}
                        <th className="px-4 py-2">Brand</th>
                        <th className="px-4 py-2 text-right">Qty</th>
                        <th className="px-4 py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.data.map((item: any) => (
                        <tr key={item.id} className="border-b border-border/40">
                          <td className="px-4 py-2 whitespace-nowrap">{format(new Date(item.date), 'MMM dd, yyyy')}</td>
                          {reportData.type === 'sales' && <td className="px-4 py-2">{item.customers?.name}</td>}
                          {reportData.type === 'purchase' && <td className="px-4 py-2">{item.supplier_name}</td>}
                          <td className="px-4 py-2">{item.brands?.name}</td>
                          <td className="px-4 py-2 text-right">{item.quantity}</td>
                          <td className="px-4 py-2 text-right font-medium">
                            ${(item.total_revenue || item.total_cost).toLocaleString(undefined, {minimumFractionDigits:2})}
                          </td>
                        </tr>
                      ))}
                      {reportData.data.length === 0 && (
                        <tr><td colSpan={5} className="px-4 py-4 text-center text-muted-foreground">No data for selected period.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ReportsPage;