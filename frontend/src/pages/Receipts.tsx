import React, { useEffect, useState } from 'react';
import { apiFetchBrands, apiFetchReceipts, apiCreateBrand, apiCreateReceipt } from '@/api';
import { Receipt, Brand } from '@/types/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Printer } from 'lucide-react';

const ReceiptsPage = () => {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    supplier_name: '',
    brand_id: '',
    new_brand_name: '',
    quantity: '',
    purchase_price: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [brandsRes, receiptsRes] = await Promise.all([
        apiFetchBrands(),
        apiFetchReceipts()
      ]);
      
      setBrands(brandsRes);
      setReceipts(receiptsRes);
    } catch (error: any) {
      toast.error('Failed to load data: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.supplier_name || !formData.quantity || !formData.purchase_price) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      let finalBrandId = formData.brand_id;
      
      // If creating a new brand
      if (formData.brand_id === 'new') {
        if (!formData.new_brand_name) {
          toast.error('Please enter a new brand name');
          return;
        }
        
        const existingBrand = brands.find(b => b.name.toLowerCase() === formData.new_brand_name.trim().toLowerCase());
        if (existingBrand) {
          finalBrandId = existingBrand.id;
        } else {
          try {
            const newBrand = await apiCreateBrand(formData.new_brand_name);
            finalBrandId = newBrand.id;
          } catch (error: any) {
            if (error.code === '23505') {
              toast.error('A brand with this name already exists.');
              return;
            }
            throw error;
          }
        }
      } else if (!finalBrandId) {
        toast.error('Please select a brand');
        return;
      }

      // Create Receipt
      await apiCreateReceipt({
        supplier_name: formData.supplier_name,
        brand_id: finalBrandId,
        quantity: parseInt(formData.quantity),
        purchase_price: parseFloat(formData.purchase_price)
      });
        
      toast.success('Receipt added successfully');
      setShowAddForm(false);
      setFormData({
        supplier_name: '',
        brand_id: '',
        new_brand_name: '',
        quantity: '',
        purchase_price: ''
      });
      fetchData();
    } catch (error: any) {
      toast.error('Error adding receipt: ' + error.message);
    }
  };

  const handlePrint = (receipt: Receipt) => {
    const printContent = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="text-align: center; border-bottom: 1px solid #ccc; padding-bottom: 10px;">Goods Receipt</h2>
        <div style="margin-top: 20px;">
          <p><strong>Receipt ID:</strong> ${receipt.id}</p>
          <p><strong>Date:</strong> ${format(new Date(receipt.date), 'MMM dd, yyyy HH:mm')}</p>
          <p><strong>Supplier:</strong> ${receipt.supplier_name}</p>
          <br/>
          <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
            <thead>
              <tr style="border-bottom: 2px solid #000; text-align: left;">
                <th style="padding: 8px 0;">Item/Brand</th>
                <th style="padding: 8px 0; text-align: center;">Qty</th>
                <th style="padding: 8px 0; text-align: right;">Unit Price</th>
                <th style="padding: 8px 0; text-align: right;">Total Cost</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #eee;">${receipt.brands?.name || 'Unknown'}</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: center;">${receipt.quantity}</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: right;">$${receipt.purchase_price.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #eee; text-align: right;">$${receipt.total_cost.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
              </tr>
            </tbody>
          </table>
          <div style="margin-top: 30px; text-align: center; color: #666; font-size: 0.9em;">
            <p>Generated by InventoryManager</p>
          </div>
        </div>
      </div>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print Receipt - ${receipt.id}</title>
          </head>
          <body onload="window.print(); window.close();">
            ${printContent}
          </body>
        </html>
      `);
      printWindow.document.close();
    } else {
      toast.error('Please allow popups to print receipts.');
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-screen-2xl space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Goods Receiving</h1>
          <p className="text-muted-foreground mt-1">Manage incoming goods and purchases.</p>
        </div>
        <Button onClick={() => setShowAddForm(!showAddForm)}>
          {showAddForm ? 'Cancel' : 'Add New Receipt'}
        </Button>
      </div>

      {showAddForm && (
        <Card className="shadow-none border-border/60">
          <CardHeader>
            <CardTitle>Add New Receipt</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="supplier_name">Supplier / Importer Name</Label>
                  <Input 
                    id="supplier_name" 
                    value={formData.supplier_name}
                    onChange={(e) => setFormData({...formData, supplier_name: e.target.value})}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="brand">Brand</Label>
                  <select 
                    id="brand"
                    className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={formData.brand_id}
                    onChange={(e) => setFormData({...formData, brand_id: e.target.value})}
                    required
                  >
                    <option value="" disabled>Select a brand...</option>
                    {brands.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                    <option value="new">+ Add New Brand</option>
                  </select>
                </div>

                {formData.brand_id === 'new' && (
                  <div className="space-y-2">
                    <Label htmlFor="new_brand_name">New Brand Name</Label>
                    <Input 
                      id="new_brand_name" 
                      value={formData.new_brand_name}
                      onChange={(e) => setFormData({...formData, new_brand_name: e.target.value})}
                      required
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input 
                    id="quantity" 
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="purchase_price">Purchase Price (Per Unit)</Label>
                  <Input 
                    id="purchase_price" 
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.purchase_price}
                    onChange={(e) => setFormData({...formData, purchase_price: e.target.value})}
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="mt-4">Save Receipt</Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="w-full overflow-x-auto bg-card border border-border/60 rounded-md">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-muted-foreground bg-muted/50 border-b border-border/60 uppercase">
            <tr>
              <th className="px-6 py-3 whitespace-nowrap">Date</th>
              <th className="px-6 py-3 whitespace-nowrap">Supplier</th>
              <th className="px-6 py-3 whitespace-nowrap">Brand</th>
              <th className="px-6 py-3 whitespace-nowrap text-right">Quantity</th>
              <th className="px-6 py-3 whitespace-nowrap text-right">Unit Price</th>
              <th className="px-6 py-3 whitespace-nowrap text-right">Total Cost</th>
              <th className="px-6 py-3 whitespace-nowrap text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-6 py-4 text-center text-muted-foreground">Loading...</td></tr>
            ) : receipts.length === 0 ? (
              <tr><td colSpan={6} className="px-6 py-4 text-center text-muted-foreground">No receipts found.</td></tr>
            ) : (
              receipts.map((receipt) => (
                <tr key={receipt.id} className="border-b border-border/40 hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">{format(new Date(receipt.date), 'MMM dd, yyyy HH:mm')}</td>
                  <td className="px-6 py-4 whitespace-nowrap font-medium">{receipt.supplier_name}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{receipt.brands?.name || 'Unknown'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">{receipt.quantity}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">${receipt.purchase_price.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right font-medium">${receipt.total_cost.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <Button variant="ghost" size="sm" onClick={() => handlePrint(receipt)} title="Print Receipt">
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

export default ReceiptsPage;