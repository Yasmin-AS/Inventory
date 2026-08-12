import React, { useEffect, useState } from 'react';
import { apiFetchBrands, apiFetchPendingCreditSum } from '@/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Boxes, AlertTriangle, TrendingUp, DollarSign } from 'lucide-react';
import { Brand } from '@/types/types';

const Dashboard = () => {
  const [metrics, setMetrics] = useState({
    totalInventoryValue: 0,
    pendingCredits: 0,
    lowStockCount: 0,
    totalBrands: 0
  });
  const [lowStockItems, setLowStockItems] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const brandsData = await apiFetchBrands();
      const totalInventoryValue = brandsData.reduce((acc, curr) => acc + (curr.current_stock * curr.purchase_price), 0);
      const lowStock = brandsData.filter(b => b.current_stock < b.threshold);

      const pendingCreditsData = await apiFetchPendingCreditSum();

      setMetrics({
        totalInventoryValue,
        pendingCredits: pendingCreditsData,
        lowStockCount: lowStock.length,
        totalBrands: brandsData.length
      });
      setLowStockItems(lowStock);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="container mx-auto p-4 md:p-8 flex justify-center"><div className="animate-pulse h-8 w-32 bg-muted rounded"></div></div>;
  }

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-screen-2xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of your inventory and sales.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-none border-border/60">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Inventory Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${metrics.totalInventoryValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          </CardContent>
        </Card>

        <Card className="shadow-none border-border/60">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Credits</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${metrics.pendingCredits.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          </CardContent>
        </Card>

        <Card className="shadow-none border-border/60">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Low Stock Alerts</CardTitle>
            <AlertTriangle className={`h-4 w-4 ${metrics.lowStockCount > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${metrics.lowStockCount > 0 ? 'text-destructive' : ''}`}>{metrics.lowStockCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Brands below threshold</p>
          </CardContent>
        </Card>

        <Card className="shadow-none border-border/60">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Brands</CardTitle>
            <Boxes className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalBrands}</div>
          </CardContent>
        </Card>
      </div>

      {metrics.lowStockCount > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Items Requiring Attention</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {lowStockItems.map(item => (
              <Card key={item.id} className="shadow-none border-destructive/20 bg-destructive/5">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{item.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Current Stock:</span>
                    <span className="font-semibold text-destructive">{item.current_stock}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm mt-1">
                    <span className="text-muted-foreground">Threshold:</span>
                    <span>{item.threshold}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
