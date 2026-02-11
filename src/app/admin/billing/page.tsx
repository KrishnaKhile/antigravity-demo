'use client';

import { useState, useEffect } from 'react';
import { Calendar, CheckCircle, AlertCircle, FileText, Play } from 'lucide-react';

interface DueItem {
    _id: string;
    client: { _id: string; name: string };
    service: { name: string; defaultPrice: number };
    customPrice: number;
    billingCycle: string;
    nextBillingDate?: string;
    startDate?: string;
    endDate?: string;
}

export default function BillingPage() {
    const [dueItems, setDueItems] = useState<DueItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState<string | null>(null);

    useEffect(() => {
        fetchDueItems();
    }, []);

    const fetchDueItems = async () => {
        try {
            const res = await fetch('/api/billing/due');
            const data = await res.json();
            if (Array.isArray(data)) setDueItems(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    useEffect(() => {
        // Auto-select all by default when loaded? Or let user pick?
        // Let's auto-select all initially.
        if (dueItems.length > 0 && selectedIds.length === 0) {
            setSelectedIds(dueItems.map(i => i._id));
        }
    }, [dueItems]);

    const toggleService = (id: string) => {
        if (selectedIds.includes(id)) {
            setSelectedIds(selectedIds.filter(s => s !== id));
        } else {
            setSelectedIds([...selectedIds, id]);
        }
    };

    const generateInvoice = async (clientId: string, groupItems: DueItem[]) => {
        // Filter selection for this client
        const servicesToBill = selectedIds.filter(id => groupItems.some(item => item._id === id));

        if (servicesToBill.length === 0) {
            alert('Please select at least one service to bill.');
            return;
        }

        setProcessing(clientId);
        try {
            const res = await fetch('/api/invoices', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clientId,
                    serviceIds: servicesToBill // Pass specific IDs
                })
            });

            if (res.ok) {
                alert('Invoice Generated for ' + servicesToBill.length + ' services!');
                fetchDueItems();
                // Clear processed from selection
                setSelectedIds(prev => prev.filter(id => !servicesToBill.includes(id)));
            } else {
                const err = await res.json();
                alert('Error: ' + err.error);
            }
        } catch (e) {
            alert('Failed to generate');
        } finally {
            setProcessing(null);
        }
    };

    // Group by Client
    const clientGroups: { [key: string]: DueItem[] } = {};
    dueItems.forEach(item => {
        const cId = item.client._id;
        if (!clientGroups[cId]) clientGroups[cId] = [];
        clientGroups[cId].push(item);
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-white">Billing Overview</h1>
                    <p className="text-gray-400 text-sm">Select services to renew and generate invoices.</p>
                </div>
            </div>

            {loading ? (
                <div className="text-center py-10 text-gray-500 animate-pulse">Checking for due services...</div>
            ) : (
                <div className="space-y-6">
                    {Object.keys(clientGroups).length === 0 ? (
                        <div className="p-12 text-center text-gray-500 bg-gray-900 border border-gray-800 rounded-xl">
                            <CheckCircle size={48} className="mx-auto mb-4 text-green-500 opacity-50" />
                            <p className="text-lg text-gray-300">All caught up!</p>
                            <p className="text-sm">No services are due for billing in the next 7 days.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4">
                            {Object.keys(clientGroups).map(clientId => {
                                const group = clientGroups[clientId];
                                const clientName = group[0].client.name;

                                // Calculate total logic based on SELECTION
                                const clientSelectedIds = selectedIds.filter(id => group.some(g => g._id === id));
                                const selectedTotal = group
                                    .filter(item => clientSelectedIds.includes(item._id))
                                    .reduce((sum, item) => sum + item.customPrice, 0);

                                return (
                                    <div key={clientId} className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-all shadow-lg flex flex-col gap-4">
                                        <div className="flex justify-between items-start">
                                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                                {clientName}
                                                <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded border border-gray-700">
                                                    {group.length} Services Total
                                                </span>
                                            </h3>
                                        </div>

                                        <div className="space-y-2 bg-black/20 rounded-lg p-3 border border-gray-800/50">
                                            {group.map(item => (
                                                <div key={item._id} className="flex items-center gap-3 p-2 hover:bg-white/5 rounded transition-colors cursor-pointer" onClick={() => toggleService(item._id)}>
                                                    <input
                                                        type="checkbox"
                                                        className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-blue-600 focus:ring-offset-gray-900"
                                                        checked={selectedIds.includes(item._id)}
                                                        onChange={() => toggleService(item._id)}
                                                    />
                                                    <div className="flex-1 flex justify-between items-center text-sm">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-gray-300 font-medium">{item.service.name}</span>
                                                            <span className="text-xs text-red-400 bg-red-900/10 px-1 rounded">
                                                                Due: {item.nextBillingDate ? new Date(item.nextBillingDate).toLocaleDateString() : 'Now'}
                                                            </span>
                                                        </div>
                                                        <span className="font-mono text-gray-400">₹{item.customPrice.toLocaleString()}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="flex items-center justify-between border-t border-gray-800 pt-4">
                                            <div>
                                                <p className="text-xs text-gray-500 uppercase">Selected Total</p>
                                                <p className="text-xl font-bold text-white">₹{selectedTotal.toLocaleString()} <span className="text-xs font-normal text-gray-500">+ GST</span></p>
                                            </div>
                                            <button
                                                onClick={() => generateInvoice(clientId, group)}
                                                disabled={processing === clientId || clientSelectedIds.length === 0}
                                                className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {processing === clientId ? (
                                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                                ) : (
                                                    <FileText size={16} />
                                                )}
                                                Generate Bill ({clientSelectedIds.length})
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
