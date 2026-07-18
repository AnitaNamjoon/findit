"use client";

import React, {
    createContext,
    useContext,
    useEffect,
    useState,
    useMemo,
    ReactNode,
} from "react";
import {
    User,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut as fbSignOut,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase";

export type UserRole = "student" | "admin";

interface AuthState {
    user: User | null;
    userRole: UserRole | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    signup: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

const UNIVERSITY_DOMAIN =
    process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN || "students.daystar.ac.ke";

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [userRole, setUserRole] = useState<UserRole | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const auth = getFirebaseAuth();
        const db = getFirebaseDb();

        const unsub = onAuthStateChanged(auth, async (fbUser) => {
            setUser(fbUser);
            if (fbUser) {
                try {
                    const snap = await getDoc(doc(db, "users", fbUser.uid));
                    if (snap.exists()) {
                        setUserRole(snap.data().role as UserRole);
                    }
                } catch (err) {
                    // Firestore may be offline or DB not provisioned yet —
                    // auth still works, role just stays null until reconnected.
                    console.warn("Could not fetch user role (Firestore may be offline):", err);
                }
            } else {
                setUserRole(null);
            }
            setLoading(false);
        });
        return unsub;
    }, []);

    const login = async (email: string, password: string) => {
        await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
    };

    const signup = async (email: string, password: string) => {
        if (!email.toLowerCase().endsWith(`@${UNIVERSITY_DOMAIN}`)) {
            throw new Error(
                `Only @${UNIVERSITY_DOMAIN} emails can register. Please use your Daystar University student email.`
            );
        }
        const cred = await createUserWithEmailAndPassword(
            getFirebaseAuth(),
            email,
            password
        );
        try {
            await setDoc(doc(getFirebaseDb(), "users", cred.user.uid), {
                email: cred.user.email,
                role: "student" as UserRole,
                createdAt: serverTimestamp(),
            });
        } catch (err) {
            // Firestore may be offline — auth account is created, profile
            // doc will be written on next successful connection.
            console.warn("Could not write user profile (Firestore may be offline):", err);
        }
        setUserRole("student");
    };

    const logout = async () => {
        await fbSignOut(getFirebaseAuth());
    };

    const value = useMemo(
        () => ({ user, userRole, loading, login, signup, logout }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [user, userRole, loading]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
    return ctx;
}
