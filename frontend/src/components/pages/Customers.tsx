import React, { useEffect, useState } from 'react';
import { apiFetchCreditSales, apiUpdateSalePayment } from '@/api';
import { Sale, Customer } from '@/types/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format, isAfter, startOfDay } from 'date-fns';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface CustomerCredit {
  customer_id: string;
  customer_name: string;
  total_credit: number;
  sales: Sale[];
  has_overdue: boolean;
}

const CustomersPage = () => {
  const [credits, setCredits] = useState<CustomerCredit[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [paySaleId, setPaySaleId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const sales = await apiFetchCreditSales();
      
      const creditMap = new Map<string, CustomerCredit>();
      const today = startOfDay(new Date());

      sales.forEach(sale => {
        if (!sale.customers) return;
        const cid = sale.customer_id;
        if (!creditMap.has(cid)) {
          creditMap.set(cid, {
            customer_id: cid,
            customer_name: sale.customers.name,
            total_credit: 0,
            sales: [],
            has_overdue: false
          });
        }
        
        const c = creditMap.get(cid)!;
        c.sales.push(sale);
        c.total_credit += (sale.credit_balance || 0);
        
        if (sale.credit_opening_date) {
          const openingDate = startOfDay(new Date(sale.credit_opening_date));
          if (isAfter(today, openingDate)) {
            c.has_overdue = true;
          }
        }
      });
      
      setCredits(Array.from(creditMap.values()));
    } catch (error: any) {
      toast.error('Failed to load credit data: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (sale: Sale) => {
    try {
      const amount = parseFloat(payAmount);
      if (isNaN(amount) || amount <= 0) {
        toast.error('Invalid payment amount');
        return;
      }

      const currentBalance = sale.credit_balance || 0;
      let newBalance = currentBalance - amount;
      let newStatus = sale.status;
      let overpayment = sale.overpayment_amount || 0;

      if (newBalance <= 0) {
        newStatus = 'full_payment';
        if (newBalance < 0) {
          newStatus = 'overpayment';
          overpayment = Math.abs(newBalance);
        }
        newBalance = 0;
      }

      await apiUpdateSalePayment(sale.id, {
        status: newStatus as Sale['status'],
        credit_balance: newBalance,
        overpayment_amount: overpayment
      });

      toast.success('Payment recorded');
      setPaySaleId(null);
      setPayAmount('');
      fetchData();
    } catch (error: any) {
      toast.error('Payment failed: ' + error.message);
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-screen-2xl space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Customer Credits</h1>
          <p className="text-muted-foreground mt-1">Manage outstanding balances and payments.</p>
        </div>
      </div>

      {loading ? (
        <div className="animate-pulse h-32 bg-muted rounded-md"></div>
      ) : credits.length === 0 ? (
        <Card className="shadow-none border-border/60 bg-muted/20">
          <CardContent className="p-8 text-center text-muted-foreground">
            No outstanding customer credits.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
          {credits.map(credit => (
            <Card key={credit.customer_id} className={`shadow-none border-border/60 ${credit.has_overdue ? 'border-destructive/50 border-l-4 border-l-destructive' : ''}`}>
              <CardHeader className="pb-3 border-b border-border/40">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-lg">{credit.customer_name}</CardTitle>
                  <div className="text-right">
                    <span className="text-sm text-muted-foreground">Total Due</span>
                    <div className={`text-xl font-bold ${credit.has_overdue ? 'text-destructive' : ''}`}>
                      ${credit.total_credit.toLocaleString(undefined, {minimumFractionDigits: 2})}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <h4 className="text-sm font-medium text-muted-foreground mb-2">Unpaid Sales</h4>
                <div className="space-y-3">
                  {credit.sales.map(sale => {
                    const today = startOfDay(new Date());
                    const openingDate = sale.credit_opening_date ? startOfDay(new Date(sale.credit_opening_date)) : null;
                    const isOverdue = openingDate && isAfter(today, openingDate);

                    return (
                      <div key={sale.id} className="bg-muted/30 p-3 rounded-md text-sm">
                        <div className="flex justify-between font-medium mb-1">
                          <span>{sale.brands?.name} (Qty: {sale.quantity})</span>
                          <span className={isOverdue ? 'text-destructive' : ''}>${sale.credit_balance}</span>
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground mb-2">
                          <span>Sale: {format(new Date(sale.date), 'MMM dd, yyyy')}</span>
                          <span>Due: {sale.credit_opening_date ? format(new Date(sale.credit_opening_date), 'MMM dd, yyyy') : 'N/A'}</span>
                        </div>
                        
                        {paySaleId === sale.id ? (
                          <div className="flex gap-2 items-center mt-2 pt-2 border-t border-border/40">
                            <Input 
                              type="number" min="0" step="0.01" 
                              className="h-8 text-xs" placeholder="Amount"
                              value={payAmount} onChange={e => setPayAmount(e.target.value)}
                            />
                            <Button size="sm" className="h-8" onClick={() => handlePayment(sale)}>Confirm</Button>
                            <Button size="sm" variant="ghost" className="h-8" onClick={() => setPaySaleId(null)}>Cancel</Button>
                          </div>
                        ) : (
                          <div className="flex justify-between items-center mt-2 pt-2 border-t border-border/40">
                            {isOverdue ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-destructive/10 text-destructive">Overdue</span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-yellow-100 text-yellow-800">Pending</span>
                            )}
                            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => { setPaySaleId(sale.id); setPayAmount(''); }}>Record Payment</Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomersPage;