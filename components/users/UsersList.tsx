'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Users, Trash2, Phone, User,
  Loader2, Pencil, Eye, EyeOff,
} from 'lucide-react';

interface Driver {
  _id: string;
  name: string;
  mobile: string;
  rawPassword: string;
  createdAt: string;
}

export default function UsersList() {
  const [users, setUsers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Edit state
  const [editUser, setEditUser] = useState<Driver | null>(null);
  const [editForm, setEditForm] = useState({ name: '', mobile: '', password: '' });
  const [editLoading, setEditLoading] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);

  // Visible passwords per row
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (res.ok) setUsers(data.users);
    } catch {
      toast.error('Failed to load drivers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
    window.addEventListener('users-updated', fetchUsers);
    return () => window.removeEventListener('users-updated', fetchUsers);
  }, [fetchUsers]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete driver "${name}"?`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      toast.success(`Driver "${name}" deleted`);
      setUsers((prev) => prev.filter((u) => u._id !== id));
    } catch {
      toast.error('Failed to delete driver');
    } finally {
      setDeletingId(null);
    }
  };

  const openEdit = (user: Driver) => {
    setEditUser(user);
    setEditForm({ name: user.name, mobile: user.mobile, password: '' });
    setShowEditPassword(false);
  };

  const handleEditSave = async () => {
    if (!editUser) return;
    setEditLoading(true);
    try {
      const body: Record<string, string> = {};
      if (editForm.name !== editUser.name) body.name = editForm.name;
      if (editForm.mobile !== editUser.mobile) body.mobile = editForm.mobile;
      if (editForm.password) body.password = editForm.password;

      if (Object.keys(body).length === 0) {
        toast.info('No changes made');
        setEditUser(null);
        return;
      }

      const res = await fetch(`/api/admin/users/${editUser._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Update failed');
        return;
      }

      toast.success('Driver updated!');
      setUsers((prev) =>
        prev.map((u) => (u._id === editUser._id ? { ...u, ...data.user } : u))
      );
      setEditUser(null);
    } catch {
      toast.error('Something went wrong');
    } finally {
      setEditLoading(false);
    }
  };

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <>
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center">
                <Users className="w-4 h-4 text-slate-600" />
              </div>
              <CardTitle className="text-base text-slate-800">All Drivers</CardTitle>
            </div>
            <Badge variant="secondary">{users.length} total</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-medium">No drivers yet</p>
              <p className="text-slate-400 text-sm mt-1">Create your first driver</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {users.map((user, index) => (
                <div
                  key={user._id}
                  className="p-3 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-all group"
                >
                  <div className="flex items-start justify-between gap-2">
                    {/* Avatar + Info */}
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 text-white font-semibold text-sm mt-0.5">
                        {index + 1}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <p className="font-semibold text-slate-800 text-sm truncate">{user.name}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <p className="text-slate-500 text-xs">{user.mobile}</p>
                        </div>
                        {/* Password row */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-400">Password:</span>
                          <span className="text-xs font-mono text-slate-700 tracking-wide">
                            {visiblePasswords[user._id]
                              ? user.rawPassword
                              : '••••••'}
                          </span>
                          <button
                            onClick={() => togglePasswordVisibility(user._id)}
                            className="text-slate-400 hover:text-slate-700 transition-colors"
                          >
                            {visiblePasswords[user._id]
                              ? <EyeOff className="w-3.5 h-3.5" />
                              : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(user)}
                        className="w-8 h-8 text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(user._id, user.name)}
                        disabled={deletingId === user._id}
                        className="w-8 h-8 text-slate-400 hover:text-red-500 hover:bg-red-50"
                      >
                        {deletingId === user._id
                          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          : <Trash2 className="w-3.5 h-3.5" />}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={!!editUser} onOpenChange={(open) => !open && setEditUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="w-4 h-4 text-blue-600" />
              Edit Driver
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                placeholder="Driver's full name"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Mobile Number</Label>
              <Input
                type="tel"
                value={editForm.mobile}
                onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                placeholder="+880 1XX XXX XXXX"
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                New Password
                <span className="text-xs text-slate-400 font-normal ml-2">
                  (leave blank to keep current)
                </span>
              </Label>
              <div className="relative">
                <Input
                  type={showEditPassword ? 'text' : 'password'}
                  value={editForm.password}
                  onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  placeholder="Enter new password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowEditPassword(!showEditPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                >
                  {showEditPassword
                    ? <EyeOff className="w-4 h-4" />
                    : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {editUser && (
                <p className="text-xs text-slate-400">
                  Current password:{' '}
                  <span className="font-mono text-slate-600">{editUser.rawPassword}</span>
                </p>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditUser(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleEditSave}
              disabled={editLoading}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {editLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}