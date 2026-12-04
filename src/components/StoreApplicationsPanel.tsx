import React, { useCallback, useEffect, useState } from 'react';
import {
  getStoreApplications,
  reviewStoreApplication,
  StoreApplicationRecord,
} from '../cloudflareAdminApi';

interface StoreApplicationsPanelProps {
  active: boolean;
  onToast: (message: string, type?: 'success' | 'danger' | 'info' | 'warning') => void;
}

const formatDate = (value?: string) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
};

export const StoreApplicationsPanel: React.FC<StoreApplicationsPanelProps> = ({
  active,
  onToast,
}) => {
  const [applications, setApplications] = useState<StoreApplicationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setApplications(await getStoreApplications());
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not load Store applications';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (active) void refresh();
  }, [active, refresh]);

  const decide = async (application: StoreApplicationRecord, decision: 'APPROVE' | 'REJECT') => {
    const verb = decision === 'APPROVE' ? 'approve' : 'reject';
    if (!window.confirm(`Are you sure you want to ${verb} ${application.name}'s Store application?`)) return;
    setBusyId(application.id);
    try {
      await reviewStoreApplication(application.id, decision);
      onToast(
        decision === 'APPROVE'
          ? 'Store owner account created. Store profile is still pending separate approval.'
          : 'Store application rejected.',
        decision === 'APPROVE' ? 'success' : 'warning'
      );
      await refresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Store application review failed', 'danger');
    } finally {
      setBusyId('');
    }
  };

  const pending = applications.filter((item) => String(item.status).toUpperCase() === 'PENDING');

  return (
    <div className="card" style={{ marginBottom: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
        <div>
          <h3 style={{ margin: 0 }}>Store Partner Applications</h3>
          <p style={{ margin: '5px 0 0', color: 'var(--text-muted, #94a3b8)', fontSize: 13 }}>
            Review applications before enabling Store login. Approval creates the owner account; Store activation remains a separate Admin decision.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="nav-badge-pill">{pending.length} Pending</span>
          <button className="btn-outline" onClick={() => void refresh()} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: 12, borderRadius: 8, background: 'rgba(239,68,68,.10)', color: '#ef4444', marginBottom: 12 }}>
          {error}
        </div>
      )}

      <div className="table-responsive" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', minWidth: 900 }}>
          <thead>
            <tr>
              <th>Applicant</th>
              <th>Contact</th>
              <th>Store details</th>
              <th>UPI</th>
              <th>Location</th>
              <th>Submitted</th>
              <th>Status / Action</th>
            </tr>
          </thead>
          <tbody>
            {applications.length === 0 && !loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24 }}>No Store applications found.</td></tr>
            ) : applications.map((application) => {
              const isPending = String(application.status).toUpperCase() === 'PENDING';
              const busy = busyId === application.id;
              return (
                <tr key={application.id}>
                  <td>
                    <strong>{application.name}</strong>
                    <div style={{ fontSize: 12, color: 'var(--text-muted, #94a3b8)' }}>{application.email}</div>
                  </td>
                  <td>{application.phone || '—'}</td>
                  <td>
                    <strong>{application.cuisine || 'General grocery'}</strong>
                    <div style={{ maxWidth: 240, whiteSpace: 'normal', fontSize: 12 }}>{application.address}</div>
                  </td>
                  <td><code>{application.upi_id || '—'}</code></td>
                  <td>
                    {Number.isFinite(Number(application.latitude)) && Number.isFinite(Number(application.longitude))
                      ? <a href={`https://www.google.com/maps?q=${application.latitude},${application.longitude}`} target="_blank" rel="noreferrer">View map</a>
                      : '—'}
                  </td>
                  <td>{formatDate(application.created_at)}</td>
                  <td>
                    {isPending ? (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="btn-primary" disabled={busy} onClick={() => void decide(application, 'APPROVE')}>
                          {busy ? 'Saving…' : 'Approve'}
                        </button>
                        <button className="btn-danger" disabled={busy} onClick={() => void decide(application, 'REJECT')}>
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className={String(application.status).toUpperCase() === 'APPROVED' ? 'badge-success' : 'badge-danger'}>
                        {String(application.status).toUpperCase()}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {loading && <p style={{ margin: '10px 0 0', color: 'var(--text-muted, #94a3b8)' }}>Loading Store applications…</p>}
    </div>
  );
};
