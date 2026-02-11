'use client';

import { useState, useEffect } from 'react';
import { FileText, Plus, Download, Filter, MoreHorizontal } from 'lucide-react';

interface Invoice {
    _id: string;
    invoiceNumber: string;
    client: { name: string; email: string };
    totalAmount: number;
    status: string;
    dueDate: string;
    createdAt: string;
}

interface ClientOption { _id: string; name: string; }

export default function InvoicesPage() {
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [clients, setClients] = useState<ClientOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [selectedClientId, setSelectedClientId] = useState('');
    const [generating, setGenerating] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [invRes, cliRes] = await Promise.all([
                fetch('/api/invoices'),
                fetch('/api/clients')
            ]);
            const invData = await invRes.json();
            const cliData = await cliRes.json();

            if (Array.isArray(invData)) setInvoices(invData);
            if (Array.isArray(cliData)) setClients(cliData);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerate = async () => {
        if (!selectedClientId) return;
        setGenerating(true);
        try {
            const res = await fetch('/api/invoices', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ clientId: selectedClientId })
            });

            const data = await res.json();
            if (res.ok) {
                setShowModal(false);
                fetchData();
            } else {
                alert(data.error || 'Failed to generate');
            }
        } catch (err) {
            console.error(err);
        } finally {
            setGenerating(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-white">Invoices</h1>
                    <p className="text-gray-400 text-sm">Track and manage client billing.</p>
                </div>
                <div className="flex gap-2">
                    <button className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors border border-gray-700">
                        <Filter size={16} />
                        Filter
                    </button>
                    <button
                        onClick={() => setShowModal(true)}
                        className="flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-500 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
                    >
                        <Plus size={18} />
                        Generate
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="text-center py-10 text-gray-500 animate-pulse">Loading invoices...</div>
            ) : (
                <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-lg">
                    {/* Desktop Table - Hidden on Mobile */}
                    <div className="hidden md:block">
                        <table className="w-full text-left">
                            <thead className="bg-gray-800/50 text-gray-400 text-xs uppercase tracking-wider">
                                <tr>
                                    <th className="p-4 font-medium">Invoice #</th>
                                    <th className="p-4 font-medium">Client</th>
                                    <th className="p-4 font-medium">Date Issued</th>
                                    <th className="p-4 font-medium">Amount</th>
                                    <th className="p-4 font-medium">Status</th>
                                    <th className="p-4 font-medium text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {invoices.map((inv) => (
                                    <tr key={inv._id} className="hover:bg-gray-800/30 transition-colors group">
                                        <td className="p-4 font-mono text-orange-400 font-medium">{inv.invoiceNumber}</td>
                                        <td className="p-4 text-white font-medium">{inv.client?.name || 'Unknown'}</td>
                                        <td className="p-4 text-gray-400 text-sm">{new Date(inv.createdAt).toLocaleDateString()}</td>
                                        <td className="p-4 font-bold text-white">₹{inv.totalAmount.toLocaleString()}</td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${inv.status === 'PAID' ? 'bg-green-900/30 text-green-400' :
                                                inv.status === 'PENDING' ? 'bg-yellow-900/30 text-yellow-400' : 'bg-red-900/30 text-red-400'
                                                }`}>
                                                {inv.status}
                                            </span>
                                        </td>
                                        <td className="p-4 text-right">
                                            <button
                                                onClick={() => window.open(`/api/invoices/download?id=${inv._id}`, '_blank')}
                                                className="text-gray-500 hover:text-blue-400 p-2 rounded hover:bg-blue-900/10"
                                            >
                                                <Download size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Cards - Visible only on Mobile */}
                    <div className="md:hidden divide-y divide-gray-800">
                        {invoices.map((inv) => (
                            <div key={inv._id} className="p-4 space-y-3">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <span className="font-mono text-orange-400 font-medium text-sm">{inv.invoiceNumber}</span>
                                        <h3 className="text-white font-medium mt-1">{inv.client?.name}</h3>
                                    </div>
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${inv.status === 'PAID' ? 'bg-green-900/30 text-green-400' :
                                        inv.status === 'PENDING' ? 'bg-yellow-900/30 text-yellow-400' : 'bg-red-900/30 text-red-400'
                                        }`}>
                                        {inv.status}
                                    </span>
                                </div>
                                <div className="flex justify-between items-end">
                                    <div className="text-sm text-gray-400">
                                        {new Date(inv.createdAt).toLocaleDateString()}
                                    </div>
                                    <div className="text-xl font-bold text-white">
                                        ₹{inv.totalAmount.toLocaleString()}
                                    </div>
                                </div>
                                <div className="pt-2 flex gap-2">
                                    <button className="flex-1 py-2 text-sm bg-gray-800 rounded text-gray-300 hover:bg-gray-700">View Details</button>
                                    <button className="flex-1 py-2 text-sm bg-blue-900/20 text-blue-400 rounded hover:bg-blue-900/30">Download PDF</button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {invoices.length === 0 && (
                        <div className="p-12 text-center text-gray-500">
                            <FileText size={48} className="mx-auto mb-4 opacity-50" />
                            <p>No invoices found.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-gray-900 rounded-xl border border-gray-800 w-full max-w-md p-6 shadow-2xl">
                        <h2 className="text-xl font-bold text-white mb-2">Generate Invoice</h2>
                        <p className="text-gray-400 text-sm mb-6">Create a bill for pending unbilled services.</p>

                        <div className="mb-6">
                            <label className="block text-sm text-gray-400 mb-1">Select Client</label>
                            <select
                                className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all appearance-none"
                                value={selectedClientId}
                                onChange={e => setSelectedClientId(e.target.value)}
                            >
                                <option value="">-- Choose Client --</option>
                                {clients.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                            </select>
                        </div>

                        <div className="flex justify-end gap-3">
                            <button onClick={() => setShowModal(false)} className="px-4 py-2 rounded text-gray-400 hover:bg-gray-800">Cancel</button>
                            <button
                                onClick={handleGenerate}
                                disabled={generating || !selectedClientId}
                                className="px-4 py-2 bg-orange-600 rounded hover:bg-orange-500 text-white font-medium disabled:opacity-50"
                            >
                                {generating ? 'Processing...' : 'Generate Invoice'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
