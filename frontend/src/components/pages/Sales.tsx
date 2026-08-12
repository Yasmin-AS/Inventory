import React, { useEffect, useState } from 'react';
import { apiFetchBrands, apiFetchCustomers, apiFetchSales, apiCreateCustomer, apiCreateSale } from '@/api';
import { Sale, Brand, Customer } from '@/types/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Printer } from 'lucide-react';

const SalesPage = () => {
  const [sales, setSales] = useState<Sale[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    customer_id: '',
    new_customer_name: '',
    brand_id: '',
    quantity: '',
    sale_price: '',
    status: 'full_payment' as Sale['status'],
    credit_balance: '',
    overpayment_amount: '',
    credit_opening_date: format(new Date(), 'yyyy-MM-dd'),
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [brandsRes, customersRes, salesRes] = await Promise.all([
        apiFetchBrands(),
        apiFetchCustomers(),
        apiFetchSales()
      ]);
      
      setBrands(brandsRes);
      setCustomers(customersRes);
      setSales(salesRes);
    } catch (error: any) {
      toast.error('Failed to load data: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.brand_id || !formData.quantity || !formData.sale_price) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      let finalCustomerId = formData.customer_id;
      
      if (formData.customer_id === 'new') {
        if (!formData.new_customer_name) {
          toast.error('Please enter a new customer name');
          return;
        }
        
        const existingCustomer = customers.find(c => c.name.toLowerCase() === formData.new_customer_name.trim().toLowerCase());
        if (existingCustomer) {
          finalCustomerId = existingCustomer.id;
        } else {
          try {
            const newCustomer = await apiCreateCustomer(formData.new_customer_name);
            finalCustomerId = newCustomer.id;
          } catch (error: any) {
            if (error.code === '23505') {
              toast.error('A customer with this name already exists.');
              return;
            }
            throw error;
          }
        }
      } else if (!finalCustomerId) {
        toast.error('Please select a customer');
        return;
      }

      await apiCreateSale({
        customer_id: finalCustomerId,
        brand_id: formData.brand_id,
        quantity: parseInt(formData.quantity),
        sale_price: parseFloat(formData.sale_price),
        status: formData.status,
        credit_balance: formData.status === 'credit' ? parseFloat(formData.credit_balance || '0') : 0,
        overpayment_amount: formData.status === 'overpayment' ? parseFloat(formData.overpayment_amount || '0') : 0,
        credit_opening_date: formData.status === 'credit' ? formData.credit_opening_date : null
      });
      
      toast.success('Sale recorded successfully');
      setShowAddForm(false);
      // Reset form
      setFormData({
        customer_id: '', new_customer_name: '', brand_id: '', quantity: '', sale_price: '',
        status: 'full_payment', credit_balance: '', overpayment_amount: '', credit_opening_date: format(new Date(), 'yyyy-MM-dd')
      });
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Error recording sale');
    }
  };

  const handlePrint = (sale: Sale) => {
    const printContent = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="text-align: center; border-bottom: 1px solid #ccc; padding-bottom: 10px;">Sales Invoice</h2>
        <div style="margin-top: 20px; display: flex; justify-content: space-between;">
          <div>
            <p><strong>Invoice ID:</strong> ${sale.id}</p>
            <p><strong>Date:</strong> ${format(new Date(sale.date), 'MMM dd, yyyy HH:mm')}</p>
          </div>
          <div style="text-align: right;">
            <p><strong>Customer:</strong> ${sale.customers?.name || 'Unknown'}</p>
          </div>
        </div>
        <br/>
        <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
          <thead>
            <tr style="border-bottom: 2px solid #000; text-align: left;">
              <th style="padding: 8px 0;">Item/Brand</th>
              <th style="padding: 8px 0; text-align: center;">Qty</th>
              <th style="padding: 8px 0; text-align: right;">Unit Price</th>
              <th style="padding: 8px 0; text-align: right;">Total Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #eee;">${sale.brands?.name || 'Unknown'}</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: center;">${sale.quantity}</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: right;">$${sale.sale_price.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: right;">$${sale.total_revenue.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
            </tr>
          </tbody>
        </table>
        
        <div style="margin-top: 20px; text-align: right; font-size: 1.1em;">
          <p><strong>Grand Total:</strong> $${sale.total_revenue.toLocaleString(undefined, {minimumFractionDigits: 2})}</p>
          <p style="font-size: 0.9em; color: #555;">Status: ${sale.status.replace('_', ' ').toUpperCase()}</p>
          ${sale.status === 'credit' ? `<p style="font-size: 0.9em; color: #d97706;">Remaining Balance: $${sale.credit_balance}</p>` : ''}
          ${sale.status === 'overpayment' ? `<p style="font-size: 0.9em; color: #2563eb;">Overpayment Amount: $${sale.overpayment_amount}</p>` : ''}
        </div>
        
        <div style="margin-top: 50px; text-align: center; color: #666; font-size: 0.9em; border-top: 1px solid #eee; padding-top: 20px;">
          <p>Thank you for your business!</p>
          <p>Generated by InventoryManager</p>
        </div>
      </div>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print Invoice - ${sale.id}</title>
          </head>
          <body onload="window.print(); window.close();">
            ${printContent}
          </body>
        </html>
      `);
      printWindow.document.close();
    } else {
      toast.error('Please allow popups to print invoices.');
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-screen-2xl space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sales</h1>
          <p className="text-muted-foreground mt-1">Record sales and manage transactions.</p>
        </div>
        <Button onClick={() => setShowAddForm(!showAddForm)}>
          {showAddForm ? 'Cancel' : 'Record New Sale'}
        </Button>
      </div>

      {showAddForm && (
        <Card className="shadow-none border-border/60 mb-6">
          <CardHeader>
            <CardTitle>Record New Sale</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                
                <div className="space-y-2">
                  <Label htmlFor="customer">Customer</Label>
                  <select 
                    id="customer"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                    value={formData.customer_id}
                    onChange={(e) => setFormData({...formData, customer_id: e.target.value})}
                    required
                  >
                    <option value="" disabled>Select a customer...</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                    <option value="new">+ Add New Customer</option>
                  </select>
                </div>

                {formData.customer_id === 'new' && (
                  <div className="space-y-2">
                    <Label htmlFor="new_customer_name">New Customer Name</Label>
                    <Input 
                      id="new_customer_name" 
                      value={formData.new_customer_name}
                      onChange={(e) => setFormData({...formData, new_customer_name: e.target.value})}
                      required
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="brand">Brand / Item</Label>
                  <select 
                    id="brand"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                    value={formData.brand_id}
                    onChange={(e) => setFormData({...formData, brand_id: e.target.value})}
                    required
                  >
                    <option value="" disabled>Select a brand...</option>
                    {brands.map(b => (
                      <option key={b.id} value={b.id}>{b.name} (Stock: {b.current_stock})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input 
                    id="quantity" type="number" min="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sale_price">Sale Price (Per Unit)</Label>
                  <Input 
                    id="sale_price" type="number" step="0.01" min="0"
                    value={formData.sale_price}
                    onChange={(e) => setFormData({...formData, sale_price: e.target.value})}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Payment Status</Label>
                  <select 
                    id="status"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value as any})}
                  >
                    <option value="full_payment">Full Payment</option>
                    <option value="credit">Credit (Partial/No Payment)</option>
                    <option value="overpayment">Overpayment</option>
                  </select>
                </div>

                {formData.status === 'credit' && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="credit_balance">Remaining Balance</Label>
                      <Input 
                        id="credit_balance" type="number" step="0.01" min="0.01"
                        value={formData.credit_balance}
                        onChange={(e) => setFormData({...formData, credit_balance: e.target.value})}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="credit_opening_date">Credit Opening Date</Label>
                      <Input 
                        id="credit_opening_date" type="date"
                        value={formData.credit_opening_date}
                        onChange={(e) => setFormData({...formData, credit_opening_date: e.target.value})}
                        required
                      />
                    </div>
                  </>
                )}

                {formData.status === 'overpayment' && (
                  <div className="space-y-2">
                    <Label htmlFor="overpayment_amount">Excess Amount</Label>
                    <Input 
                      id="overpayment_amount" type="number" step="0.01" min="0.01"
                      value={formData.overpayment_amount}
                      onChange={(e) => setFormData({...formData, overpayment_amount: e.target.value})}
                      required
                    />
                  </div>
                )}
              </div>
              <Button type="submit" className="mt-4">Record Sale</Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="w-full overflow-x-auto bg-card border border-border/60 rounded-md">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-muted-foreground bg-muted/50 border-b border-border/60 uppercase">
            <tr>
              <th className="px-6 py-3 whitespace-nowrap">Date</th>
              <th className="px-6 py-3 whitespace-nowrap">Customer</th>
              <th className="px-6 py-3 whitespace-nowrap">Brand</th>
              <th className="px-6 py-3 whitespace-nowrap text-right">Qty</th>
              <th className="px-6 py-3 whitespace-nowrap text-right">Revenue</th>
              <th className="px-6 py-3 whitespace-nowrap">Status</th>
              <th className="px-6 py-3 whitespace-nowrap text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-6 py-4 text-center text-muted-foreground">Loading...</td></tr>
            ) : sales.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-4 text-center text-muted-foreground">No sales found.</td></tr>
            ) : (
              sales.map((sale) => (
                <tr key={sale.id} className="border-b border-border/40 hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">{format(new Date(sale.date), 'MMM dd, yyyy')}</td>
                  <td className="px-6 py-4 whitespace-nowrap font-medium">{sale.customers?.name || 'Unknown'}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{sale.brands?.name || 'Unknown'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">{sale.quantity}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right font-medium">${sale.total_revenue.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {sale.status === 'full_payment' && <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">Full</span>}
                    {sale.status === 'credit' && <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">Credit: ${sale.credit_balance}</span>}
                    {sale.status === 'overpayment' && <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">Overpaid: ${sale.overpayment_amount}</span>}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <Button variant="ghost" size="sm" onClick={() => handlePrint(sale)} title="Print Invoice">
                      <Printer className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SalesPage;