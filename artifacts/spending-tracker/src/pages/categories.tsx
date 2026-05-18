import React, { useState } from "react";
import { useListCategories, useCreateCategory, useUpdateCategory, getListCategoriesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, EyeOff, Edit2, Check } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function Categories() {
  const { data: categories, isLoading } = useListCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState("📦");
  const [newColor, setNewColor] = useState("#2563eb");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    createCategory.mutate(
      { data: { name: newName, icon: newIcon, color: newColor } },
      {
        onSuccess: () => {
          toast({ title: "Category added" });
          queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
          setNewName("");
          setNewIcon("📦");
        }
      }
    );
  };

  const handleToggleHide = (id: number, currentHidden: boolean | undefined) => {
    updateCategory.mutate(
      { id, data: { isHidden: !currentHidden } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
        }
      }
    );
  };

  const startEdit = (cat: any) => {
    setEditingId(cat.id);
    setEditName(cat.name);
  };

  const saveEdit = (id: number) => {
    if (!editName.trim()) {
      setEditingId(null);
      return;
    }
    
    updateCategory.mutate(
      { id, data: { name: editName } },
      {
        onSuccess: () => {
          toast({ title: "Category updated" });
          queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
          setEditingId(null);
        }
      }
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Categories</h2>
        <p className="text-muted-foreground">Manage your spending categories.</p>
      </div>

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="space-y-2 w-16">
              <label className="text-sm font-medium">Icon</label>
              <Input 
                value={newIcon} 
                onChange={(e) => setNewIcon(e.target.value)} 
                maxLength={2}
                className="text-center text-lg"
              />
            </div>
            <div className="space-y-2 flex-1 w-full">
              <label className="text-sm font-medium">Name</label>
              <Input 
                value={newName} 
                onChange={(e) => setNewName(e.target.value)} 
                placeholder="New Category Name" 
              />
            </div>
            <Button type="submit" className="w-full sm:w-auto" disabled={createCategory.isPending}>
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {isLoading ? (
          <div className="text-center p-8 text-muted-foreground">Loading categories...</div>
        ) : (
          categories?.map(cat => (
            <div 
              key={cat.id} 
              className={`flex items-center justify-between p-4 rounded-lg border bg-card text-card-foreground transition-all ${cat.isHidden ? 'opacity-60 bg-muted/50' : ''}`}
            >
              <div className="flex items-center gap-4">
                <div 
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xl" 
                  style={{ backgroundColor: `${cat.color}20` }}
                >
                  {cat.icon}
                </div>
                
                {editingId === cat.id ? (
                  <div className="flex items-center gap-2">
                    <Input 
                      value={editName} 
                      onChange={e => setEditName(e.target.value)}
                      className="h-8"
                      autoFocus
                      onKeyDown={e => e.key === 'Enter' && saveEdit(cat.id)}
                    />
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-green-600" onClick={() => saveEdit(cat.id)}>
                      <Check className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-lg">{cat.name}</span>
                    {cat.isDefault && <Badge variant="secondary" className="text-xs">Default</Badge>}
                    {cat.isHidden && <Badge variant="outline" className="text-xs">Hidden</Badge>}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                {!cat.isDefault && editingId !== cat.id && (
                  <Button variant="ghost" size="icon" onClick={() => startEdit(cat)} className="text-muted-foreground hover:text-foreground">
                    <Edit2 className="h-4 w-4" />
                  </Button>
                )}
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => handleToggleHide(cat.id, cat.isHidden)}
                  className="text-muted-foreground hover:text-foreground"
                  title={cat.isHidden ? "Show category" : "Hide category"}
                >
                  <EyeOff className={`h-4 w-4 ${cat.isHidden ? 'text-primary' : ''}`} />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}