"use client";

import { useEffect, useState } from "react";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import ItemCard from "@/components/ItemCard";
import Link from "next/link";

interface ItemDoc {
  id: string;
  type: "lost" | "found";
  category: string;
  description: string;
  photoUrl: string;
  pickupPoint: string | null;
  status: "open" | "claimed" | "archived";
  reportedBy: string;
  createdAt: Timestamp | null;
}

type FilterType = "all" | "lost" | "found";

export default function HomePage() {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<ItemDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");

  // Real-time listener
  useEffect(() => {
    const q = query(collection(getFirebaseDb(), "items"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const docs: ItemDoc[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ItemDoc, "id">),
        }));
        setItems(docs);
        setLoading(false);
      },
      (err) => {
        console.error("Feed listener error:", err);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  const filteredItems =
    filter === "all" ? items : items.filter((i) => i.type === filter);

  return (
    <>
      {/* ────── Hero Section ────── */}
      <section className="hero">
        <h1>
          Lost Something on Campus?
          <br />
          <span className="highlight">FindIt&nbsp;Helps.</span>
        </h1>
        <p>
          Daystar University&apos;s central hub for reporting lost items and
          posting found belongings. Real-time updates — no manual refresh
          needed.
        </p>

        {!authLoading && user && (
          <div className="hero-actions">
            <Link href="/report-lost" className="btn btn-primary">
              🔴 Report Lost Item
            </Link>
            <Link href="/post-found" className="btn btn-outline">
              🟢 Post Found Item
            </Link>
          </div>
        )}
        {!authLoading && !user && (
          <div className="hero-actions">
            <Link href="/signup" className="btn btn-primary">
              Get Started
            </Link>
            <Link href="/login" className="btn btn-outline">
              Sign In
            </Link>
          </div>
        )}
      </section>

      {/* ────── Live Feed ────── */}
      <section className="feed-section container">
        <div className="feed-header">
          <h2>📋 Live Feed</h2>
          <span className="feed-count">{filteredItems.length} items</span>
        </div>

        {/* Filters */}
        <div className="feed-filters">
          {(["all", "lost", "found"] as FilterType[]).map((f) => (
            <button
              key={f}
              className={`filter-chip ${filter === f ? "active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f === "all"
                ? "All Items"
                : f === "lost"
                  ? "🔴 Lost"
                  : "🟢 Found"}
            </button>
          ))}
        </div>

        {/* Feed Content */}
        {loading ? (
          <div className="spinner-container">
            <div className="spinner" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📭</div>
            <h3>No items yet</h3>
            <p>Be the first to report a lost or found item.</p>
          </div>
        ) : (
          <div className="card-grid">
            {filteredItems.map((item) => (
              <ItemCard
                key={item.id}
                type={item.type}
                category={item.category}
                description={item.description}
                photoUrl={item.photoUrl}
                pickupPoint={item.pickupPoint}
                status={item.status}
                createdAt={
                  item.createdAt ? item.createdAt.toDate() : null
                }
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
