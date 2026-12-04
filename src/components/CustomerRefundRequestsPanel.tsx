import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CustomerRefundRequestRecord,
  getCustomerRefundDashboard,
  reviewCustomerRefund,
} from '../cloudflareAdminApi';

interface CustomerRefundRequestsPanelProps {
  active: boolean;
  onToast: (message: string, type?: 'success' | 'danger' | 'info' | 'warning') => void;
}

const formatDate = (value?: number | string) => {
  if (value === undefined || value === null || value === '') return '—';
  const date = typeof value === 'number' ? new Date(value) : new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
};

const timestamp = (value?: number | string) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const parsed = Date.parse(String(value || ''));
  return Number.isFinite(parsed) ? parsed : 0;
};

export const CustomerRefundRequestsPanel: React.FC<CustomerRefundRequestsPanelProps> = ({
  active,
  onToast,
}) => {
  const [requests, setRequests] = useState<CustomerRefundRequestRecord[]>([]);
  const [customers, setCustomers] = useState<Record<string, { name?: string; phone?: string }>>({});
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getCustomerRefundDashboard();
      setRequests(Array.isArray(data.refundRequests) ? data.refundRequests : []);
      setCustomers(Object.fromEntries((data.customers || []).map((customer) => [
        customer.id,
        { name: customer.name, phone: customer.phone },
      ])));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not load Customer refund requests';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (active) void refresh();
  }, [active, refresh]);

  const pendingCount = useMemo(
    () => requests.filter((item) => String(item.status || '').toUpperCase() === 'REQUESTED').length,
    [requests]
  );

  const decide = async (request: CustomerRefundRequestRecord, approve: boolean) => {
    const id = String(request.id || '');
    if (!id || String(request.status || '').toUpperCase() !== 'REQUESTED') return;
    const customer = customers[request.customerId || ''];
    const amount = Number(request.amountPaise || 0) / 100;
    const action = approve ? 'approve and credit this amount to the customer wallet' : 'reject this refund request';
    const detail = `Are you sure you want to ${action}?\nCustomer: ${customer?.name || 'Customer'}\nOrder: ${request.orderId || '—'}\nAmount: ₹${amount.toFixed(2)}`;
    if (!window.confirm(detail)) return;

    setBusyId(id);
    try {
      await reviewCustomerRefund(id, approve, approve ? 'Approved by Admin' : 'Rejected by Admin');
      onToast(
        approve ? 'Refund approved and customer wallet credited.' : 'Refund request rejected.',
        approve ? 'success' : 'warning'
      );
      await refresh();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Customer refund review failed', 'danger');
    } finally {
      setBusyId('');
    }
  };

  const sorted = [...requests].sort((a, b) => timestamp(b.createdAt) - timestamp(a.createdAt));

  return (
    <div className="card" style={{ marginBottom: 18, border: '1.5px solid #7c3aed' }}>
      <div className="card-title">
        <span style={{ color: '#6d28d9' }}>Customer Refund Requests</span>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="badge badge-warning">{pendingCount} Pending</span>
          <button type="button" className="btn-outline" onClick={() => void refresh()} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" style={{ padding: 12, borderRadius: 8, background: 'rgba(239,68,68,.10)', color: '#ef4444', marginBottom: 12 }}>
          {error}
        </div>
      )}

      <div className="table-responsive" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', minWidth: 860 }}>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Order</th>
              <th>Amount</th>
              <th>Reason / Note</th>
              <th>Method</th>
              <th>Submitted</th>
              <th>Status / Action</th>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && !loading ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24 }}>No Customer refund requests.</td></tr>
            ) : sorted.map((item) => {
              const id = String(item.id || '');
              const isPending = String(item.status || '').toUpperCase() === 'REQUESTED';
              const customer = customers[item.customerId || ''];
              const busy = busyId === id;
              return (
                <tr key={id}>
                  <td>
                    <strong>{customer?.name || 'Customer'}</strong>
                    <div><small>{customer?.phone || ''}</small></div>
                  </td>
                  <td><code>{String(item.orderId || '').slice(-8) || '—'}</code></td>
                  <td><strong>₹{(Number(item.amountPaise || 0) / 100).toFixed(2)}</strong></td>
                  <td>
                    <div>{item.reason || 'No reason supplied'}</div>
                    {item.note && <small>{item.note}</small>}
                    {item.adminNote && <small>Admin: {item.adminNote}</small>}
                  </td>
                  <td>{item.method || 'WALLET'}</td>
                  <td>{formatDate(item.createdAt)}</td>
                  <td>
                    {isPending ? (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-success btn-sm" disabled={busy} onClick={() => void decide(item, true)}>
                          {busy ? 'Saving…' : 'Approve & Credit'}
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => void decide(item, false)}>
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className={String(item.status).toUpperCase() === 'APPROVED' ? 'badge badge-success' : 'badge badge-danger'}>
                        {item.status || 'UNKNOWN'}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {loading && <p style={{ margin: '10px 0 0', color: 'var(--text-muted)' }}>Loading refund requests…</p>}
    </div>
  );
};
