import React, { useEffect, useState } from 'react';
import { apiFetchBrands, apiUpdateBrandThreshold } from '@/api';
import { Brand } from '@/types/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

const InventoryPage = () => {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editThreshold, setEditThreshold] = useState<string>('');

  useEffect(() => {
    fetchBrands();
  }, []);

  const fetchBrands = async () => {
    setLoading(true);
    try {
      const data = await apiFetchBrands();
      setBrands(data);
    } catch (error: any) {
      toast.error('Failed to load inventory: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveThreshold = async (id: string) => {
    try {
      const val = parseInt(editThreshold);
      if (isNaN(val) || val < 0) {
        toast.error('Invalid threshold value');
        return;
      }
      
      await apiUpdateBrandThreshold(id, val);
        
      toast.success('Threshold updated');
      setEditingId(null);
      fetchBrands();
    } catch (error: any) {
      toast.error('Error updating threshold: ' + error.message);
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-screen-2xl space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
          <p className="text-muted-foreground mt-1">Current stock levels and threshold alerts.</p>
        </div>
      </div>

      <div className="w-full overflow-x-auto bg-card border border-border/60 rounded-md">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-muted-foreground bg-muted/50 border-b border-border/60 uppercase">
            <tr>
              <th className="px-6 py-3 whitespace-nowrap">Brand / Item</th>
              <th className="px-6 py-3 whitespace-nowrap text-right">Current Stock</th>
              <th className="px-6 py-3 whitespace-nowrap text-right">Value (Cost)</th>
              <th className="px-6 py-3 whitespace-nowrap text-right">Alert Threshold</th>
              <th className="px-6 py-3 whitespace-nowrap text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-6 py-4 text-center text-muted-foreground">Loading...</td></tr>
            ) : brands.length === 0 ? (
              <tr><td colSpan={5} className="px-6 py-4 text-center text-muted-foreground">No inventory items found.</td></tr>
            ) : (
              brands.map((brand) => (
                <tr key={brand.id} className="border-b border-border/40 hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap font-medium">
                    {brand.name}
                    {brand.current_stock < brand.threshold && (
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-destructive/10 text-destructive">Low Stock</span>
                    )}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-right font-medium ${brand.current_stock < brand.threshold ? 'text-destructive' : ''}`}>
                    {brand.current_stock}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-muted-foreground">
                    ${(brand.current_stock * brand.purchase_price).toLocaleString(undefined, {minimumFractionDigits: 2})}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    {editingId === brand.id ? (
                      <div className="flex items-center justify-end gap-2">
                        <Input 
                          type="number" 
                          min="0"
                          className="w-20 h-8" 
                          value={editThreshold}
                          onChange={(e) => setEditThreshold(e.target.value)}
                        />
                      </div>
                    ) : (
                      brand.threshold
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    {editingId === brand.id ? (
                      <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                        <Button size="sm" onClick={() => handleSaveThreshold(brand.id)}>Save</Button>
                      </div>
                    ) : (
                      <Button size="sm" variant="ghost" className="h-8" onClick={() => { setEditingId(brand.id); setEditThreshold(brand.threshold.toString()); }}>Edit Threshold</Button>
                    )}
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

export default InventoryPage;