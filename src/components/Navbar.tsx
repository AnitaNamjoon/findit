"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { usePathname } from "next/navigation";

export default function Navbar() {
    const { user, loading, logout } = useAuth();
    const pathname = usePathname();

    const isAuthPage = pathname === "/login" || pathname === "/signup";

    return (
        <nav className="navbar">
            <div className="navbar-inner">
                <Link href="/" className="navbar-brand">
                    📍 <span>FindIt</span>
                </Link>

                <div className="navbar-links">
                    {loading ? null : user ? (
                        <>
                            <Link href="/report-lost">
                                🔴 <span className="hide-mobile">Report Lost</span>
                            </Link>
                            <Link href="/post-found">
                                🟢 <span className="hide-mobile">Post Found</span>
                            </Link>
                            <button onClick={() => logout()} title="Sign out">
                                Sign Out
                            </button>
                        </>
                    ) : !isAuthPage ? (
                        <>
                            <Link href="/login">Sign In</Link>
                            <Link href="/signup" className="btn-primary-small">
                                Sign Up
                            </Link>
                        </>
                    ) : null}
                </div>
            </div>
        </nav>
    );
}
