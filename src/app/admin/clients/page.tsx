'use client';

import { useState, useEffect } from 'react';
import { Search, Plus, ExternalLink, ShieldCheck, Mail, Phone, MoreVertical } from 'lucide-react';

interface Client {
    _id: string;
    name: string;
    email: string;
    phone: string;
    allowedDomainURL: string;
    gstEnabled: boolean;
}

export default function ClientsPage() {
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [generatedLink, setGeneratedLink] = useState('');

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        allowedDomainURL: '',
        gstEnabled: false,
        gstNumber: '',
    });

    useEffect(() => {
        fetchClients();
    }, []);

    const fetchClients = async () => {
        try {
            const res = await fetch('/api/clients');
            const data = await res.json();
            if (Array.isArray(data)) setClients(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateLink = async (clientId: string) => {
        try {
            const res = await fetch('/api/generate-token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ clientId })
            });
            const data = await res.json();
            if (data.token) {
                const url = `${window.location.origin}/iframe/client/${data.token}`;
                setGeneratedLink(url);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/clients', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            if (res.ok) {
                setShowModal(false);
                setFormData({ name: '', email: '', phone: '', allowedDomainURL: '', gstEnabled: false, gstNumber: '' });
                fetchClients();
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-white">Clients</h1>
                    <p className="text-gray-400 text-sm">Manage your client base and access security.</p>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
                >
                    <Plus size={18} />
                    Add New Client
                </button>
            </div>

            {/* Filter/Search Bar */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 text-gray-500" size={18} />
                    <input
                        type="text"
                        placeholder="Search clients by name, email or phone..."
                        className="w-full bg-gray-800 border-none rounded-lg py-2 pl-10 pr-4 text-gray-200 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                </div>
                {/* Could add filter dropdown here */}
            </div>

            {/* Grid for Mobile / Table for Desktop */}
            {loading ? (
                <div className="text-center py-10 text-gray-500 animate-pulse">Loading clients...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {clients.map(client => (
                        <div key={client._id} className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors group">
                            <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
                                        {client.name[0]}
                                    </div>
                                    <div>
                                        <h3 className="text-white font-semibold truncate max-w-[150px]">{client.name}</h3>
                                        {client.gstEnabled && <span className="text-[10px] bg-green-900/50 text-green-400 border border-green-800 px-1.5 py-0.5 rounded">GST Enabled</span>}
                                    </div>
                                </div>
                                <button className="text-gray-500 hover:text-white p-1">
                                    <MoreVertical size={18} />
                                </button>
                            </div>

                            <div className="space-y-3 mb-6">
                                <div className="flex items-center gap-3 text-sm text-gray-400">
                                    <Mail size={16} className="text-gray-600" />
                                    <span className="truncate">{client.email}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-gray-400">
                                    <Phone size={16} className="text-gray-600" />
                                    <span>{client.phone}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-gray-400">
                                    <ShieldCheck size={16} className="text-gray-600" />
                                    <span className="truncate text-xs font-mono bg-gray-800 px-2 py-0.5 rounded">{client.allowedDomainURL}</span>
                                </div>
                            </div>

                            <div className="flex gap-2 pt-4 border-t border-gray-800">
                                <button
                                    className="flex-1 py-2 text-sm font-medium text-gray-300 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors border border-gray-700"
                                >
                                    Manage
                                </button>
                                <button
                                    onClick={() => handleGenerateLink(client._id)}
                                    className="flex-1 py-2 text-sm font-medium text-green-400 bg-green-900/20 hover:bg-green-900/30 border border-green-900/50 rounded-lg transition-colors flex items-center justify-center gap-2"
                                >
                                    <ExternalLink size={14} />
                                    Portal Link
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modals remain mostly the same structure but styled better */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-gray-900 rounded-xl border border-gray-800 w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-bold text-white mb-6">Add New Client</h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* Reusing Form logic but updated classes */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Client Name</label>
                                    <input type="text" required className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-sm text-gray-400 mb-1">Phone</label>
                                    <input type="text" required className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Email</label>
                                <input type="email" required className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-400 mb-1">Allowed Domain (Iframe)</label>
                                <input type="url" required className="w-full bg-gray-800 border border-gray-700 rounded-lg p-2.5 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-600 focus:border-gray-600 transition-all" value={formData.allowedDomainURL} onChange={e => setFormData({ ...formData, allowedDomainURL: e.target.value })} />
                            </div>
                            <div className="flex items-center gap-2">
                                <input type="checkbox" className="w-4 h-4 rounded bg-gray-800 border-gray-700 text-blue-500" checked={formData.gstEnabled} onChange={e => setFormData({ ...formData, gstEnabled: e.target.checked })} />
                                <label className="text-sm text-gray-300">Enable GST</label>
                            </div>
                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded text-gray-400 hover:bg-gray-800">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-500 text-white font-medium">Create Client</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {generatedLink && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-gray-900 rounded-xl p-6 max-w-lg w-full border border-green-500/50 shadow-2xl shadow-green-900/20">
                        <h3 className="text-xl font-bold text-green-400 mb-2">Secure Link Generated</h3>
                        <p className="text-gray-400 text-sm mb-4">
                            Valid for 24 hours. Provide this to the client for iframe embedding.
                        </p>
                        <div className="bg-black p-4 rounded border border-gray-800 break-all font-mono text-sm text-blue-300 mb-6">
                            {generatedLink}
                        </div>
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => { navigator.clipboard.writeText(generatedLink); alert('Copied!'); }}
                                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-semibold"
                            >
                                Copy Link
                            </button>
                            <button
                                onClick={() => setGeneratedLink('')}
                                className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-4 py-2 rounded-lg text-sm"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
