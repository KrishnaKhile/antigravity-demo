'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function AdminNav() {
    const pathname = usePathname();

    const links = [
        { href: '/admin/dashboard', label: 'Dashboard' },
        { href: '/admin/clients', label: 'Clients' },
        { href: '/admin/services', label: 'Services' },
        { href: '/admin/assign-service', label: 'Assignments' },
        { href: '/admin/invoices', label: 'Invoices' },
    ];

    return (
        <nav className="bg-gray-800 border-b border-gray-700 p-4">
            <div className="max-w-6xl mx-auto flex gap-6 overflow-x-auto">
                {links.map(link => {
                    const isActive = pathname === link.href;
                    return (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={`text-sm font-medium whitespace-nowrap transition-colors ${isActive ? 'text-blue-400' : 'text-gray-400 hover:text-white'
                                }`}
                        >
                            {link.label}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
} 
