'use client';

import { Fragment, useCallback, useEffect, useState } from 'react';
import { useBranches, type BranchSummary } from '@/lib/hooks/useBranches';

type UserRole = 'tech' | 'dispatcher' | 'admin' | 'superadmin';

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: string | number;
  branchId: string | null;
  branchName?: string | null;
}

interface EditFormState {
  name: string;
  email: string;
  role: UserRole;
  branchId: string;
}

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'tech', label: 'Technicien' },
  { value: 'dispatcher', label: 'Dispatcher' },
  { value: 'admin', label: 'Admin' },
  { value: 'superadmin', label: 'Super Admin' },
];

export function SuperAdminConsole() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const { branches } = useBranches();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'tech' as UserRole,
    branchId: '',
  });
  const [creating, setCreating] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [editForm, setEditForm] = useState<EditFormState>({
    name: '',
    email: '',
    role: 'tech',
    branchId: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/super-admin/users');
      if (!response.ok) {
        throw new Error('Failed to load users');
      }
      const data = await response.json();
      const mapped: ManagedUser[] = (data.users || []).map((user: any) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.active,
        createdAt: user.createdAt,
        branchId: user.branchId ?? null,
        branchName: user.branchName ?? null,
      }));
      setUsers(mapped);
    } catch (err: any) {
      setError(err?.message || 'Impossible de charger les Utilisateurs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setCreating(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const response = await fetch('/api/super-admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Creation failed');
      }
      setForm({
        name: '',
        email: '',
        password: '',
        role: 'tech',
        branchId: '',
      });
      setSuccessMessage('Compte cree avec succes.');
      await fetchUsers();
    } catch (err: any) {
      setError(err?.message || 'Impossible de creer le compte');
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (userId: string, role: UserRole) => {
    try {
      const response = await fetch(`/api/super-admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Mise à jour impossible');
      }
      await fetchUsers();
    } catch (err: any) {
      setError(err?.message || 'Impossible de mettre à jour le role');
    }
  };

  const handleDelete = async (userId: string) => {
    if (!confirm('Supprimer ce compte?')) return;
    try {
      const response = await fetch(`/api/super-admin/users/${userId}`, {
        method: 'DELETE',
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Suppression impossible');
      }
      await fetchUsers();
    } catch (err: any) {
      setError(err?.message || 'Impossible de Supprimer le compte');
    }
  };

  const handleEditChange = (field: keyof EditFormState, value: string) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleBranchChangeInline = async (userId: string, branchId: string) => {
    try {
      const response = await fetch(`/api/super-admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ branchId: branchId || null }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Mise à jour impossible');
      }
      await fetchUsers();
    } catch (err: any) {
      setError(err?.message || 'Impossible de mettre à jour la succursale');
    }
  };

  const openEditModal = (user: ManagedUser) => {
    setEditingUser(user);
    setEditForm({
      name: user.name,
      email: user.email,
      role: user.role,
      branchId: user.branchId || '',
    });
    setGeneratedPassword(null);
    setError(null);
    setSuccessMessage(null);
  };

  const handleEditSubmit = async () => {
    if (!editingUser) return;
    setSavingEdit(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const response = await fetch(`/api/super-admin/users/${editingUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editForm,
          branchId: editForm.branchId || null,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Mise à jour impossible');
      }
      setSuccessMessage('Compte mis à jour.');
      setEditingUser(null);
      await fetchUsers();
    } catch (err: any) {
      setError(err?.message || 'Impossible de mettre à jour le compte');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleResetPassword = async (password?: string) => {
    if (!editingUser) return false;
    setResettingPassword(true);
    setGeneratedPassword(null);
    setError(null);
    setSuccessMessage(null);
    try {
      const response = await fetch(
        `/api/super-admin/users/${editingUser.id}/reset-password`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(password ? { password } : {}),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Réinitialisation impossible');
      }
      setGeneratedPassword(data.tempPassword);
      setSuccessMessage(
        data.generated ? 'Mot de passe temporaire généré.' : 'Mot de passe mis à jour.',
      );
      return true;
    } catch (err: any) {
      setError(err?.message || 'Impossible de réinitialiser le mot de passe');
      return false;
    } finally {
      setResettingPassword(false);
    }
  };

  return (
    <Fragment>
      <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900 mb-4">Créer un compte</h2>
        <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">Nom complet</label>
            <input
              type="text"
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              required
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">Courriel</label>
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              required
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">Mot de passe</label>
            <input
              type="password"
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              required
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">Rôle</label>
            <select
              value={form.role}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, role: event.target.value as UserRole }))
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">Succursale</label>
            <select
              value={form.branchId}
              onChange={(event) => setForm((prev) => ({ ...prev, branchId: event.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Toutes (Super Admin)</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500">
              Laisser vide pour donner accès à toutes les succursales.
            </p>
          </div>
          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {creating ? 'création...' : 'créer le compte'}
            </button>
          </div>
        </form>
      </div>

      {(error || successMessage) && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            error
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-green-200 bg-green-50 text-green-700'
          }`}
        >
          {error || successMessage}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Utilisateurs</h2>
            <p className="text-sm text-slate-500">
              {loading ? 'Chargement...' : `${users.length} compte(s)`}
            </p>
          </div>
          <button
            type="button"
            onClick={fetchUsers}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Rafraîchir
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2">Nom</th>
                <th className="px-4 py-2">Courriel</th>
                <th className="px-4 py-2">Rôle</th>
                <th className="px-4 py-2">Succursale</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="px-4 py-2 font-medium text-slate-900">{user.name}</td>
                  <td className="px-4 py-2 text-slate-600">{user.email}</td>
                  <td className="px-4 py-2">
                    <select
                      value={user.role}
                      onChange={(event) =>
                        handleRoleChange(user.id, event.target.value as UserRole)
                      }
                      className="rounded-lg border border-slate-300 px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {ROLE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-2">
                    <select
                      value={user.branchId || ''}
                      onChange={(event) => handleBranchChangeInline(user.id, event.target.value)}
                      className="rounded-lg border border-slate-300 px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Toutes (super admin)</option>
                      {branches.map((branch) => (
                        <option key={branch.id} value={branch.id}>
                          {branch.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(user)}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(user.id)}
                        className="text-xs font-semibold text-red-600 hover:text-red-700"
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    Aucun compte trouvé.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>
      <MetadataManager />
      {editingUser && (
        <EditUserModal
          user={editingUser}
          form={editForm}
          branches={branches}
          saving={savingEdit}
          resetting={resettingPassword}
          tempPassword={generatedPassword}
          onClose={() => setEditingUser(null)}
          onChange={handleEditChange}
          onSubmit={handleEditSubmit}
          onResetPassword={handleResetPassword}
        />
      )}
    </Fragment>
  );
}

interface EditUserModalProps {
  user: ManagedUser;
  form: EditFormState;
  branches: BranchSummary[];
  saving: boolean;
  resetting: boolean;
  tempPassword: string | null;
  onClose: () => void;
  onChange: (field: keyof EditFormState, value: string) => void;
  onSubmit: () => void;
  onResetPassword: (password?: string) => Promise<boolean>;
}

function EditUserModal({
  user,
  form,
  branches,
  saving,
  resetting,
  tempPassword,
  onClose,
  onChange,
  onSubmit,
  onResetPassword,
}: EditUserModalProps) {
  const [customPassword, setCustomPassword] = useState('');
  const [customPasswordError, setCustomPasswordError] = useState<string | null>(null);
  const canSubmit = form.name.trim().length > 0 && form.email.trim().length > 0;

  const handleCustomPassword = async () => {
    if (!customPassword || customPassword.trim().length < 8) {
      setCustomPasswordError('Minimum 8 caractères.');
      return;
    }
    setCustomPasswordError(null);
    const ok = await onResetPassword(customPassword.trim());
    if (ok) {
      setCustomPassword('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-blue-600 font-semibold">
              Modifier le compte
            </p>
            <h3 className="text-lg font-semibold text-slate-900">{user.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            ✕
          </button>
        </div>
        <div className="px-5 py-4 space-y-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">Nom complet</label>
            <input
              type="text"
              value={form.name}
              onChange={(event) => onChange('name', event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">Courriel</label>
            <input
              type="email"
              value={form.email}
              onChange={(event) => onChange('email', event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">Rôle</label>
            <select
              value={form.role}
              onChange={(event) => onChange('role', event.target.value as UserRole)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {ROLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">Succursale</label>
            <select
              value={form.branchId}
              onChange={(event) => onChange('branchId', event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Toutes (Super Admin)</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-slate-700">Succursale</label>
            <select
              value={form.branchId}
              onChange={(event) => onChange('branchId', event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Toutes (super admin)</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">Mot de passe temporaire</p>
                <p className="text-xs text-slate-500">
                  Génère un nouveau mot de passe et affiche-le une seule fois.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await onResetPassword();
                }}
                disabled={resetting}
                className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
              >
                {resetting ? 'Génération...' : 'Générer'}
              </button>
            </div>
            {tempPassword && (
              <div className="rounded-md border border-dashed border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 flex items-center justify-between gap-3">
                <span>{tempPassword}</span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(tempPassword)}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Copier
                </button>
              </div>
            )}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-slate-600">
                Définir manuellement
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customPassword}
                  onChange={(event) => setCustomPassword(event.target.value)}
                  placeholder="Min. 8 caractères"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={handleCustomPassword}
                  disabled={resetting}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  Appliquer
                </button>
              </div>
              {customPasswordError && (
                <p className="text-xs text-red-600">{customPasswordError}</p>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={saving || !canSubmit}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface PageMetadataEntry {
  id: string;
  route: string;
  title: string;
  description: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  twitterTitle: string | null;
  twitterDescription: string | null;
  twitterImage: string | null;
  updatedAt: string | null;
}

interface MetadataFormState {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
}

function MetadataManager() {
  const [entries, setEntries] = useState<PageMetadataEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState({
    route: '',
    title: '',
    description: '',
  });

  const fetchMetadata = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/super-admin/metadata');
      if (!response.ok) {
        throw new Error('Impossible de charger les métadonnées');
      }
      const data = await response.json();
      setEntries(data.metadata || []);
    } catch (err: any) {
      setError(err?.message || 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMetadata();
  }, [fetchMetadata]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setCreating(true);
    setCreateError(null);
    setCreateSuccess(null);
    try {
      const response = await fetch('/api/super-admin/metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          route: createForm.route.trim(),
          title: createForm.title.trim(),
          description: createForm.description.trim() || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Impossible de créer l’entrée');
      }
      setCreateForm({ route: '', title: '', description: '' });
      setCreateSuccess('Entrée ajoutée');
      await fetchMetadata();
    } catch (err: any) {
      setCreateError(err?.message || 'Erreur lors de la création');
    } finally {
      setCreating(false);
    }
  };

  const handleSave = async (id: string, form: MetadataFormState) => {
    setSavingId(id);
    try {
      const response = await fetch(`/api/super-admin/metadata/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim() || null,
          ogTitle: form.ogTitle.trim() || null,
          ogDescription: form.ogDescription.trim() || null,
          ogImage: form.ogImage.trim() || null,
          twitterTitle: form.twitterTitle.trim() || null,
          twitterDescription: form.twitterDescription.trim() || null,
          twitterImage: form.twitterImage.trim() || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Impossible de sauvegarder');
      }
      await fetchMetadata();
    } catch (err: any) {
      setError(err?.message || 'Erreur lors de la sauvegarde');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section className="mt-10 space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">SEO & Métadonnées</h2>
            <p className="text-sm text-slate-500">
              Contrôlez les titres/descriptions partagés sur le web.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchMetadata}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Rafraîchir
          </button>
        </div>

        <form
          onSubmit={handleCreate}
          className="mb-6 grid gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-4 md:grid-cols-3"
        >
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-600">Route</label>
            <input
              type="text"
              value={createForm.route}
              onChange={(event) => setCreateForm((prev) => ({ ...prev, route: event.target.value }))}
              placeholder="/nouvelle-route"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-600">Titre</label>
            <input
              type="text"
              value={createForm.title}
              onChange={(event) => setCreateForm((prev) => ({ ...prev, title: event.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-1">
            <label className="text-xs font-semibold text-slate-600">Description</label>
            <input
              type="text"
              value={createForm.description}
              onChange={(event) =>
                setCreateForm((prev) => ({ ...prev, description: event.target.value }))
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {creating ? 'Ajout...' : 'Ajouter une route'}
            </button>
          </div>
          {(createError || createSuccess) && (
            <div
              className={`md:col-span-3 rounded border px-3 py-2 text-xs ${
                createError
                  ? 'border-red-200 bg-red-50 text-red-600'
                  : 'border-green-200 bg-green-50 text-green-700'
              }`}
            >
              {createError || createSuccess}
            </div>
          )}
        </form>

        {error && (
          <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-6 text-center text-sm text-slate-500">Chargement...</div>
        ) : (
          <div className="space-y-4">
            {entries.map((entry) => (
              <MetadataCard
                key={entry.id}
                entry={entry}
                onSave={handleSave}
                saving={savingId === entry.id}
              />
            ))}
            {entries.length === 0 && (
              <div className="py-6 text-center text-sm text-slate-500">
                Aucune métadonnée enregistrée.
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

interface MetadataCardProps {
  entry: PageMetadataEntry;
  saving: boolean;
  onSave: (id: string, form: MetadataFormState) => Promise<void>;
}

function MetadataCard({ entry, saving, onSave }: MetadataCardProps) {
  const [form, setForm] = useState<MetadataFormState>({
    title: entry.title,
    description: entry.description || '',
    ogTitle: entry.ogTitle || '',
    ogDescription: entry.ogDescription || '',
    ogImage: entry.ogImage || '',
    twitterTitle: entry.twitterTitle || '',
    twitterDescription: entry.twitterDescription || '',
    twitterImage: entry.twitterImage || '',
  });

  useEffect(() => {
    setForm({
      title: entry.title,
      description: entry.description || '',
      ogTitle: entry.ogTitle || '',
      ogDescription: entry.ogDescription || '',
      ogImage: entry.ogImage || '',
      twitterTitle: entry.twitterTitle || '',
      twitterDescription: entry.twitterDescription || '',
      twitterImage: entry.twitterImage || '',
    });
  }, [entry]);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Route</p>
          <p className="font-semibold text-slate-900">{entry.route}</p>
        </div>
        {entry.updatedAt && (
          <p className="text-xs text-slate-500">
            Dernière maj&nbsp;:
            {' '}
            {new Date(entry.updatedAt).toLocaleString('fr-CA')}
          </p>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-slate-600">Titre</label>
          <input
            type="text"
            value={form.title}
            onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-slate-600">Description</label>
          <textarea
            value={form.description}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, description: event.target.value }))
            }
            rows={2}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-slate-600">OG Title</label>
          <input
            type="text"
            value={form.ogTitle}
            onChange={(event) => setForm((prev) => ({ ...prev, ogTitle: event.target.value }))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-slate-600">OG Description</label>
          <textarea
            value={form.ogDescription}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, ogDescription: event.target.value }))
            }
            rows={2}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-slate-600">OG Image URL</label>
          <input
            type="text"
            value={form.ogImage}
            onChange={(event) => setForm((prev) => ({ ...prev, ogImage: event.target.value }))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-slate-600">Twitter Title</label>
          <input
            type="text"
            value={form.twitterTitle}
            onChange={(event) => setForm((prev) => ({ ...prev, twitterTitle: event.target.value }))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-slate-600">Twitter Description</label>
          <textarea
            value={form.twitterDescription}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, twitterDescription: event.target.value }))
            }
            rows={2}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-slate-600">Twitter Image URL</label>
          <input
            type="text"
            value={form.twitterImage}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, twitterImage: event.target.value }))
            }
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={() => onSave(entry.id, form)}
          disabled={saving}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'Sauvegarde...' : 'Enregistrer'}
        </button>
      </div>
    </div>
  );
}
